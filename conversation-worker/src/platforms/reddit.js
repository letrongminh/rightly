// Reddit Data API (OAuth, app loại "script"/client_credentials). Dùng cho mục đích thương mại cần đúng điều khoản và gói của Reddit.
// Bung cây: /comments/{id}?limit=500&depth=10 → các stub "more" lấy bằng /api/morechildren (≤100 id/lần);
// stub "continue this thread" (children rỗng) lấy bằng /comments/{id}?comment={parent}.
import { http, clip } from "../util.js";
const O = "https://oauth.reddit.com";
let tok = null;

export const name = "reddit";
export function enabled(pc) { return !!pc?.enabled && !!process.env[pc.clientIdEnv || "REDDIT_CLIENT_ID"] && !!process.env[pc.clientSecretEnv || "REDDIT_CLIENT_SECRET"]; }

async function token(ctx) {
  if (tok && tok.exp > Date.now() + 60000) return tok.v;
  const id = process.env[ctx.pc.clientIdEnv || "REDDIT_CLIENT_ID"], sec = process.env[ctx.pc.clientSecretEnv || "REDDIT_CLIENT_SECRET"];
  const d = await http("https://www.reddit.com/api/v1/access_token", { method: "POST", headers: { Authorization: "Basic " + Buffer.from(`${id}:${sec}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded", "User-Agent": ctx.pc.userAgent }, body: "grant_type=client_credentials" });
  tok = { v: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 }; return tok.v;
}
const get = async (ctx, p) => http(O + p, { headers: { Authorization: `Bearer ${await token(ctx)}`, "User-Agent": ctx.pc.userAgent }, log: ctx.log });
const t = s => (s ? new Date(s * 1000).toISOString() : null);

export async function seeds(q, ctx) {
  const subs = q.subreddits || ctx.pc.subreddits || [];
  const tw = ctx.limits.sinceDays <= 1 ? "day" : ctx.limits.sinceDays <= 7 ? "week" : ctx.limits.sinceDays <= 31 ? "month" : "year";
  const paths = subs.length ? subs.map(s => `/r/${s}/search?` + new URLSearchParams({ q: q.q, restrict_sr: 1, sort: "relevance", t: tw, limit: ctx.limits.seedsPerQuery, raw_json: 1 }))
                            : [`/search?` + new URLSearchParams({ q: q.q, sort: "relevance", t: tw, limit: ctx.limits.seedsPerQuery, raw_json: 1 })];
  const out = [];
  for (const p of paths) { const d = await get(ctx, p);
    for (const c of d?.data?.children || []) { const x = c.data; if (!x?.id) continue;
      out.push({ key: `rd:${x.id}`, platform: "reddit", id: x.id, sub: x.subreddit, title: clip(x.title, 300), text: clip(x.selftext, 600), author: x.author, created: t(x.created_utc), numComments: x.num_comments || 0, url: `https://www.reddit.com${x.permalink}`, market: q.market || "global", query: q.q, via: "post" }); } }
  return out;
}

export async function expand(seed, ctx) {
  const max = ctx.limits.maxNodesPerThread, nodes = [], seen = new Set(); const mores = [];
  const d = await get(ctx, `/r/${seed.sub}/comments/${seed.id}?` + new URLSearchParams({ limit: 500, depth: 10, sort: "top", raw_json: 1 }));
  const post = d?.[0]?.data?.children?.[0]?.data || {};
  const rootId = `rd:t3_${seed.id}`;
  nodes.push({ id: rootId, parent: null, depth: 0, author: post.author, authorUrl: post.author ? `https://www.reddit.com/user/${post.author}` : "", text: clip([post.title, post.selftext].filter(Boolean).join(" — ")), created: t(post.created_utc), url: `https://www.reddit.com${post.permalink || ""}` });
  seen.add(rootId);
  const addThing = (c, depthHint) => {
    if (c.kind === "more") { mores.push(c.data); return; }
    if (c.kind !== "t1" || nodes.length >= max) return; const x = c.data, id = `rd:${x.name}`;
    // bình luận đã có (vd khi tải lại nhánh "continue this thread") vẫn phải đi xuống các trả lời con
    if (seen.has(id)) { /* bỏ qua chính nó */ }
    else if (x.author && x.body && !/^\[(deleted|removed)\]$/.test(x.body)) {
      nodes.push({ id, parent: x.parent_id?.startsWith("t3_") ? rootId : `rd:${x.parent_id}`, depth: (x.depth ?? depthHint) + 1, author: x.author, authorUrl: `https://www.reddit.com/user/${x.author}`, text: clip(x.body), created: t(x.created_utc), url: `https://www.reddit.com${x.permalink || ""}`, score: x.score }); seen.add(id);
    } else seen.add(id);
    if (x.replies && x.replies.data) for (const ch of x.replies.data.children) addThing(ch, (x.depth ?? depthHint) + 1);
  };
  for (const c of d?.[1]?.data?.children || []) addThing(c, 0);
  // Bung các nhánh ẩn, theo hạn mức số bình luận.
  let guard = 0;
  while (mores.length && nodes.length < max && guard++ < 50) {
    const m = mores.shift();
    if (m.children?.length) {
      for (let i = 0; i < m.children.length && nodes.length < max; i += 100) {
        const r = await get(ctx, `/api/morechildren?` + new URLSearchParams({ link_id: `t3_${seed.id}`, children: m.children.slice(i, i + 100).join(","), api_type: "json", raw_json: 1, sort: "top" }));
        // morechildren trả danh sách phẳng; parent_id giữ quan hệ cha–con
        for (const c of r?.json?.data?.things || []) { if (c.kind === "t1") c.data.replies = ""; addThing(c, m.depth || 0); }
      }
    } else if (m.parent_id) {
      const r = await get(ctx, `/r/${seed.sub}/comments/${seed.id}?` + new URLSearchParams({ comment: m.parent_id.replace(/^t1_/, ""), limit: 500, depth: 10, raw_json: 1 }));
      for (const c of r?.[1]?.data?.children || []) addThing(c, m.depth || 0);
    }
  }
  return { thread: { title: clip(post.title || seed.title, 300), url: seed.url, created: t(post.created_utc), community: `r/${seed.sub}` }, nodes };
}
export const refresh = expand;

// Luật cộng đồng: đọc để cảnh báo trước khi trả lời.
export async function rules(sub, ctx) {
  const d = await get(ctx, `/r/${sub}/about/rules`);
  return (d?.rules || []).map(r => `${r.short_name}: ${clip(r.description, 300)}`);
}
// Kiểm tra câu trả lời đã đăng còn sống không (sau 24h).
export async function survival(ids, ctx) {
  const out = {};
  for (let i = 0; i < ids.length; i += 100) {
    const d = await get(ctx, `/api/info?` + new URLSearchParams({ id: ids.slice(i, i + 100).map(x => x.startsWith("t1_") ? x : `t1_${x}`).join(","), raw_json: 1 }));
    for (const c of d?.data?.children || []) { const x = c.data; out[x.name] = /^\[removed\]$/.test(x.body) ? "removed" : /^\[deleted\]$/.test(x.body) || x.author === "[deleted]" ? "deleted" : "alive"; }
  }
  return out;
}
