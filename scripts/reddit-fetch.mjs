#!/usr/bin/env node
// Nguồn Nỗi đau (Reddit): người bán B2B than gì về tìm khách, dữ liệu lead, công cụ đối thủ — CHẠY THỬ, một lần, có người bấm.
// Reddit chặn truy cập JSON công khai (403) → đi qua actor chính chủ apify/reddit-scraper (LIMITED_PERMISSIONS, không có trường đăng nhập).
//
// Dùng: node scripts/reddit-fetch.mjs [--dry]
// Đầu ra: data/reddit/raw-, normalized-, run-<id>.json, latest.txt (data/ đã gitignore). Không giữ tên người dùng Reddit (điều #4).

import { token, runActor, settleCosts, PII, save } from "./lib/apify.mjs";
import { resolveCap, exitCodeFor, perRunUsd } from "./lib/cap.mjs";

const ACTOR = "apify~reddit-scraper", BUILD = "0.0.27";
const PER_QUERY = 20, MAX_USD = 0.6;
const QUERIES = [
  "subreddit:sales prospecting tool",
  "subreddit:sales lead list data quality",
  "subreddit:SaaS outbound leads",
  "Clay enrichment expensive",
  "Apollo data bounce",
  "AI SDR",
];

const norm = (p, q) => ({
  source_id: "reddit", source_tier: "grey", origin: `reddit@apify:${ACTOR}@${BUILD}`,
  license_note: "Bài công khai trên Reddit; chạy thử một lần do người bấm; không giữ tên người dùng; chưa duyệt pháp lý để chạy theo lịch (điều #3)",
  external_id: String(p.id || p.parsedId || p.url), url: p.url || (p.permalink ? `https://www.reddit.com${p.permalink}` : ""),
  date: p.createdAt || p.created_utc && new Date(p.created_utc * 1000).toISOString() || null,
  community: p.communityName || p.subreddit || p.parsedCommunityName || "",
  title: PII(p.title || ""), text: PII(p.body || p.selftext || p.text || "").slice(0, 2000),
  metrics: { upvotes: p.score ?? p.upVotes ?? 0, comments: p.commentCount ?? p.numberOfComments ?? 0 },
  query: q,
});

async function main(){
  const cap = resolveCap(MAX_USD);
  console.log(`Actor ${ACTOR}@${BUILD} · ${QUERIES.length} truy vấn × ${PER_QUERY} · trần $${cap}`);
  if (process.argv.includes("--dry")) { QUERIES.forEach(q => console.log("  ", q)); return; }
  const tok = token(), start = Date.now(), raw = [], out = [], runs = [];
  for (const q of QUERIES) {
    const input = { scrapeMode: "posts", startUrls: [], searchQueries: [q], searchSort: "new", searchTimeFilter: "month", maxSearchResultsPerQuery: PER_QUERY, includeNsfw: false };
    const { items, run } = await runActor({ actor: ACTOR, build: BUILD, input, maxUsd: perRunUsd(cap, QUERIES.length).toFixed(3), maxItems: PER_QUERY, label: q }, tok);
    raw.push(...items.map(({ authorName, authorUrl, author, username, ...p }) => p));   // không giữ tên người dùng, kể cả bản thô out.push(...items.filter(p => (p.dataType || p.type || "post") === "post" || p.title).map(p => norm(p, q))); runs.push({ ...run, query: q });
  }
  const cost = await settleCosts(runs, tok);
  const seen = new Set(), dedup = out.filter(r => r.url && !seen.has(r.external_id) && seen.add(r.external_id));
  const id = runs[0].run_id;
  save("reddit", id, raw, dedup, { run_id: id, actor: ACTOR, build: BUILD, status: runs.every(r => r.status === "SUCCEEDED") ? "SUCCEEDED" : "PARTIAL",
    started: new Date(start).toISOString(), finished: new Date().toISOString(), input: { queries: QUERIES, perQuery: PER_QUERY, sort: "new", time: "month" },
    runs, fetched: raw.length, valid: dedup.length, duplicates: out.length - dedup.length, cost_usd: cost,
    provider_cleanup: runs.every(r => r.cleanup.startsWith("đã")) ? "đã xoá dataset, kho key-value và hàng đợi trên Apify" : "có kho chưa xoá được" });
}
main().catch(e => { console.error("Lỗi:", e.message); process.exit(exitCodeFor(e)); });
