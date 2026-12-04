#!/usr/bin/env node
// Lấy tweet công khai qua Apify (actor kaitoeasyapi/twitter-x-data-tweet-scraper) cho nguồn X của Radar — CHẠY THỬ, một lần, có người bấm.
//
// Dùng:
//   node scripts/x-apify-fetch.mjs            chạy thật (cần token)
//   node scripts/x-apify-fetch.mjs --dry      chỉ in input sẽ gửi, không gọi Apify
//
// Token (điều #5 prd/06): KHÔNG dán vào chat, KHÔNG ghi vào repo. Đọc theo thứ tự:
//   1. biến môi trường APIFY_TOKEN
//   2. file ~/.config/rightly/apify.env  (một dòng: APIFY_TOKEN=apify_api_...)
//
// Đầu ra (thư mục data/ đã gitignore):
//   data/x/raw-<runId>.json        bản thô từ Apify, đã che SĐT/email (xoá sau 30 ngày theo §5.5)
//   data/x/envelopes-<runId>.json  phong bì L0 raw_envelope@1 dựng từ bản thô
//   data/x/normalized-<runId>.json bản ghi chuẩn: đã che SĐT/email, giữ link gốc, tác giả công khai
//   data/x/run-<runId>.json        nhật ký lần chạy: actor, build, input, số lượng, chi phí
// Sau khi chạy xong, dataset trên Apify bị xoá (provider_cleanup, kiến trúc §5.5).

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { maskPayload, envelopes } from "./lib/apify.mjs";
import { resolveCap, exitCodeFor, perRunUsd } from "./lib/cap.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
// Actor chính: kaitoeasyapi (gói Free không giới hạn số tweet, $0,14/1.000).
// apidojo/tweet-scraper ($0,40/1.000) chỉ trả tối đa 10 tweet với gói Free (thử ngày 01/12/2026) → để làm đường dự phòng khi lên gói trả phí.
const ACTOR = "kaitoeasyapi~twitter-x-data-tweet-scraper-pay-per-result-cheapest";
const BUILD = "1.1.178";               // ghim bản build đã kiểm (LIMITED_PERMISSIONS, không có trường đăng nhập)
const PER_QUERY = 30;                  // mỗi truy vấn; 6 truy vấn ≈ 180 tweet ≈ $0,03 ở giá $0,14/1.000 tweet
const MAX_ITEMS = PER_QUERY * 6;
const MAX_USD = 0.25;                  // trần chi phí của lần thử
const SINCE_DAYS = 14;

