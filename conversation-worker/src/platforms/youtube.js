// YouTube Data API v3: search = 100 đơn vị quota, commentThreads = 1 đơn vị. Bình luận của chủ kênh được đánh dấu owner.
import { http, clip, HttpError } from "../util.js";
const API = "https://www.googleapis.com/youtube/v3";
const LOC = { global: ["US", "en"], jp: ["JP", "ja"], vn: ["VN", "vi"], ph: ["PH", "en"], id: ["ID", "id"], th: ["TH", "th"] };

export const name = "youtube";
export function enabled(pc) { return !!pc?.enabled && !!process.env[pc.apiKeyEnv || "YT_API_KEY"]; }
const key = ctx => process.env[ctx.pc.apiKeyEnv || "YT_API_KEY"];

export async function seeds(q, ctx) {
  const [rc, lang] = LOC[q.market] || LOC.global;
  const d = await http(`${API}/search?` + new URLSearchParams({ part: "snippet", type: "video", q: q.q, maxResults: ctx.limits.seedsPerQuery, order: "relevance", publishedAfter: new Date(Date.now() - ctx.limits.sinceDays * 864e5).toISOString(), regionCode: rc, relevanceLanguage: lang, key: key(ctx) }));
  ctx.quota.youtube = (ctx.quota.youtube || 0) + 100;
  return (d.items || []).filter(i => i.id?.videoId).map(i => ({ key: `yt:${i.id.videoId}`, platform: "youtube", id: i.id.videoId, title: clip(i.snippet.title, 300), text: clip(i.snippet.description, 400), author: i.snippet.channelTitle, channelId: i.snippet.channelId, created: i.snippet.publishedAt, numComments: 0, url: `https://www.youtube.com/watch?v=${i.id.videoId}`, market: q.market || "global", query: q.q, via: "post" }));
}

export async function expand(seed, ctx) {
  const nodes = []; let token = "", n = 0; const max = ctx.limits.maxNodesPerThread;
  do {
    let d;
    try { d = await http(`${API}/commentThreads?` + new URLSearchParams({ part: "snippet,replies", videoId: seed.id, maxResults: 100, order: "relevance", textFormat: "plainText", key: key(ctx), ...(token ? { pageToken: token } : {}) })); }
    catch (e) { if (e instanceof HttpError && /commentsDisabled/.test(e.body)) return { thread: { title: seed.title, url: seed.url, created: seed.created, community: seed.author }, nodes: [] }; throw e; }
    ctx.quota.youtube = (ctx.quota.youtube || 0) + 1;
    for (const it of d.items || []) {
      const add = (c, parent, depth) => { const s = c.snippet || {}, id = `yt:${c.id}`;
        nodes.push({ id, parent, depth, author: s.authorDisplayName, authorUrl: s.authorChannelUrl || "", owner: !!(s.authorChannelId?.value && s.authorChannelId.value === seed.channelId), text: clip(s.textOriginal || s.textDisplay), created: s.publishedAt, likes: s.likeCount, url: `https://www.youtube.com/watch?v=${seed.id}&lc=${c.id}` }); n++; return id; };
      const top = add(it.snippet.topLevelComment, null, 1);
      for (const r of it.replies?.comments || []) add(r, top, 2);
      // commentThreads chỉ trả tối đa 5 trả lời; nhánh dài hơn lấy thêm bằng comments.list
      if ((it.snippet.totalReplyCount || 0) > (it.replies?.comments?.length || 0) && n < max) {
        const r2 = await http(`${API}/comments?` + new URLSearchParams({ part: "snippet", parentId: it.snippet.topLevelComment.id, maxResults: 100, textFormat: "plainText", key: key(ctx) }));
        ctx.quota.youtube++;
        const have = new Set(nodes.map(x => x.id));
        for (const r of r2.items || []) if (!have.has(`yt:${r.id}`)) add(r, top, 2);
      }
      if (n >= max) break;
    }
    token = d.nextPageToken;
  } while (token && n < max);
  return { thread: { title: seed.title, url: seed.url, created: seed.created, community: seed.author }, nodes };
}
export const refresh = expand;
