#!/usr/bin/env node
// Nguồn Unikorn (unikorn.vn): sản phẩm công nghệ do người Việt làm, mới ra mắt — CHẠY THỬ, một lần, có người bấm.
//
// Unikorn là trang ra mắt sản phẩm Việt kiểu Product Hunt (không phải trang tin gọi vốn). Không có RSS. API và MCP của họ đi qua
// "ứng dụng đã kết nối" của tài khoản (cần đăng nhập) → không dùng (AGENTS.md §6).
// Đọc trang công khai: bảng xếp hạng tháng và một số trang danh mục B2B. robots.txt (02/12/2026) cho phép, chỉ chặn /api/*, /login,
// /profile… Điều khoản cấm "sao chép dữ liệu hàng loạt vượt quá API/MCP" và yêu cầu "ghi nguồn, link về trang gốc":
// script đọc ≤ 12 trang, nghỉ 3 giây giữa hai trang, link thẻ là trang sản phẩm trên unikorn.vn, không giữ tên/ảnh người làm sản phẩm.
//
// Dữ liệu nằm trong payload React Server Components của trang (self.__next_f.push): ghép các đoạn, tìm đối tượng sản phẩm
// {"id","name","slug","tagline",…,"launchDate","points","category","_count":{"upvotes","comments"},"status"} và parse JSON.
//
// Dùng:
//   node scripts/unikorn-fetch.mjs          chạy thật
//   node scripts/unikorn-fetch.mjs --dry    chỉ in trang sẽ đọc
//
// Đầu ra (data/ đã gitignore): data/unikorn/raw-<id>.json, envelopes-<id>.json, normalized-<id>.json, run-<id>.json, latest.txt

import fs from "node:fs";
import path from "node:path";
import { maskPayload, envelopes } from "./lib/apify.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const BASE = "https://unikorn.vn";
const UA = "RIGHTLY-prototype/0.1 (public-source test run)";
// Trục bán hàng/B2B và trục AI (prd/09 §3); tên danh mục lấy từ sitemap/categories ngày 02/12/2026
const PAGES = [
  { path: "/leaderboard/products?period=month", axis: "all" },
  ...["business-management-crm", "customer-support", "marketing-engagement", "seo-digital-marketing", "social-media-management", "workflow-automation", "analytics-business-intelligence"].map((c) => ({ path: `/categories/${c}`, axis: "sales" })),
  ...["ai-agents", "ai-automation", "ai-assistants-chatbots"].map((c) => ({ path: `/categories/${c}`, axis: "ai" })),
];
const MAX_AGE_DAYS = 30, PAUSE_MS = 3000;

