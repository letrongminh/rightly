#!/usr/bin/env node
// Nguồn Đấu thầu: thông báo mời thầu công khai đăng trên Báo Đấu thầu điện tử (thongtindauthau.com.vn) — CHẠY THỬ, một lần, có người bấm.
//
// Vì sao không lấy thẳng muasamcong.mof.gov.vn: ô tìm kiếm ở đó bắt buộc mã reCAPTCHA. Vượt reCAPTCHA là lách cơ chế bảo vệ → không làm.
// Báo Đấu thầu (cơ quan của Bộ Tài chính) đăng lại cùng thông báo, kèm mã IB của hệ thống mạng đấu thầu quốc gia, trang tìm kiếm mở,
// không cần đăng nhập, robots.txt không chặn đường /TimKiemThongBaoMoiThau.
//
// Dùng:
//   node scripts/tender-fetch.mjs          chạy thật
//   node scripts/tender-fetch.mjs --dry    chỉ in truy vấn
//
// Đầu ra (data/ đã gitignore): data/tender/raw-<id>.json (dòng đã bóc, đã che PII), envelopes-<id>.json
// (raw_envelope@1), normalized-<id>.json, run-<id>.json, latest.txt

import fs from "node:fs";
import path from "node:path";
import { maskPayload, envelopes } from "./lib/apify.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const URL_SEARCH = "http://thongtindauthau.com.vn/TimKiemThongBaoMoiThau";
const UA = "RIGHTLY-prototype/0.1 (public-source test run)";
// Tìm theo tên gói thầu: những gì khách của RIGHTLY (công ty AI, tự động hoá, SaaS B2B) bán được
const QUERIES = ["phần mềm", "chuyển đổi số", "trí tuệ nhân tạo", "chatbot", "quản lý khách hàng", "tổng đài", "nền tảng số", "dữ liệu"];
const DELAY_MS = 2500; // lịch sự với máy chủ báo

