#!/usr/bin/env node
// Đưa tweet đã chọn vào prototype (khối RIGHTLY_X trong prototype/rightly.html).
//
// Dùng:
//   node scripts/x-import.mjs data/x/curated-<runId>.json
//
// File curated là bước "trích trường ngữ nghĩa" (prd/06 §4): mỗi phần tử chọn một tweet theo external_id
// và viết phần RIGHTLY nói về nó. Phần dữ kiện (link, ngày, tác giả, câu gốc, số tương tác) lấy nguyên từ
// bản ghi chuẩn của lần chạy, không gõ tay.
//   { "external_id": "...", "entity": "slug", "name": "Tên hiển thị", "lane": "product|invest|event",
//     "what": "Tóm tắt tiếng Việt, chỉ điều tweet nói", "pain": "Suy ra: ... (tuỳ chọn)",
//     "rel": {"kind": "rival|buyer|market|cost|platform", "text": "..."} (tuỳ chọn) }

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const curatedPath = process.argv[2];
if (!curatedPath) { console.error("Thiếu đường dẫn file curated."); process.exit(1); }
const runId = fs.readFileSync(path.join(ROOT, "data/x/latest.txt"), "utf8").trim();
const norm = JSON.parse(fs.readFileSync(path.join(ROOT, `data/x/normalized-${runId}.json`), "utf8"));
const log = JSON.parse(fs.readFileSync(path.join(ROOT, `data/x/run-${runId}.json`), "utf8"));
const cur = JSON.parse(fs.readFileSync(path.resolve(curatedPath), "utf8"));
const byId = Object.fromEntries(norm.map(r => [r.external_id, r]));
const runDay = new Date(log.finished);
const vnDate = d => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
const COLORS = ["#0F1419", "#1D9BF0", "#7856FF", "#F91880", "#00BA7C", "#FF7A00"];

const items = [], rel = [];
cur.forEach((c, k) => {
  const r = byId[c.external_id];
  if (!r) throw new Error(`Không thấy tweet ${c.external_id} trong lần chạy ${runId}`);
  if (!r.url || !r.date) throw new Error(`Tweet ${c.external_id} thiếu link hoặc ngày (điều #2)`);
  const d = new Date(r.date), days = Math.max(0, Math.floor((runDay - d) / 864e5));
  const quote = r.text.length > 300 ? r.text.slice(0, 297) + "…" : r.text;
  const id = "xt" + (k + 1);
  items.push({
    origin: r.origin, source_tier: r.source_tier, license_note: r.license_note,
    id, entity: c.entity, lane: c.lane, name: c.name, color: COLORS[k % COLORS.length], days, score: 60 + Math.min(25, Math.round(Math.log10(1 + (r.metrics.likes || 0) + 3 * (r.metrics.replies || 0)) * 8)),
    fresh: days <= 1, what: c.what, pain: c.pain || "", vn: [r.lang === "vi" ? "yes" : "maybe", r.lang === "vi" ? "" : `Tweet ${({ en: "tiếng Anh", zh: "tiếng Trung", ja: "tiếng Nhật", ko: "tiếng Hàn", fr: "tiếng Pháp", es: "tiếng Tây Ban Nha" })[r.lang] || `ngôn ngữ “${r.lang || "không rõ"}”`}.`],
    badges: [["", vnDate(d)], ["", `♥ ${r.metrics.likes} · ↩ ${r.metrics.replies}`]], src: ["x"], outlet: `X · @${r.author.handle}`,
    links: [{ label: `X · @${r.author.handle}`, url: r.url }],
    tweet: { handle: r.author.handle, name: r.author.name, followers: r.author.followers, verified: r.author.verified, text: quote, metrics: r.metrics },
    detail: { desc: `Tweet gốc của @${r.author.handle}: “${quote}”`, market: "—", hiring: "—", mentions: "—" },
  });
  if (c.rel) rel.push({ id, kind: c.rel.kind, text: c.rel.text });
});

const block = { asOf: vnDate(runDay), run: { id: log.run_id, actor: log.actor, build: log.build, finished: log.finished, fetched: log.fetched, valid: log.valid, duplicates: log.duplicates, cost_usd: log.cost_usd, queries: log.input.searchTerms, cleanup: log.provider_cleanup }, items, rel };
const html = path.join(ROOT, "prototype/rightly.html");
let s = fs.readFileSync(html, "utf8");
const re = /\/\*RIGHTLY_X_START\*\/[\s\S]*?\/\*RIGHTLY_X_END\*\//;
if (!re.test(s)) throw new Error("Không thấy khối RIGHTLY_X trong rightly.html");
s = s.replace(re, `/*RIGHTLY_X_START*/window.RIGHTLY_X = ${JSON.stringify(block)};/*RIGHTLY_X_END*/`);
fs.writeFileSync(html, s);
console.log(`Đã nhập ${items.length} tweet (${rel.length} dòng "Liên quan tới bạn") từ lần chạy ${runId}, chi phí ${log.cost_usd} USD.`);
