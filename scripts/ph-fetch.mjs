#!/usr/bin/env node
// Nguồn Product Hunt: sản phẩm mới ra mắt quanh bán hàng B2B, CRM, marketing tự động, AI — CHẠY THỬ, một lần, có người bấm.
//
// Dùng feed Atom công khai theo danh mục (www.producthunt.com/feed?category=<danh mục>): không đăng nhập, không token, không cookie;
// robots.txt không chặn /feed. Feed có tên sản phẩm, mô tả ngắn của người ra mắt, ngày đăng, link trang sản phẩm; KHÔNG có số lượt
// bình chọn. Số bình chọn chỉ có qua API GraphQL (token nhà phát triển, mặc định cấm dùng thương mại nếu chưa xin phép
// hello@producthunt.com) hoặc actor đọc trang: chưa dùng (prd/09 §6).
//
// Danh mục sai tên thì Product Hunt trả feed chung, không báo lỗi: script kiểm <id> của feed và bỏ danh mục đó.
//
// Dùng:
//   node scripts/ph-fetch.mjs          chạy thật
//   node scripts/ph-fetch.mjs --dry    chỉ in danh mục
//
// Đầu ra (data/ đã gitignore): data/ph/raw-<id>.json, envelopes-<id>.json, normalized-<id>.json, run-<id>.json, latest.txt
// Không giữ tên người ra mắt (feed có trường author): không cần cho thẻ (điều #4 prd/06).

import fs from "node:fs";
import path from "node:path";
import { maskPayload, envelopes } from "./lib/apify.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const FEED = "https://www.producthunt.com/feed";
const UA = "RIGHTLY-prototype/0.1 (public-source test run)";
// Hai trục như HN, GitHub (prd/09 §3). Tên danh mục đã thử ngày 02/12/2026: các tên khác (ai-agents, lead-generation…) rơi về feed chung.
const CATEGORIES = [
  ...["sales", "crm", "marketing-automation", "email-marketing"].map((c) => ({ c, axis: "sales" })),
  ...["artificial-intelligence", "ai-software"].map((c) => ({ c, axis: "ai" })),
];
const MAX_AGE_DAYS = 30;

const unxml = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const tag = (s, t) => (s.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] ?? null;

function parse(xml) {
  const feedId = tag(xml.split("<entry>")[0], "id");
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
    const e = m[1];
    const html = unxml(tag(e, "content"));
    const tagline = (html.match(/<p>\s*([\s\S]*?)\s*<\/p>/) || [])[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || null;
    return { post_id: (tag(e, "id") || "").replace(/^.*Post\//, ""), published: tag(e, "published"), updated: tag(e, "updated"),
      url: (e.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/) || [])[1] || null, name: unxml(tag(e, "title")).trim(), tagline };
  });
  return { feedId, entries };
}

async function main() {
  console.log(`Feed ${FEED} · ${CATEGORIES.length} danh mục · ra mắt trong ${MAX_AGE_DAYS} ngày`);
  if (DRY) { CATEGORIES.forEach((x) => console.log(`  ${x.axis.padEnd(5)} ${FEED}?category=${x.c}`)); return; }
  const start = Date.now(), all = [], runs = [];
  for (const x of CATEGORIES) {
    const r = await fetch(`${FEED}?category=${encodeURIComponent(x.c)}`, { headers: { "User-Agent": UA, Accept: "application/atom+xml" } });
    if (!r.ok) throw new Error(`${x.c} → ${r.status}`);
    const { feedId, entries } = parse(await r.text());
    const valid = String(feedId || "").includes(`category=${x.c}`);
    runs.push({ category: x.c, axis: x.axis, feed_id: feedId, valid_category: valid, fetched: valid ? entries.length : 0 });
    if (!valid) { console.log(`  bỏ · ${x.c}: Product Hunt trả feed chung (${feedId})`); continue; }
    entries.forEach((e) => all.push({ ...e, category: x.c, axis: x.axis }));
    console.log(`  ${entries.length} · ${x.c}`);
    await new Promise((res) => setTimeout(res, 1000));
  }
  const cutoff = start - MAX_AGE_DAYS * 864e5;
  const byId = new Map();
  for (const e of all) {
    const prev = byId.get(e.post_id);
    if (prev) { prev.categories.push(e.category); if (e.axis === "sales") prev.axis = "sales"; continue; }   // một sản phẩm ở nhiều danh mục: một bản ghi
    byId.set(e.post_id, { ...e, categories: [e.category] });
  }
  const unique = [...byId.values()];
  const kept = unique.filter((e) => e.url && e.name && Date.parse(e.published) >= cutoff).map((e) => ({
    source_id: "ph", source_tier: "green", origin: "www.producthunt.com/feed (feed Atom công khai theo danh mục)",
    license_note: "Feed công khai của Product Hunt; chạy thử một lần do người bấm; không có số bình chọn",
    external_id: e.post_id, url: e.url, date: e.published, updated: e.updated, title: e.name, text: e.tagline,
    product: e.name, tagline: e.tagline, platform: "Product Hunt", kind: "ph_launch", categories: e.categories, axis: e.axis, query: e.categories.join(", "),
  }));
  const id = "ph-" + new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 13);
  const dir = path.join(ROOT, "data/ph"); fs.mkdirSync(dir, { recursive: true });
  const log = { run_id: id, connector: "rss", origin: FEED, status: "SUCCEEDED", started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { categories: CATEGORIES.map((x) => `${x.c} (${x.axis})`), max_age_days: MAX_AGE_DAYS }, runs,
    fetched: all.length, unique: unique.length, valid: kept.length, duplicates: all.length - unique.length, filtered: unique.length - kept.length, filtered_reasons: { older_than_days: unique.filter((e) => !(Date.parse(e.published) >= cutoff)).length, missing_link_or_name: unique.filter((e) => !e.url || !e.name).length }, cost_usd: 0, provider_cleanup: "Không dùng bên trung gian" };
  const envs = envelopes("ph", id, kept, { log, fetchedAt: log.finished });
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(kept.map((x) => maskPayload(x)), null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(kept, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · trùng ${log.duplicates} · loại ${log.filtered} (quá ${MAX_AGE_DAYS} ngày ${log.filtered_reasons.older_than_days}, thiếu link/tên ${log.filtered_reasons.missing_link_or_name}) · giữ ${log.valid} · ${envs.length} phong bì · data/ph/`);
}
main().catch((e) => { console.error("Lỗi:", e.message); process.exit(1); });
