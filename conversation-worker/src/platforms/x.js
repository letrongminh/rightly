// X API v2: search/recent (7 ngày gần nhất). Mỗi bài khớp truy vấn (kể cả trả lời) dẫn tới conversation_id;
// bung cả cuộc hội thoại bằng truy vấn conversation_id:<id> và lấy thêm quote post (nơi người ta hay chê).
// Chi phí tính theo lượt đọc: chỉ bung các luồng đã qua lọc.
import { http, clip, HttpError } from "../util.js";
const API = "https://api.x.com/2";
let FIELD = "tweet.fields"; // một số tài liệu mới gọi là post.fields; tự chuyển nếu API báo lỗi tham số

export const name = "x";
export function enabled(pc) { return !!pc?.enabled && !!process.env[pc.bearerEnv || "X_BEARER_TOKEN"]; }
const H = ctx => ({ Authorization: `Bearer ${process.env[ctx.pc.bearerEnv || "X_BEARER_TOKEN"]}` });
const fields = () => ({ [FIELD]: "created_at,conversation_id,author_id,referenced_tweets,public_metrics,lang,in_reply_to_user_id", expansions: "author_id", "user.fields": "username,name,description" });
async function xget(ctx, path, params) {
  try { return await http(`${API}${path}?` + new URLSearchParams({ ...params, ...fields() }), { headers: H(ctx), log: ctx.log }); }
  catch (e) { if (e instanceof HttpError && e.status === 400 && /tweet\.fields|post\.fields/.test(e.body)) { FIELD = FIELD === "tweet.fields" ? "post.fields" : "tweet.fields"; return http(`${API}${path}?` + new URLSearchParams({ ...params, ...fields() }), { headers: H(ctx), log: ctx.log }); } throw e; }
}
const users = d => Object.fromEntries((d.includes?.users || []).map(u => [u.id, u]));

export async function seeds(q, ctx) {
  const d = await xget(ctx, "/tweets/search/recent", { query: `${q.q} -is:retweet${q.lang ? ` lang:${q.lang}` : ""}`, max_results: Math.max(10, Math.min(100, ctx.limits.seedsPerQuery * 3)), sort_order: "relevancy" });
  ctx.quota.x = (ctx.quota.x || 0) + (d.data?.length || 0);
  const U = users(d), byConv = new Map();
  for (const tw of d.data || []) { const cid = tw.conversation_id || tw.id, u = U[tw.author_id] || {};
    const prev = byConv.get(cid); const hit = { id: tw.id, text: clip(tw.text, 400) };
    if (prev) { prev.hits.push(hit); continue; }
    byConv.set(cid, { key: `x:${cid}`, platform: "x", id: cid, title: clip(tw.text, 200), text: clip(tw.text, 600), author: u.username, created: tw.created_at, numComments: tw.public_metrics?.reply_count || 0, quotes: tw.public_metrics?.quote_count || 0, url: `https://x.com/${u.username || "i"}/status/${cid}`, market: q.market || "global", query: q.q, via: cid === tw.id ? "post" : "comment", hits: [hit] }); }
  return [...byConv.values()];
}

export async function expand(seed, ctx) {
  const max = ctx.limits.maxNodesPerThread, nodes = [], U = {};
  const add = (tw, parent, depth, extra = {}) => { const u = U[tw.author_id] || {};
    nodes.push({ id: `x:${tw.id}`, parent, depth, author: u.username || tw.author_id, authorUrl: u.username ? `https://x.com/${u.username}` : "", roleHint: clip(u.description, 160), text: clip(tw.text), created: tw.created_at, url: `https://x.com/${u.username || "i"}/status/${tw.id}`, likes: tw.public_metrics?.like_count, ...extra }); };
  const root = await xget(ctx, `/tweets/${seed.id}`, {}); Object.assign(U, users(root)); ctx.quota.x = (ctx.quota.x || 0) + 1;
  if (root.data) add(root.data, null, 0);
  let next = "", got = [];
  do {
    const d = await xget(ctx, "/tweets/search/recent", { query: `conversation_id:${seed.id}`, max_results: 100, ...(next ? { next_token: next } : {}) });
    Object.assign(U, users(d)); got.push(...(d.data || [])); ctx.quota.x = (ctx.quota.x || 0) + (d.data?.length || 0); next = d.meta?.next_token;
  } while (next && got.length < max);
  // dựng cây theo referenced_tweets.replied_to
  const ids = new Set(got.map(t => t.id)); ids.add(seed.id);
  const parentOf = tw => (tw.referenced_tweets || []).find(r => r.type === "replied_to")?.id;
  const depthOf = new Map([[seed.id, 0]]);
  got.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  for (const tw of got) { const p = parentOf(tw); const pid = p && ids.has(p) ? p : seed.id; const dp = (depthOf.get(pid) ?? 0) + 1; depthOf.set(tw.id, dp); add(tw, `x:${pid}`, dp); }
  if (ctx.pc.includeQuotes !== false) {
    const qd = await xget(ctx, `/tweets/${seed.id}/quote_tweets`, { max_results: 100 });
    Object.assign(U, users(qd)); ctx.quota.x = (ctx.quota.x || 0) + (qd.data?.length || 0);
    for (const tw of qd.data || []) add(tw, `x:${seed.id}`, 1, { quote: true });
  }
  return { thread: { title: seed.title, url: seed.url, created: root.data?.created_at || seed.created, community: "x" }, nodes: nodes.slice(0, max) };
}
export const refresh = expand;
