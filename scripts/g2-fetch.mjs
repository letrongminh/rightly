#!/usr/bin/env node
// Nguồn Than phiền về đối thủ (G2): đánh giá 1–3 sao gần đây của công cụ tìm khách, làm giàu dữ liệu — CHẠY THỬ, một lần, có người bấm.
// G2 chặn truy cập trực tiếp (403) → actor azzouzana/g2-scraper (LIMITED_PERMISSIONS, không có trường đăng nhập).
// Dùng: node scripts/g2-fetch.mjs [--dry]. Đầu ra: data/g2/… (data/ đã gitignore). Không giữ tên người viết đánh giá (điều #4).

import { token, runActor, settleCosts, PII, save } from "./lib/apify.mjs";
import { resolveCap, exitCodeFor, perRunUsd, CapError } from "./lib/cap.mjs";

const ACTOR = "azzouzana~g2-scraper", BUILD = "0.0.41";
const PER_PRODUCT = 12, MAX_USD = 0.4, LOOKBACK = 180;   // actor đòi trần tối thiểu $0,10 mỗi lần chạy
const PRODUCTS = ["clay-com", "apollo-io", "hubspot-sales-hub", "zoominfo-salesos"];

// Không giữ user_name. Link dựng theo mẫu URL chuẩn của G2 (bản actor trả về có slug "undefined").
const norm = (r, product) => {
  const slug = r.productSlug || product, id = String(r.reviewId || "");
  return {
    source_id: "g2", source_tier: "grey", origin: `g2@apify:${ACTOR}@${BUILD}`,
    license_note: "Đánh giá công khai trên G2; chạy thử một lần do người bấm; không giữ tên người viết; chưa duyệt pháp lý để chạy theo lịch (điều #3)",
    external_id: id, url: id ? `https://www.g2.com/products/${slug}/reviews/${slug}-review-${id}` : "", url_from_actor: r.reviewUrl || "",
    date: r.published_at || null, product: r.product_name || slug, product_slug: slug,
    stars: r.rating ?? null, scale: r.rating_scale ?? 5, title: PII(r.title || ""),
    likes: PII(r.whatDoYouLike || ""), dislikes: PII(r.whatDoYouDislike || ""), segment: r.company_segment_label || "", country: r.country || "",
  };
};

async function main(){
  const cap = resolveCap(MAX_USD);
  // Actor đòi trần tối thiểu $0,10 MỖI lần chạy: hạn mức nhỏ hơn thì không đủ một sản phẩm.
  const MIN_RUN = 0.1;
  if (cap < MIN_RUN) throw new CapError(`g2 cần ít nhất $${MIN_RUN} mỗi lần chạy, hạn mức là $${cap}`);
  const products = PRODUCTS.slice(0, Math.min(PRODUCTS.length, Math.max(1, Math.floor(cap / MIN_RUN + 1e-9))));
  const perRun = perRunUsd(cap, products.length);
  console.log(`Actor ${ACTOR}@${BUILD} · ${products.length} sản phẩm × ${PER_PRODUCT} · ≤3 sao · ${LOOKBACK} ngày · trần $${cap}`);
  if (process.argv.includes("--dry")) return;
  const tok = token(), start = Date.now(), raw = [], out = [], runs = [];
  for (const p of products) {
    const input = { productUrl: p, sortOrder: "most_recent", maxItems: 50 /* tối thiểu của actor; trần thật đặt ở cấp lần chạy */, starFilterCondition: "maximum", starFilterValue: 3, lookbackDays: LOOKBACK };
    try {
      const { items, run } = await runActor({ actor: ACTOR, build: BUILD, input, maxUsd: perRun.toFixed(3), maxItems: PER_PRODUCT, label: p }, tok);
      raw.push(...items.map(({ user_name, ...r }) => r));   // không giữ tên người viết, kể cả bản thô out.push(...items.map(r => norm(r, p))); runs.push({ ...run, product: p });
    } catch (e) { console.log(`  ${p}: lỗi ${e.message.slice(0, 200)}`); runs.push({ product: p, status: "FAILED", fetched: 0, cost_usd: 0, cleanup: "đã xoá (không có dataset)", error: e.message.slice(0, 300) }); }
  }
  const cost = await settleCosts(runs.filter(r => r.run_id), tok);
  const seen = new Set(), dedup = out.filter(r => r.external_id && !seen.has(r.external_id) && seen.add(r.external_id));
  const id = runs.find(r => r.run_id)?.run_id || "g2-" + start;
  save("g2", id, raw, dedup, { run_id: id, actor: ACTOR, build: BUILD, status: runs.every(r => r.status === "SUCCEEDED") ? "SUCCEEDED" : "PARTIAL",
    started: new Date(start).toISOString(), finished: new Date().toISOString(), input: { products, perProduct: PER_PRODUCT, maxStars: 3, lookbackDays: LOOKBACK },
    runs, fetched: raw.length, valid: dedup.length, duplicates: out.length - dedup.length, cost_usd: cost,
    provider_cleanup: runs.every(r => r.cleanup.startsWith("đã")) ? "đã xoá dataset, kho key-value và hàng đợi trên Apify" : "có kho chưa xoá được" });
}
main().catch(e => { console.error("Lỗi:", e.message); process.exit(exitCodeFor(e)); });