function token(){
  if (process.env.APIFY_TOKEN) return process.env.APIFY_TOKEN.trim();
  const f = path.join(os.homedir(), ".config/rightly/apify.env");
  if (fs.existsSync(f)) {
    const m = fs.readFileSync(f, "utf8").match(/^\s*APIFY_TOKEN\s*=\s*(\S+)/m);
    if (m) return m[1].replace(/^["']|["']$/g, "");
  }
  return null;
}

const since = new Date(Date.now() - SINCE_DAYS * 864e5).toISOString().slice(0, 10);
// Truy vấn theo nhóm khách và đối thủ đã khai (persona = chính RIGHTLY)
const QUERIES = [
  `"ChatGPT for Sales" -is:retweet since:${since}`,
  `"Prospecting Agent" HubSpot -is:retweet since:${since}`,
  `(from:clay_gtm OR from:clayhq OR from:kareemamin) -is:retweet since:${since}`,
  `Vietnam (startup OR SaaS) (raises OR funding OR launches OR "Series A") -is:retweet since:${since}`,
  `("B2B sales" OR "lead generation" OR "outbound") Vietnam -is:retweet since:${since}`,
  `(startup OR SaaS OR "AI agent") lang:vi -is:retweet since:${since}`,
];

const INPUT = {
  searchTerms: QUERIES,
  maxItems: MAX_ITEMS,
  queryType: "Latest",
};

const PII = s => String(s || "")
  .replace(/(\+?84|0)(?:[\s.\-]?\d){8,10}/g, "[SĐT đã che]")
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email đã che]");

function normalize(t){
  const a = t.author || {};
  const url = t.url || t.twitterUrl || (a.userName && t.id ? `https://x.com/${a.userName}/status/${t.id}` : "");
  return {
    source_id: "x", source_tier: "grey", origin: `x@apify:${ACTOR}@${BUILD}`,
    license_note: "Tweet công khai; chạy thử một lần do người bấm; chưa duyệt pháp lý để chạy theo lịch (điều #3)",
    actor_id: ACTOR, external_id: String(t.id || ""), url,
    date: t.createdAt ? new Date(t.createdAt).toISOString() : null,
    text: PII(t.text || t.fullText || ""),
    lang: t.lang || "",
    author: { handle: a.userName || "", name: a.name || "", followers: a.followers ?? null, verified: !!(a.isBlueVerified || a.isVerified), description: PII(a.description || "") },
    metrics: { likes: t.likeCount ?? 0, replies: t.replyCount ?? 0, retweets: t.retweetCount ?? 0, quotes: t.quoteCount ?? 0, views: t.viewCount ?? null },
    query: t.searchTerm || (Number.isInteger(t.searchTermIndex) ? QUERIES[t.searchTermIndex] : "") || "",
    is_reply: !!t.isReply, is_quote: !!t.isQuote,
  };
}

async function api(p, opt = {}, tok){
  const r = await fetch(`https://api.apify.com/v2${p}`, { ...opt, headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}`, ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(`${opt.method || "GET"} ${p} → ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.status === 204 ? null : r.json();
}

async function main(){
  const cap = resolveCap(MAX_USD);
  console.log(`Actor ${ACTOR} @ build ${BUILD} · tối đa ${MAX_ITEMS} tweet · trần $${cap} · từ ${since}`);
  QUERIES.forEach(q => console.log("  truy vấn:", q));
  if (DRY) { console.log(JSON.stringify(INPUT, null, 1)); return; }
  const tok = token();
  if (!tok) {
    console.error("\nChưa có token Apify. Tạo file ~/.config/rightly/apify.env chứa một dòng APIFY_TOKEN=... (chmod 600), hoặc export APIFY_TOKEN. Không dán token vào chat.");
    process.exit(2);
  }
  const start = Date.now();
  // Mỗi truy vấn một lần chạy với trần riêng: actor dùng chung maxItems cho mọi truy vấn, truy vấn đầu sẽ ăn hết phần.
  const runs = [], items = [];
  for (const [qi, q] of QUERIES.entries()) {
    const input = { ...INPUT, searchTerms: [q], maxItems: PER_QUERY };
    const run = (await api(`/acts/${ACTOR}/runs?build=${BUILD}&maxTotalChargeUsd=${perRunUsd(cap, QUERIES.length).toFixed(3)}&maxItems=${PER_QUERY}`, { method: "POST", body: JSON.stringify(input) }, tok)).data;
    let st = run;
    while (["READY", "RUNNING"].includes(st.status)) {
      await new Promise(r => setTimeout(r, 4000));
      st = (await api(`/actor-runs/${run.id}`, {}, tok)).data;
    }
    const got = st.defaultDatasetId ? await api(`/datasets/${st.defaultDatasetId}/items?clean=true&format=json`, {}, tok) : [];
    got.forEach(t => { t.searchTermIndex = qi; });
    items.push(...got);
    let cleanup = "đã xoá dataset, kho key-value và hàng đợi trên Apify";
    try { await api(`/datasets/${st.defaultDatasetId}`, { method: "DELETE" }, tok); } catch (e) { cleanup = "chưa xoá được: " + e.message; }
    runs.push({ run_id: run.id, query: q, status: st.status, fetched: got.length, cost_usd: st.usageTotalUsd ?? null, cleanup });
    console.log(`  [${qi + 1}/${QUERIES.length}] ${st.status} · ${got.length} tweet · $${st.usageTotalUsd ?? "?"} · ${q}`);
  }
  // Apify ghi phí trễ vài giây sau khi run xong: đọc lại chi phí thật
  await new Promise(r => setTimeout(r, 8000));
  for (const r of runs) { const d = (await api(`/actor-runs/${r.run_id}`, {}, tok)).data; r.cost_usd = d.usageTotalUsd ?? r.cost_usd; r.charged_events = d.chargedEventCounts ?? null; }
  const id = runs[0].run_id;
  const dir = path.join(ROOT, "data/x"); fs.mkdirSync(dir, { recursive: true });
  const norm = items.filter(t => t && (t.id || t.url)).map(normalize);
  const seen = new Set(), dedup = norm.filter(r => !seen.has(r.external_id) && seen.add(r.external_id));
  const cost = runs.reduce((a, r) => a + (r.cost_usd || 0), 0);
  const log = {
    run_id: id, actor: ACTOR, build: BUILD, status: runs.every(r => r.status === "SUCCEEDED") ? "SUCCEEDED" : "PARTIAL",
    started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { ...INPUT, maxItemsPerQuery: PER_QUERY }, runs, fetched: items.length, valid: dedup.length, duplicates: norm.length - dedup.length,
    cost_usd: Math.round(cost * 10000) / 10000,
    provider_cleanup: runs.every(r => r.cleanup.startsWith("đã")) ? "đã xoá dataset, kho key-value và hàng đợi trên Apify" : "có kho chưa xoá được",
  };
  const cleanRaw = items.map((x) => maskPayload(x));
  const envs = envelopes("x", id, cleanRaw, { kind: "apify_actor", ref: `${ACTOR}@${BUILD}`, log, fetchedAt: log.finished });
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(cleanRaw, null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(dedup, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · hợp lệ ${log.valid} · trùng ${log.duplicates} · chi phí ${log.cost_usd} USD · ${log.provider_cleanup}`);
  console.log(`Ghi: data/x/normalized-${id}.json · ${envs.length} phong bì`);
}
main().catch(e => { console.error("Lỗi:", e.message); process.exit(exitCodeFor(e)); });
