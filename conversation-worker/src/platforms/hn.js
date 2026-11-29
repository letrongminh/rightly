// Hacker News qua Algolia: miễn phí, không cần key. Tìm điểm vào ở cả bài lẫn bình luận, lấy cả cây bằng /items/:id.
import { http, clip } from "../util.js";
const API = "https://hn.algolia.com/api/v1";

export const name = "hn";
export function enabled(pc) { return !!pc?.enabled; }

export async function seeds(q, ctx) {
  const from = Math.floor(Date.now() / 1000 - ctx.limits.sinceDays * 86400), n = ctx.limits.seedsPerQuery;
  const [st, cm] = await Promise.all([
    http(`${API}/search?` + new URLSearchParams({ query: q.q, tags: "story", numericFilters: `created_at_i>${from},num_comments>=2`, hitsPerPage: n })),
    http(`${API}/search?` + new URLSearchParams({ query: q.q, tags: "comment", numericFilters: `created_at_i>${from}`, hitsPerPage: n * 2 })),
  ]);
  const out = new Map();
  for (const h of st.hits || []) out.set(String(h.objectID), { platform: "hn", id: String(h.objectID), title: clip(h.title, 300), text: clip(h.story_text, 600), author: h.author, created: h.created_at, numComments: h.num_comments || 0, url: `https://news.ycombinator.com/item?id=${h.objectID}`, via: "post" });
  // Bình luận khớp truy vấn: điểm vào nằm sâu trong một luồng có tiêu đề không liên quan.
  for (const h of cm.hits || []) { const sid = String(h.story_id || ""); if (!sid) continue;
    const prev = out.get(sid);
    const hit = { id: String(h.objectID), text: clip(h.comment_text, 400) };
    if (prev) (prev.hits = prev.hits || []).push(hit);
    else out.set(sid, { platform: "hn", id: sid, title: clip(h.story_title, 300), text: hit.text, author: h.author, created: h.created_at, numComments: 0, url: `https://news.ycombinator.com/item?id=${sid}`, via: "comment", hits: [hit] }); }
  return [...out.values()].map(s => ({ ...s, key: `hn:${s.id}`, market: q.market || "global", query: q.q }));
}

export async function expand(seed, ctx) {
  const it = await http(`${API}/items/${seed.id}`);
  const nodes = []; let n = 0; const max = ctx.limits.maxNodesPerThread;
  const walk = (node, parent, depth) => {
    if (n >= max) return; let me = parent;
    const txt = depth === 0 ? [node.title, node.text].filter(Boolean).join(" — ") : node.text;
    if (node.author && txt) { const id = `hn:${node.id}`;
      nodes.push({ id, parent, depth, author: node.author, authorUrl: `https://news.ycombinator.com/user?id=${encodeURIComponent(node.author)}`, text: clip(txt), created: node.created_at, url: `https://news.ycombinator.com/item?id=${node.id}` }); n++; me = id; }
    // bình luận bị xoá: con của nó nối lên cấp trên
    for (const ch of node.children || []) walk(ch, me, depth + 1);
  };
  walk(it, null, 0);
  return { thread: { title: clip(it.title || seed.title, 300), url: seed.url, created: it.created_at, community: "hn" }, nodes };
}
export const refresh = expand;
