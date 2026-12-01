#!/usr/bin/env node
// Nguồn Tuyển dụng (VietnamWorks): công ty ngành IT Software/SaaS đang tuyển sales, BD, presales, growth — CHẠY THỬ, một lần, có người bấm.
//
// Dùng API tìm việc công khai mà chính trang vietnamworks.com gọi (ms.vietnamworks.com/job-search/v1.0/search):
// không đăng nhập, không cookie, robots.txt chỉ chặn trang hồ sơ, nộp đơn, đăng nhập.
// (ITviec trả 403 và TopCV, Glints chặn trình duyệt tự động → không lấy, ghi trong bản khai.)
//
// Dùng:
//   node scripts/vnw-fetch.mjs          chạy thật
//   node scripts/vnw-fetch.mjs --dry    chỉ in truy vấn
//
// Đầu ra (data/ đã gitignore): data/vnw/raw-<id>.json (job thô của API, đã che PII), envelopes-<id>.json
// (raw_envelope@1), normalized-<id>.json, run-<id>.json, latest.txt
// Không giữ tên người liên hệ, địa chỉ email, số điện thoại trong tin (điều #4 prd/06).

import fs from "node:fs";
import path from "node:path";
import { maskPayload, envelopes } from "./lib/apify.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const API = "https://ms.vietnamworks.com/job-search/v1.0/search";
const UA = "RIGHTLY-prototype/0.1 (public-source test run)";
const INDUSTRY = { id: "25", name: "IT Software/SaaS" };
const QUERIES = ["sales", "kinh doanh", "business development", "presales", "account executive", "growth marketing"];
const FUNCTIONS = /^(Sales|Marketing)/;   // nhóm chức năng của vị trí
const PER_PAGE = 50, MAX_PAGES = 3, MAX_AGE_DAYS = 30;

const PII = s => String(s || "")
  .replace(/(\+?84|0)(?:[\s.\-]?\d){8,10}/g, "[SĐT đã che]")
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email đã che]");
const plain = s => PII(String(s || "").replace(/<li>/gi, "\n• ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim());

async function page(q, p){
  const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify({ userId: 0, query: q, filter: [{ field: "industriesV3.industryV3Id", value: INDUSTRY.id }], ranges: [], order: [], hitsPerPage: PER_PAGE, page: p }) });
  if (!r.ok) throw new Error(`${q} trang ${p} → ${r.status}`);
  return r.json();
}

function normalize(j, q){
  const fn = j.jobFunction || {};
  return {
    source_id: "vnw", source_tier: "grey", origin: "ms.vietnamworks.com/job-search (API công khai của trang)",
    license_note: "Tin tuyển dụng công khai; chạy thử một lần do người bấm; không lấy thông tin người liên hệ",
    external_id: String(j.jobId), url: j.jobUrl || `https://www.vietnamworks.com/${j.alias}-${j.jobId}-jv`,
    date: j.approvedOn || j.createdOn || null, updated: j.onlineOn || j.lastUpdatedOn || null, expires: j.expiredOn || null,
    title: j.jobTitle, company: j.companyName, company_id: String(j.companyId || ""), company_size: j.companySize || "",
    company_profile: plain(j.companyProfile).slice(0, 400),
    industry: (j.industriesV3 || []).map(i => i.industryV3Name).filter(Boolean),
    function: [fn.parentName, ...(fn.children || []).map(c => c.name)].filter(Boolean).join(" › "),
    level: j.jobLevel || "", recruits: Number(j.numberOfRecruits) || null, salary: j.isSalaryVisible ? (j.prettySalary || "") : "",
    city: [...new Set((j.workingLocations || []).map(w => w.cityNameVI || w.cityName).filter(Boolean))],
    description: plain(j.jobDescription).slice(0, 1200), requirement: plain(j.jobRequirement).slice(0, 600),
    query: q,
  };
}

async function main(){
  console.log(`API ${API} · ngành ${INDUSTRY.name} · ${QUERIES.length} truy vấn · tối đa ${MAX_PAGES} trang × ${PER_PAGE}`);
  if (DRY) { QUERIES.forEach(q => console.log("  truy vấn:", q)); return; }
  const start = Date.now(), all = [], raw = [], runs = [];
  for (const q of QUERIES) {
    let got = 0, hits = 0;
    for (let p = 0; p < MAX_PAGES; p++) {
      const d = await page(q, p); hits = d.meta?.nbHits ?? 0;
      (d.data || []).forEach(j => { raw.push(j); all.push(normalize(j, q)); got++; });   // L0: job thô của API
      if (p + 1 >= (d.meta?.nbPages ?? 0)) break;
      await new Promise(r => setTimeout(r, 800));
    }
    runs.push({ query: q, hits, fetched: got });
    console.log(`  ${got}/${hits} tin · ${q}`);
  }
  const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;
  const seen = new Set();
  const kept = all.filter(r => !seen.has(r.external_id) && seen.add(r.external_id))
    .filter(r => FUNCTIONS.test(r.function) && new Date(r.updated || r.date).getTime() >= cutoff);
  const id = "vnw-" + new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 13);
  const dir = path.join(ROOT, "data/vnw"); fs.mkdirSync(dir, { recursive: true });
  const log = { run_id: id, connector: "http_json", origin: API, status: "SUCCEEDED", started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { queries: QUERIES, industry: INDUSTRY, functions: String(FUNCTIONS), max_age_days: MAX_AGE_DAYS }, runs,
    fetched: all.length, unique: seen.size, valid: kept.length, duplicates: all.length - seen.size, filtered: seen.size - kept.length, cost_usd: 0, provider_cleanup: "Không dùng bên trung gian" };
  const cleanRaw = raw.map((x) => maskPayload(x));
  const envs = envelopes("vnw", id, cleanRaw, { request: log.input, fetchedAt: log.finished });
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(cleanRaw, null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(kept, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · trùng ${log.duplicates} · giữ ${log.valid} (Sales/Marketing, cập nhật trong ${MAX_AGE_DAYS} ngày) · data/vnw/normalized-${id}.json · ${envs.length} phong bì`);
}
main().catch(e => { console.error("Lỗi:", e.message); process.exit(1); });