const unesc = s => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const text = s => unesc(s.replace(/<br\s*\/?>/gi, " \n ").replace(/<[^>]+>/g, " ")).replace(/[ \t\r]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();

async function search(q){
  const r1 = await fetch(URL_SEARCH, { headers: { "User-Agent": UA } });
  const cookie = (r1.headers.getSetCookie?.() || []).map(c => c.split(";")[0]).join("; ");
  const s = await r1.text();
  const form = new URLSearchParams();
  for (const m of s.matchAll(/<input type="hidden" name="([^"]+)" id="[^"]*" value="([^"]*)"/g)) form.set(m[1], unesc(m[2]));
  form.set("ctl00$MainContent$txttengoithau", q);
  form.set("ctl00$MainContent$txttenbenmoithau", "");
  form.set("ctl00$MainContent$txttenduan", "");
  form.set("ctl00$MainContent$Button2", "Tìm kiếm");
  const r2 = await fetch(URL_SEARCH, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded", Cookie: cookie }, body: form });
  if (!r2.ok) throw new Error(`POST ${q} → ${r2.status}`);
  return r2.text();
}

function parse(html, q){
  const i = html.indexOf("tblTBMT_wrapper"); if (i < 0) return [];
  const tbl = html.slice(i, html.indexOf("</table>", i));
  const rows = [...tbl.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].slice(1);
  return rows.map(r => {
    const td = [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => text(m[1]));
    if (td.length < 6) return null;
    const [, buyer, project, pkg, infoCode, dateCell] = td;
    const ib = (pkg.match(/\((IB\d+)\s*-\s*(\d+)\)/) || []);
    const dm = dateCell.match(/(\d{2})\/(\d{2})\/(\d{4})/), issue = (dateCell.split("\n")[1] || "").trim();
    const invalid = /Chưa hợp lệ/.test(dateCell);
    return {
      source_id: "tender", source_tier: "green", origin: "thongtindauthau.com.vn/TimKiemThongBaoMoiThau",
      license_note: "Thông báo mời thầu công khai theo Luật Đấu thầu; trang tìm kiếm mở, không đăng nhập",
      external_id: ib[1] ? `${ib[1]}-${ib[2]}` : infoCode, notify_no: ib[1] || "", notify_ver: ib[2] || "",
      info_code: infoCode, url: URL_SEARCH, verify: ib[1] ? `Tra mã ${ib[1]} trên muasamcong.mof.gov.vn hoặc mã thông tin ${infoCode} trên Báo Đấu thầu` : `Tra mã thông tin ${infoCode} trên Báo Đấu thầu`,
      date: dm ? `${dm[3]}-${dm[2]}-${dm[1]}` : null, issue: issue && /^\d+$/.test(issue) ? `Báo Đấu thầu số ${issue}` : "", invalid,
      buyer, project, package: pkg.replace(/\s*\(IB\d+\s*-\s*\d+\)\s*$/, ""), query: q,
    };
  }).filter(Boolean);
}

async function main(){
  console.log(`Nguồn: ${URL_SEARCH} · ${QUERIES.length} truy vấn theo tên gói thầu`);
  if (DRY) { QUERIES.forEach(q => console.log("  truy vấn:", q)); return; }
  const start = Date.now(), raw = [], all = [], runs = [];
  for (const [k, q] of QUERIES.entries()) {
    const html = await search(q);
    const got = parse(html, q);
    raw.push(...got);            // L0: dòng đã bóc, trước khi lọc (che PII lúc ghi)
    all.push(...got);
    runs.push({ query: q, fetched: got.length });
    console.log(`  [${k + 1}/${QUERIES.length}] ${got.length} thông báo · ${q}`);
    await new Promise(r => setTimeout(r, DELAY_MS));
  }
  const seen = new Set(), unique = all.filter(r => r.external_id && !seen.has(r.external_id) && seen.add(r.external_id));
  // Chỉ giữ thông báo đã hợp lệ, có ngày đăng báo, trong N ngày; N lấy từ bản khai (config/sources/tender.json, bộ lọc older_than_days)
  const MAX_DAYS = (JSON.parse(fs.readFileSync(path.join(ROOT, "config/sources/tender.json"), "utf8")).mapping.filters.find(f => f.when?.op === "older_than_days")?.when.value) ?? 30;
  const cutoff = Date.now() - MAX_DAYS * 864e5;
  const dedup = unique.filter(r => !r.invalid && r.date && new Date(r.date).getTime() >= cutoff);
  const id = "tdt-" + new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 13);
  const dir = path.join(ROOT, "data/tender"); fs.mkdirSync(dir, { recursive: true });
  const log = { run_id: id, connector: "list_detail (ASP.NET postback)", origin: URL_SEARCH, status: "SUCCEEDED", started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { queries: QUERIES, field: "Tên gói thầu", delay_ms: DELAY_MS }, runs, fetched: all.length, unique: unique.length, valid: dedup.length, duplicates: all.length - unique.length,
    filtered: { invalid: unique.filter(r => r.invalid).length, no_date: unique.filter(r => !r.invalid && !r.date).length, older_than_days: MAX_DAYS, older: unique.filter(r => !r.invalid && r.date && new Date(r.date).getTime() < cutoff).length }, cost_usd: 0, provider_cleanup: "Không dùng bên trung gian" };
  const cleanRaw = raw.map((x) => maskPayload(x));
  const envs = envelopes("tender", id, cleanRaw, { log, fetchedAt: log.finished });
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(cleanRaw, null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(dedup.map((x) => maskPayload(x)), null, 1));   // điều #4: che trước khi lưu, mọi lớp
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · hợp lệ ${log.valid} · trùng ${log.duplicates} · ghi data/tender/normalized-${id}.json · ${envs.length} phong bì`);
}
main().catch(e => { console.error("Lỗi:", e.message); process.exit(1); });
