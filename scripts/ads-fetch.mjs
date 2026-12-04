#!/usr/bin/env node
// Nguồn Ai đang chạy quảng cáo tìm khách (Meta Ad Library, Việt Nam): doanh nghiệp phần mềm, AI đang trả tiền quảng cáo — CHẠY THỬ, một lần, có người bấm.
// Thư viện quảng cáo Meta là dữ liệu công khai, không cần đăng nhập để xem. API chính thức (ads_archive) chỉ trả quảng cáo chính trị ngoài EU,
// nên đi qua actor chính chủ apify/facebook-ads-scraper (LIMITED_PERMISSIONS, không có trường đăng nhập). Không bật includeAboutPage (có SĐT, địa chỉ).
// Dùng: node scripts/ads-fetch.mjs [--dry]. Đầu ra: data/ads/… (data/ đã gitignore).

import { token, runActor, settleCosts, PII, save } from "./lib/apify.mjs";
import { resolveCap, exitCodeFor, perRunUsd } from "./lib/cap.mjs";

const ACTOR = "apify~facebook-ads-scraper", BUILD = "0.0.416";
const PER_QUERY = 15, MAX_USD = 0.5;
const KEYWORDS = ["phần mềm CRM", "phần mềm quản lý bán hàng", "chatbot AI doanh nghiệp", "tự động hóa marketing", "giải pháp AI cho doanh nghiệp"];
const libUrl = q => `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=VN&is_targeted_country=false&media_type=all&q=${encodeURIComponent(q)}&search_type=keyword_unordered`;

const first = (...v) => v.find(x => x != null && x !== "");
const norm = (a, q) => {
  const s = a.snapshot || {}, card = (s.cards || [])[0] || {};
  const body = first(s.body?.text, typeof s.body === "string" ? s.body : null, card.body, a.adText, "");
  const id = String(first(a.adArchiveID, a.adArchiveId, a.ad_archive_id, a.adId, ""));
  const start = first(a.startDateFormatted, a.startDate && new Date(a.startDate * 1000).toISOString(), a.start_date && new Date(a.start_date * 1000).toISOString());
  return {
    source_id: "ads", source_tier: "grey", origin: `meta-ad-library@apify:${ACTOR}@${BUILD}`,
    license_note: "Quảng cáo công khai trong Thư viện quảng cáo Meta; chạy thử một lần do người bấm",
    external_id: id, url: id ? `https://www.facebook.com/ads/library/?id=${id}` : "",
    date: start || null, active: a.isActive ?? null,
    page_id: String(first(a.pageID, a.pageId, a.page_id, "")), page_name: first(a.pageName, s.page_name, ""), page_url: first(s.page_profile_uri, a.pageUrl, ""),
    page_likes: first(s.page_like_count, null), page_category: (s.page_categories || []).join(", "),
    text: PII(body).slice(0, 800), title: PII(first(s.title, card.title, "")), cta: first(s.cta_text, card.cta_text, ""), link: first(s.link_url, card.link_url, ""),
    platforms: a.publisherPlatform || a.publisher_platform || [], collation: first(a.collationCount, a.collation_count, null),
    query: q,
  };
};

async function main(){
  const cap = resolveCap(MAX_USD);
  console.log(`Actor ${ACTOR}@${BUILD} · ${KEYWORDS.length} từ khoá × ${PER_QUERY} quảng cáo · VN · đang chạy · trần $${cap}`);
  if (process.argv.includes("--dry")) { KEYWORDS.forEach(k => console.log("  ", libUrl(k))); return; }
  const tok = token(), start = Date.now(), raw = [], out = [], runs = [];
  for (const q of KEYWORDS) {
    const input = { startUrls: [{ url: libUrl(q) }], resultsLimit: PER_QUERY, isDetailsPerAd: false, includeAboutPage: false, enrichWithEcommerceData: false };
    const { items, run } = await runActor({ actor: ACTOR, build: BUILD, input, maxUsd: perRunUsd(cap, KEYWORDS.length).toFixed(3), maxItems: PER_QUERY, label: q }, tok);
    raw.push(...items); out.push(...items.map(a => norm(a, q))); runs.push({ ...run, query: q });
  }
  const cost = await settleCosts(runs, tok);
  const seen = new Set(), dedup = out.filter(r => r.external_id && !seen.has(r.external_id) && seen.add(r.external_id));
  const id = runs[0].run_id;
  save("ads", id, raw, dedup, { run_id: id, actor: ACTOR, build: BUILD, status: runs.every(r => r.status === "SUCCEEDED") ? "SUCCEEDED" : "PARTIAL",
    started: new Date(start).toISOString(), finished: new Date().toISOString(), input: { keywords: KEYWORDS, perQuery: PER_QUERY, country: "VN", active: true },
    runs, fetched: raw.length, valid: dedup.length, duplicates: out.length - dedup.length, cost_usd: cost,
    provider_cleanup: runs.every(r => r.cleanup.startsWith("đã")) ? "đã xoá dataset, kho key-value và hàng đợi trên Apify" : "có kho chưa xoá được" });
}
main().catch(e => { console.error("Lỗi:", e.message); process.exit(exitCodeFor(e)); });
