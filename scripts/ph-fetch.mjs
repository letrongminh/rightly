#!/usr/bin/env node
// Nguồn Product Hunt: sản phẩm mới ra mắt quanh bán hàng B2B, CRM, marketing tự động, AI — CHẠY THỬ, một lần, có người bấm.
//
// Dùng feed Atom công khai theo danh mục (www.producthunt.com/feed?category=<danh mục>): không đăng nhập, không token, không cookie;
// robots.txt không chặn /feed. Feed có tên sản phẩm, mô tả ngắn của người ra mắt, ngày đăng, link trang sản phẩm; KHÔNG có số lượt
// bình chọn. Số bình chọn: API GraphQL (token nhà phát triển, mặc định cấm dùng thương mại nếu chưa xin phép hello@producthunt.com)
// hoặc actor Apify đọc trang. CPO chọn actor (02/12/2026, trần $0,5 mỗi lần thử): cờ --votes gọi maximedupre/product-hunt-scraper
// (build ghim, LIMITED_PERMISSIONS, không trường đăng nhập, $0,0034 mỗi sản phẩm) cho ĐÚNG các link feed đã giữ, rồi xoá dataset.
// Ngày trên feed là ngày ĐĂNG BÀI, thường trước ngày ra mắt vài ngày (Product Hunt cho hẹn lịch). Khi actor trả về, ngày ra mắt lấy của
// actor; xem luật "cùng một lần ra mắt" ở dưới. Sản phẩm không xác nhận được lần ra mắt bị bỏ khỏi lần chạy có --votes.
//
// Danh mục sai tên thì Product Hunt trả feed chung, không báo lỗi: script kiểm <id> của feed và bỏ danh mục đó.
//
// Dùng:
//   node scripts/ph-fetch.mjs          chạy thật
//   node scripts/ph-fetch.mjs --dry    chỉ in danh mục
//   node scripts/ph-fetch.mjs --votes  thêm số bình chọn, hạng trong ngày qua actor Apify (có phí; cần token Apify)
//
// Đầu ra (data/ đã gitignore): data/ph/raw-<id>.json, envelopes-<id>.json, normalized-<id>.json, run-<id>.json, latest.txt
// Không giữ tên người ra mắt (feed có trường author): không cần cho thẻ (điều #4 prd/06).

