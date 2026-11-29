// Ghi hàng đợi (CSV/JSON) và gói tương thích Demand Ledger v3 (mở bằng file HTML).
import fs from "node:fs";
import path from "node:path";
import { csvCell } from "./util.js";

const COLS = ["rank","score","platform","community","market","handle","profile","role","org","org_type","relation","persona","intent","authority","signals","heat","branch_latest","unanswered","me_too","rules_risk","action","pain","quote","tool","comment_url","thread_url","thread_title","angle","outcome","person_key"];
const V3P = { youtube: "yt" };

export function toV3(S) {
  const nodes = {}, threads = {};
  for (const th of Object.values(S.threads)) threads[th.id] = { id: th.id, platform: V3P[th.platform] || th.platform, market: th.market, query: th.query, url: th.url, title: th.title, created: th.created, nodes: th.nodes.filter(id => S.nodes[id]) };
  for (const n of Object.values(S.nodes)) { const c = n.cls || null;
    nodes[n.id] = { id: n.id, thread: n.thread, platform: V3P[n.platform] || n.platform, parent: n.parent, depth: n.depth, author: n.author, authorUrl: n.authorUrl || "", roleHint: n.roleHint || "", owner: !!n.owner, text: n.text, created: n.branchLatest || n.created, url: n.url,
      cls: c && { ...c, promo: !!(c.promo || ["competitor", "vendor_other"].includes(c.relation)) } }; }
  return { queries: [], threads, nodes, removed: S.removed || [], seq: 0 };
}
export function writeOutputs(cfg, S, Q, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.join(outDir, cfg.project), files = [`${base}.queue.csv`, `${base}.queue.json`, `${base}.v3conv.json`];
  fs.writeFileSync(files[0], "﻿" + COLS.join(",") + "\n" + Q.map(r => COLS.map(k => csvCell(r[k])).join(",")).join("\n") + "\n");
  fs.writeFileSync(files[1], JSON.stringify(Q, null, 1));
  fs.writeFileSync(files[2], JSON.stringify({ conv: toV3(S) }));
  return files;
}
// Gộp lớp hội thoại vào file dự án v2/v3 (giữ nguyên phần sổ cái và kết quả đã ghi).
export function mergeV3(projectFile, S, outFile) {
  const P = JSON.parse(fs.readFileSync(projectFile, "utf8"));
  if (![2, 3].includes(P.version)) throw new Error("Không phải file dự án Demand Ledger v2/v3");
  const conv = toV3(S), old = P.conv || { queries: [], threads: {}, nodes: {}, removed: [], seq: 0 };
  P.conv = { queries: old.queries || [], threads: { ...old.threads, ...conv.threads }, nodes: { ...old.nodes, ...conv.nodes }, removed: [...new Set([...(old.removed || []), ...conv.removed])], seq: old.seq || 0 };
  P.pout = { ...(P.pout || {}), ...(S.outcomes || {}) }; P.version = 3;
  fs.writeFileSync(outFile, JSON.stringify(P)); return outFile;
}
