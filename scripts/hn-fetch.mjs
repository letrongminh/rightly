#!/usr/bin/env node
// Nguồn Hacker News: sản phẩm ra mắt (Show HN, Launch HN) và bài được bàn nhiều quanh bán hàng B2B, tìm khách, AI agent — CHẠY THỬ, một lần, có người bấm.
//
// Dùng API tìm kiếm công khai của HN do Algolia vận hành (hn.algolia.com/api/v1/search): không đăng nhập, không key, không cookie.
// Chỉ tìm trong tiêu đề và nội dung bài, khớp nguyên cụm, tắt khớp gần đúng: mặc định Algolia khớp lỏng ("CRM" ra cả bài về game).
// Link của thẻ là trang thảo luận trên news.ycombinator.com (link cố định); link bài gốc giữ ở attrs.link.
//
// Dùng:
//   node scripts/hn-fetch.mjs          chạy thật
//   node scripts/hn-fetch.mjs --dry    chỉ in truy vấn
//
// Đầu ra (data/ đã gitignore): data/hn/raw-<id>.json, envelopes-<id>.json (raw_envelope@1), normalized-<id>.json, run-<id>.json, latest.txt
// Không giữ gì ngoài tên tài khoản HN công khai của người đăng (điều #4 prd/06).

import fs from "node:fs";
import path from "node:path";
import { maskPayload, envelopes } from "./lib/apify.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const API = "https://hn.algolia.com/api/v1/search";
const UA = "RIGHTLY-prototype/0.1 (public-source test run)";
// Hai trục theo gói tu-van-ai (khách: công ty tư vấn AI/automation, đội bán SaaS B2B Việt Nam):
//  · "sales": công cụ bán hàng, tìm khách (đối thủ, thay thế của RIGHTLY) — ngưỡng thấp vì ít bài;
//  · "ai": công cụ AI agent đang nổi (thứ khách tư vấn AI sẽ được hỏi tới) — ngưỡng cao để chỉ giữ bài thật sự được chú ý.
// Cụm trong ngoặc kép: khớp nguyên cụm (advancedSyntax).
const QUERIES = [
  ...["\"sales\"", "\"CRM\"", "\"lead generation\"", "\"outbound\"", "\"prospecting\"", "\"cold email\"", "\"B2B\"", "\"go-to-market\"", "\"SDR\"", "\"sales agent\""]
    .map((q) => ({ q, axis: "sales", min: { show_hn: 5, story: 30 } })),
  ...["\"agent\"", "\"agents\"", "\"MCP\""].map((q) => ({ q, axis: "ai", min: { show_hn: 50, story: 150 } })),
];
const PER_QUERY = 50, MAX_PAGES = 3, MAX_AGE_DAYS = 30;

const plain = (s) => String(s || "").replace(/<p>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, "\"").replace(/&#x2F;/g, "/").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();

// "Show HN: Foo – an AI SDR for X" → kind show_hn, product "Foo", tagline "an AI SDR for X"
function parseTitle(t) {
  const m = String(t || "").match(/^(Show|Launch) HN:\s*(.+)$/i);
  if (!m) return { kind: "story", product: null, tagline: null };
  const rest = m[2].trim();
  const cut = rest.match(/^(.{2,60}?)\s+(?:[–—-]|\|)\s+(.+)$/) || rest.match(/^([^:]{2,60}):\s+(.+)$/) || rest.match(/^(.{2,60}?),\s+(.+)$/);
  return { kind: m[1].toLowerCase() === "show" ? "show_hn" : "launch_hn", product: (cut ? cut[1] : rest).trim(), tagline: cut ? cut[2].trim() : null };
}

async function search({ q, min }, tag, since, page = 0) {
  const url = `${API}?query=${encodeURIComponent(q)}&tags=${tag}&hitsPerPage=${PER_QUERY}&page=${page}&restrictSearchableAttributes=title,story_text&typoTolerance=false&advancedSyntax=true&numericFilters=${encodeURIComponent(`created_at_i>${since},points>=${min[tag === "show_hn" ? "show_hn" : "story"]}`)}`;
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`${q} (${tag}) → ${r.status}`);
  return r.json();
}