// Ghép payload RSC: mỗi đoạn là một chuỗi JSON trong self.__next_f.push([1,"…"])
function rscText(html) {
  return [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return ""; } }).join("");
}
// Lấy đối tượng JSON cân ngoặc bắt đầu tại vị trí i
function objectAt(s, i) {
  let depth = 0, inStr = false;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (inStr) { if (c === "\\") j++; else if (c === "\"") inStr = false; continue; }
    if (c === "\"") inStr = true; else if (c === "{") depth++; else if (c === "}") { if (--depth === 0) return s.slice(i, j + 1); }
  }
  return null;
}
function products(html) {
  const s = rscText(html), out = [];
  out.rscBytes = s.length;
  for (const m of s.matchAll(/\{"id":"[0-9a-f-]{36}","name":"/g)) {
    const raw = objectAt(s, m.index); if (!raw || !raw.includes("\"launchDate\"") || !raw.includes("\"slug\"")) continue;
    let o; try { o = JSON.parse(raw); } catch { continue; }
    if (!o.slug || !o.launchDate || !o._count) continue;
    out.push(o);
  }
  return out;
}

async function main() {
  console.log(`${BASE} · ${PAGES.length} trang · ra mắt trong ${MAX_AGE_DAYS} ngày · nghỉ ${PAUSE_MS / 1000} giây giữa hai trang`);
  if (DRY) { PAGES.forEach((p) => console.log(`  ${p.axis.padEnd(5)} ${BASE}${p.path}`)); return; }
  const start = Date.now(), all = [], runs = [];
  for (const [k, p] of PAGES.entries()) {
    if (k) await new Promise((r) => setTimeout(r, PAUSE_MS));
    const r = await fetch(BASE + p.path, { headers: { "User-Agent": UA, Accept: "text/html" } });
    if (!r.ok) { runs.push({ page: p.path, status: r.status, fetched: 0 }); console.log(`  ${r.status} · ${p.path}`); continue; }
    const items = products(await r.text());
    items.forEach((o) => all.push({ o, page: p.path, axis: p.axis }));
    runs.push({ page: p.path, axis: p.axis, status: r.status, fetched: items.length, rsc_bytes: items.rscBytes });
    console.log(`  ${items.length} · ${p.path}`);
    // trang trả 200 mà không ra sản phẩm nào: nhiều khả năng cấu trúc trang đã đổi, không phải danh mục rỗng
    if (!items.length) console.log(`    ! 0 sản phẩm (payload ${items.rscBytes} byte): kiểm lại bộ đọc`);
  }
  if (!all.length) throw new Error("không đọc được sản phẩm nào ở mọi trang: cấu trúc trang Unikorn có thể đã đổi; không ghi lần chạy");
  const bySlug = new Map();
  for (const x of all) {
    const prev = bySlug.get(x.o.slug);
    if (prev) { prev.pages.push(x.page); if (x.axis !== "all" && prev.axis === "all") prev.axis = x.axis; if (x.o.rank && !prev.o.rank) prev.o.rank = x.o.rank; continue; }
    bySlug.set(x.o.slug, { ...x, pages: [x.page] });
  }
  const unique = [...bySlug.values()];
  const date = (d) => String(d || "").replace(/^\$D/, "");
  const cutoff = start - MAX_AGE_DAYS * 864e5;
  const reasons = { older_than_days: 0, not_launched: 0 };
  const kept = unique.filter(({ o }) => {
    if (o.status && o.status !== "LAUNCHED") { reasons.not_launched++; return false; }
    if (!(Date.parse(date(o.launchDate)) >= cutoff)) { reasons.older_than_days++; return false; }
    return true;
  }).map(({ o, pages, axis }) => ({
    source_id: "unikorn", source_tier: "grey", origin: "unikorn.vn (trang công khai: bảng xếp hạng, danh mục)",
    license_note: "Trang sản phẩm công khai trên Unikorn; chạy thử một lần do người bấm; ghi nguồn và link về trang gốc theo điều khoản Unikorn",
    external_id: o.id, url: `${BASE}/p/${o.slug}`, date: date(o.launchDate), title: o.name, text: o.tagline || null,
    product: o.name, tagline: o.tagline || null, platform: "Unikorn", kind: "unikorn_launch",
    votes: o._count?.upvotes ?? null, comments: o._count?.comments ?? null, points: undefined, unikorn_points: o.points ?? null, month_rank: o.rank ?? null,
    category: o.category?.name || null, website: o.url || null, axis, pages, query: pages.join(", "),
  }));
  const id = "unikorn-" + new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 13);
  const dir = path.join(ROOT, "data/unikorn"); fs.mkdirSync(dir, { recursive: true });
  const log = { run_id: id, connector: "html_list_detail", origin: BASE, status: "SUCCEEDED", started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { pages: PAGES.map((p) => `${p.path} (${p.axis})`), max_age_days: MAX_AGE_DAYS, pause_ms: PAUSE_MS }, runs,
    fetched: all.length, unique: unique.length, valid: kept.length, duplicates: all.length - unique.length, filtered: unique.length - kept.length, filtered_reasons: reasons,
    cost_usd: 0, provider_cleanup: "Không dùng bên trung gian" };
  const envs = envelopes("unikorn", id, kept, { log, fetchedAt: log.finished });
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(kept.map((x) => maskPayload(x)), null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(kept, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · trùng ${log.duplicates} · loại ${log.filtered} (quá ${MAX_AGE_DAYS} ngày ${reasons.older_than_days}, chưa ra mắt ${reasons.not_launched}) · giữ ${log.valid} · ${envs.length} phong bì · data/unikorn/`);
}
main().catch((e) => { console.error("Lỗi:", e.message); process.exit(1); });