import fs from "node:fs";
import path from "node:path";
import { maskPayload, envelopes, runActor, settleCosts, token } from "./lib/apify.mjs";
import { resolveCap, exitCodeFor } from "./lib/cap.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const VOTES = process.argv.includes("--votes");
const VOTES_ACTOR = "maximedupre~product-hunt-scraper", VOTES_BUILD = "12.1.1", VOTES_MAX_USD = 0.45;   // ghim build đã đọc input schema ngày 02/12/2026
const FEED = "https://www.producthunt.com/feed";
const UA = "RIGHTLY-prototype/0.1 (public-source test run)";
// Hai trục như HN, GitHub (prd/09 §3). Tên danh mục đã thử ngày 02/12/2026: các tên khác (ai-agents, lead-generation…) rơi về feed chung.
const CATEGORIES = [
  ...["sales", "crm", "marketing-automation", "email-marketing"].map((c) => ({ c, axis: "sales" })),
  ...["artificial-intelligence"].map((c) => ({ c, axis: "ai" })),   // ai-software trả feed chung ở lần chạy 02/12/2026: bỏ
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
  const cap = resolveCap(VOTES_MAX_USD);
  console.log(`Feed ${FEED} · ${CATEGORIES.length} danh mục · ra mắt trong ${MAX_AGE_DAYS} ngày`);
  if (DRY) { CATEGORIES.forEach((x) => console.log(`  ${x.axis.padEnd(5)} ${FEED}?category=${x.c}`)); if (VOTES) console.log(`  + số bình chọn: ${VOTES_ACTOR}@${VOTES_BUILD}, trần $${cap}, $0,0034 mỗi sản phẩm`); return; }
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
    source_id: "ph", source_tier: VOTES ? "grey" : "green", origin: "www.producthunt.com/feed (feed Atom công khai theo danh mục)",
    license_note: VOTES ? "Feed công khai của Product Hunt; số bình chọn đọc qua actor Apify (Xám); chạy thử một lần do người bấm" : "Feed công khai của Product Hunt; chạy thử một lần do người bấm; không có số bình chọn",
    external_id: e.post_id, url: e.url, date: e.published, updated: e.updated, title: e.name, text: e.tagline,
    product: e.name, tagline: e.tagline, platform: "Product Hunt", kind: "ph_launch", categories: e.categories, axis: e.axis, query: e.categories.join(", "),
  }));
  // Số bình chọn qua actor (tuỳ chọn)
  let votes = null, votesRaw = null;
  if (VOTES && kept.length) {
    const slug = (u) => (String(u).match(/\/products\/([^/?#]+)/) || [])[1] || null;
    const tok = token();
    const r = await runActor({ actor: VOTES_ACTOR, build: VOTES_BUILD, maxUsd: cap, maxItems: kept.length, label: "số bình chọn", timeoutSecs: 900,
      input: { target: "pageUrls", productHuntPageUrls: kept.map((k) => ({ url: k.url })), maxNbItemsToScrape: kept.length } }, tok);
    const cost = await settleCosts([r.run], tok);
    const bySlug = new Map(r.items.filter((x) => slug(x.url)).map((x) => [slug(x.url), x]));
    const vnDay = (d) => Math.floor(Date.parse(d) / 864e5);
    let attached = 0, mismatch = 0, missing = 0;
    const unverified = new Set();
    for (const k of kept) {
      const x = slug(k.url) && bySlug.get(slug(k.url));
      if (!x) { missing++; unverified.add(k); continue; }
      // Cùng một lần ra mắt khi: (1) ngày ra mắt (giờ California) sau ngày đăng bài trên feed, tối đa 30 ngày; (2) đã ra mắt trước lúc chạy
      // (lịch hẹn trong tương lai thì chưa phải "ra mắt"); (3) bài là lần ra mắt mới nhất của sản phẩm (launchNumber = launchesCount),
      // vì actor trả số của lần mới nhất. Không đạt thì bỏ khỏi lần chạy (lý do trong nhật ký), không giữ ngày đăng bài với nhãn "Ra mắt".
      const gap = x.launchDate ? vnDay(x.launchDate) - vnDay(k.date) : null;
      const why = gap == null ? "actor không trả ngày ra mắt"
        : gap < -1 || gap > 30 ? `lần ra mắt ${x.launchDate} ngoài khoảng của bài đăng ${k.date.slice(0, 10)}`
        : Date.parse(x.launchDate) > start ? `lịch ra mắt ${x.launchDate} chưa tới`
        : x.launchNumber && x.launchesCount && x.launchNumber !== x.launchesCount ? `actor trả lần ra mắt thứ ${x.launchNumber}/${x.launchesCount}` : null;
      if (why) { mismatch++; k.votes_note = why; unverified.add(k); continue; }
      Object.assign(k, { votes: x.upvotesCount ?? null, comments: x.commentsCount ?? null, day_rank: x.dayRank ?? null, launch_date: x.launchDate, posted: k.date, date: `${x.launchDate}T00:00:00-08:00` });
      attached++;
    }
    const dropped = kept.filter((k) => unverified.has(k)).map((k) => ({ external_id: k.external_id, title: k.title, reason: k.votes_note || "actor không trả sản phẩm này" }));
    for (let i = kept.length - 1; i >= 0; i--) if (unverified.has(kept[i])) kept.splice(i, 1);
    votesRaw = r.items.map((x) => maskPayload(x));
    votes = { actor: VOTES_ACTOR, build: VOTES_BUILD, run_id: r.run.run_id, status: r.run.status, fetched: r.items.length, attached, mismatch, missing, dropped, cost_usd: cost, cleanup: r.run.cleanup, charged_events: r.run.charged_events };
    console.log(`  số bình chọn: actor trả ${r.items.length} · gắn ${attached} · bỏ vì không xác nhận được lần ra mắt ${mismatch + missing} · $${cost}`);
  }
  const id = "ph-" + new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 13);
  const dir = path.join(ROOT, "data/ph"); fs.mkdirSync(dir, { recursive: true });
  const log = { run_id: id, connector: "rss", origin: FEED, status: "SUCCEEDED", started: new Date(start).toISOString(), finished: new Date().toISOString(),
    input: { categories: CATEGORIES.map((x) => `${x.c} (${x.axis})`), max_age_days: MAX_AGE_DAYS }, runs,
    fetched: all.length, unique: unique.length, valid: kept.length, duplicates: all.length - unique.length, filtered: unique.length - kept.length, filtered_reasons: { older_than_days: unique.filter((e) => !(Date.parse(e.published) >= cutoff)).length, missing_link_or_name: unique.filter((e) => !e.url || !e.name).length, launch_unverified: votes?.dropped?.length ?? 0 }, cost_usd: votes?.cost_usd ?? 0, provider_cleanup: votes ? votes.cleanup : "Không dùng bên trung gian", votes,
    actor: votes ? VOTES_ACTOR : null, build: votes ? VOTES_BUILD : null };
  const envs = envelopes("ph", id, kept, { log, fetchedAt: log.finished });
  if (votesRaw) fs.writeFileSync(path.join(dir, `votes-${id}.json`), JSON.stringify(votesRaw, null, 1));   // bản thô của actor (đã che), làm bằng chứng cho số bình chọn
  fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(kept.map((x) => maskPayload(x)), null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(kept, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Lấy ${log.fetched} · trùng ${log.duplicates} · loại ${log.filtered} (quá ${MAX_AGE_DAYS} ngày ${log.filtered_reasons.older_than_days}, thiếu link/tên ${log.filtered_reasons.missing_link_or_name}) · giữ ${log.valid} · ${envs.length} phong bì · data/ph/`);
}
main().catch((e) => { console.error("Lỗi:", e.message); process.exit(exitCodeFor(e)); });