function normalize(h, { q, axis }, tag) {
  const t = parseTitle(h.title);
  return {
    source_id: "hn", source_tier: "green", origin: "hn.algolia.com/api/v1 (API tìm kiếm công khai của Hacker News)",
    license_note: "Bài và điểm công khai trên Hacker News; chạy thử một lần do người bấm",
    external_id: String(h.objectID), url: `https://news.ycombinator.com/item?id=${h.objectID}`,
    date: h.created_at, title: plain(h.title), text: plain(h.story_text).slice(0, 2000) || null,
    link: h.url || null, author: h.author || null, points: Number(h.points) || 0, comments: Number(h.num_comments) || 0,
    kind: t.kind, product: t.product, tagline: t.tagline, platform: "Hacker News", query: q, axis, tag,
  };
}

async function main() {
  const since = Math.floor(Date.now() / 1000) - MAX_AGE_DAYS * 86400;
  console.log(`API ${API} · ${QUERIES.length} từ khoá × (Show HN, bài) · ${MAX_AGE_DAYS} ngày`);
  if (DRY) { QUERIES.forEach((x) => console.log(`  ${x.axis.padEnd(5)} ${x.q} · Show HN ≥ ${x.min.show_hn} điểm, bài ≥ ${x.min.story} điểm`)); return; }
  const start = Date.now(), all = [], runs = [];
  for (const x of QUERIES) for (const tag of ["show_hn", "story"]) {
    // phân trang tới MAX_PAGES trang; còn thiếu thì ghi truncated trong nhật ký
    let d = await search(x, tag, since), hits = [...(d.hits || [])];
    for (let p = 1; p < Math.min(d.nbPages ?? 1, MAX_PAGES); p++) { await new Promise((r) => setTimeout(r, 400)); hits = hits.concat((await search(x, tag, since, p)).hits || []); }
    hits.forEach((h) => all.push(normalize(h, x, tag)));
    runs.push({ truncated: (d.nbHits ?? 0) > hits.length, query: x.q, axis: x.axis, min_points: x.min[tag === "show_hn" ? "show_hn" : "story"], tag, hits: d.nbHits ?? 0, fetched: hits.length });
    console.log(`  ${hits.length}/${d.nbHits ?? 0} · ${tag} · ${x.q}`);
    if ((d.nbHits ?? 0) > hits.length) console.log(`    ! chỉ lấy ${hits.length}/${d.nbHits}: kết quả bị cắt (quá ${MAX_PAGES} trang)`);
    await new Promise((r) => setTimeout(r, 400));
  }
  const seen = new Set();
  const kept = all.filter((r) => !seen.has(r.external_id) && seen.add(r.external_id));   // một bài khớp nhiều từ khoá: giữ lần đầu
  const id = "hn-" + new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 13);
  const dir = path.join(ROOT, "data/hn"); fs.mkdirSync(dir, { recursive: true });
  const log = { run_id: id, connector: "http_json", origin: API, status: "SUCCEEDED", started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { queries: QUERIES.map((x) => `${x.q} (${x.axis})`), thresholds: [...new Map(QUERIES.map((x) => [x.axis, `${x.axis === "ai" ? "AI agent" : "bán hàng"}: Show HN ≥ ${x.min.show_hn}, bài ≥ ${x.min.story}`])).values()], max_age_days: MAX_AGE_DAYS, per_query: PER_QUERY }, runs,
    fetched: all.length, unique: seen.size, valid: kept.length, duplicates: all.length - seen.size, filtered: 0, cost_usd: 0, provider_cleanup: "Không dùng bên trung gian" };
  const envs = envelopes("hn", id, kept, { log, fetchedAt: log.finished });
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(kept.map((x) => maskPayload(x)), null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(kept, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · trùng ${log.duplicates} · giữ ${log.valid} (Show HN ${kept.filter((r) => r.kind !== "story").length}, bài ${kept.filter((r) => r.kind === "story").length}) · ${envs.length} phong bì · data/hn/`);
}
main().catch((e) => { console.error("Lỗi:", e.message); process.exit(1); });
