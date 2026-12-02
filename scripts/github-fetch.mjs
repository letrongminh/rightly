#!/usr/bin/env node
// Nguồn GitHub: repo mã nguồn mở MỚI (tạo trong 30 ngày) quanh bán hàng B2B, CRM, tìm khách, AI SDR đang được gắn sao nhanh — CHẠY THỬ, một lần, có người bấm.
//
// Dùng REST API tìm repo công khai (api.github.com/search/repositories), không token: hạn mức 10 lượt tìm/phút nên nghỉ 7 giây giữa hai truy vấn.
// Một lần chụp chỉ khẳng định được "repo tạo ngày X, hôm nay có N sao" (đà tăng tính từ lúc tạo). "Tăng bao nhiêu sao trong 7 ngày"
// cần hai lần chụp: chưa làm (prd/09 §4).
//
// Dùng:
//   node scripts/github-fetch.mjs          chạy thật
//   node scripts/github-fetch.mjs --dry    chỉ in truy vấn
//
// Đầu ra (data/ đã gitignore): data/github/raw-<id>.json, envelopes-<id>.json, normalized-<id>.json, run-<id>.json, latest.txt

import fs from "node:fs";
import path from "node:path";
import { maskPayload, envelopes } from "./lib/apify.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const API = "https://api.github.com/search/repositories";
const UA = "RIGHTLY-prototype/0.1 (public-source test run)";
// Hai trục như nguồn HN: công cụ bán hàng, tìm khách (ngưỡng thấp) và công cụ AI agent đang nổi (ngưỡng cao)
const TOPICS = [
  ...["sales", "crm", "lead-generation", "sales-automation", "cold-email", "outbound", "prospecting", "ai-sdr", "b2b", "gtm"].map((t) => ({ t, axis: "sales", min: 20 })),
  ...["ai-agents", "mcp", "agentic-ai"].map((t) => ({ t, axis: "ai", min: 1000 })),
];
const PER_QUERY = 30, MAX_AGE_DAYS = 30;

async function search({ t, min }, since) {
  const q = `topic:${t} created:>=${since} stars:>=${min}`;
  let r;
  for (let attempt = 1; attempt <= 3; attempt++) {   // hết hạn mức (403/429): chờ 65 giây rồi thử lại, tối đa 3 lần
    r = await fetch(`${API}?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=${PER_QUERY}`, { headers: { "User-Agent": UA, Accept: "application/vnd.github+json" } });
    if (r.status !== 403 && r.status !== 429) break;
    console.log(`    ! ${r.status} (hạn mức), chờ 65 giây, lần ${attempt}`); await new Promise((res) => setTimeout(res, 65000));
  }
  if (!r.ok) throw new Error(`${q} → ${r.status} ${(await r.text()).slice(0, 120)}`);
  return { q, ...(await r.json()) };
}

function normalize(x, { t: topic, axis }, fetchedAt) {
  return {
    source_id: "github", source_tier: "green", origin: "api.github.com/search/repositories (REST API công khai)",
    license_note: "Repo công khai trên GitHub; chạy thử một lần do người bấm",
    external_id: String(x.id), url: x.html_url, date: x.created_at, updated: x.pushed_at,
    title: x.full_name, text: x.description || null, owner: x.owner?.login || null, owner_type: x.owner?.type || null,
    stars: Number(x.stargazers_count) || 0, forks: Number(x.forks_count) || 0, language: x.language || null,
    topics: x.topics || [], homepage: x.homepage || null, license: x.license?.spdx_id || null,
    age_days: Math.max(0, Math.floor((fetchedAt - Date.parse(x.created_at)) / 864e5)),   // số ngày từ lúc tạo tới lúc chụp
    query: topic, axis,
  };
}

async function main() {
  const since = new Date(Date.now() - MAX_AGE_DAYS * 864e5).toISOString().slice(0, 10);
  console.log(`API ${API} · ${TOPICS.length} topic · tạo từ ${since} · sắp theo sao`);
  if (DRY) { TOPICS.forEach((x) => console.log(`  ${x.axis.padEnd(5)} topic:${x.t} created:>=${since} stars:>=${x.min}`)); return; }
  const start = Date.now(), all = [], runs = [];
  for (const [k, x] of TOPICS.entries()) {
    if (k) await new Promise((r) => setTimeout(r, 7000));
    const d = await search(x, since);
    (d.items || []).forEach((it) => all.push(normalize(it, x, start)));
    runs.push({ query: d.q, axis: x.axis, hits: d.total_count ?? 0, fetched: (d.items || []).length });
    console.log(`  ${(d.items || []).length}/${d.total_count ?? 0} · topic:${x.t}`);
    if ((d.total_count ?? 0) > (d.items || []).length) console.log(`    ! chỉ lấy ${(d.items || []).length}/${d.total_count}: kết quả bị cắt (chưa phân trang)`);
  }
  const seen = new Set();
  const kept = all.filter((r) => !seen.has(r.external_id) && seen.add(r.external_id));
  const id = "github-" + new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 13);
  const dir = path.join(ROOT, "data/github"); fs.mkdirSync(dir, { recursive: true });
  const log = { run_id: id, connector: "http_json", origin: API, status: "SUCCEEDED", started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { topics: TOPICS.map((x) => `${x.t} (${x.axis})`), thresholds: [...new Map(TOPICS.map((x) => [x.axis, `${x.axis === "ai" ? "AI agent" : "bán hàng"}: ≥ ${x.min} sao`])).values()], created_since: since, max_age_days: MAX_AGE_DAYS, per_query: PER_QUERY }, runs,
    fetched: all.length, unique: seen.size, valid: kept.length, duplicates: all.length - seen.size, filtered: 0, cost_usd: 0, provider_cleanup: "Không dùng bên trung gian" };
  const envs = envelopes("github", id, kept, { log, fetchedAt: log.finished });
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(kept.map((x) => maskPayload(x)), null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(kept, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · trùng ${log.duplicates} · giữ ${log.valid} repo · ${envs.length} phong bì · data/github/`);
}
main().catch((e) => { console.error("Lỗi:", e.message); process.exit(1); });
