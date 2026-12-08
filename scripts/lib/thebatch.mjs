// thebatch.mjs — đọc sitemap The Batch, chọn bài mới, chọn link gốc.
//
// Hàm thuần để test được không cần mạng:
//   isBatchArticleUrl(url)
//   parseSitemap(xml)
//   pickBatchArticles(entries, { seen, max })
//   extractLinks(html, baseUrl)
//   pickOriginLinks(links, { max })
//   parseBatchPage(html, url)   → { title, date, text, links }
//   hostLabel(url)

import { decodeEntities, extractArticle, parseFeed, stripHtml } from "./feed.mjs";

const BATCH_HOST = "deeplearning.ai";

/** URL bài The Batch: /the-batch/<slug>, bỏ trang tag/page. */
export function isBatchArticleUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (!/(^|\.)deeplearning\.ai$/i.test(parsed.hostname)) return false;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length !== 2 || parts[0] !== "the-batch") return false;
  return !["tag", "page", "category", "author"].includes(parts[1].toLowerCase());
}

/** URL chuẩn để so trùng: bỏ hash, bỏ "/" cuối, hạ host. */
export function normalizeUrl(url) {
  try {
    const parsed = new URL(String(url));
    parsed.hash = "";
    parsed.hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.protocol}//${parsed.host}${pathname}${parsed.search}`;
  } catch {
    return String(url ?? "").trim();
  }
}

/** Mọi <loc> trong sitemap, kèm <lastmod> nếu có. */
export function parseSitemap(xml) {
  const text = String(xml ?? "");
  const out = [];
  const re = /<url\b[^>]*>([\s\S]*?)<\/url>/gi;
  let match;
  while ((match = re.exec(text)) !== null) {
    const block = match[1];
    const locMatch = /<loc\b[^>]*>([\s\S]*?)<\/loc>/i.exec(block);
    if (!locMatch) continue;
    const loc = stripHtml(locMatch[1]);
    const lastRaw = /<lastmod\b[^>]*>([\s\S]*?)<\/lastmod>/i.exec(block);
    const last = lastRaw ? stripHtml(lastRaw[1]) : null;
    const lastAt = last ? Date.parse(last) : Number.NaN;
    out.push({ loc, lastmod: Number.isFinite(lastAt) ? new Date(lastAt).toISOString() : null });
  }
  // Sitemap index: giữ luôn URL sitemap con (caller tự tải sâu nếu cần).
  const indexRe = /<sitemap\b[^>]*>([\s\S]*?)<\/sitemap>/gi;
  while ((match = indexRe.exec(text)) !== null) {
    const locMatch = /<loc\b[^>]*>([\s\S]*?)<\/loc>/i.exec(match[1]);
    if (!locMatch) continue;
    const loc = stripHtml(locMatch[1]);
    const lastRaw = /<lastmod\b[^>]*>([\s\S]*?)<\/lastmod>/i.exec(match[1]);
    const last = lastRaw ? stripHtml(lastRaw[1]) : null;
    const lastAt = last ? Date.parse(last) : Number.NaN;
    out.push({ loc, lastmod: Number.isFinite(lastAt) ? new Date(lastAt).toISOString() : null });
  }
  return out;
}

/** Bài mới chưa thấy: sắp theo lastmod mới trước rồi tới URL, cắt `max`. */
export function pickBatchArticles(entries, options = {}) {
  const seen = new Set([...(options.seen ?? [])].map((url) => normalizeUrl(url)));
  const max = Number.isInteger(options.max) && options.max > 0 ? options.max : 15;
  const articles = (Array.isArray(entries) ? entries : [])
    .filter((entry) => entry && typeof entry.loc === "string" && isBatchArticleUrl(entry.loc))
    .filter((entry) => !seen.has(normalizeUrl(entry.loc)));
  articles.sort((a, b) => {
    const left = a.lastmod ? Date.parse(a.lastmod) : 0;
    const right = b.lastmod ? Date.parse(b.lastmod) : 0;
    return right - left || b.loc.localeCompare(a.loc);
  });
  return articles.slice(0, max);
}

const BLOCKED_HOSTS = [
  "x.com",
  "twitter.com",
  "t.co",
  "youtube.com",
  "youtu.be",
  "wikipedia.org",
  "bit.ly",
  "buff.ly",
  "linkedin.com",
  "facebook.com",
  "instagram.com",
  "threads.net",
  "tiktok.com",
  "reddit.com",
  "news.ycombinator.com",
  "deeplearning.ai",
  "dlai.onelink.me",
  "elevenlabs.io",
  "apps.apple.com",
  "play.google.com",
  "google.com",
];

const SHARE_PATH = /\/(share|sharer|intent|submit)(\/|$)/i;

const HIGH_VALUE = [
  /(^|\.)openai\.com$/i,
  /(^|\.)anthropic\.com$/i,
  /(^|\.)deepmind\.google$/i,
  /(^|\.)ai\.google$/i,
  /(^|\.)blog\.google$/i,
  /(^|\.)research\.google$/i,
  /(^|\.)microsoft\.com$/i,
  /(^|\.)nvidia\.com$/i,
  /(^|\.)huggingface\.co$/i,
  /(^|\.)mistral\.ai$/i,
  /(^|\.)meta\.com$/i,
  /(^|\.)ai\.meta\.com$/i,
  /(^|\.)aws\.amazon\.com$/i,
  /(^|\.)cohere\.com$/i,
  /(^|\.)stability\.ai$/i,
];

const RESEARCH = [
  /(^|\.)arxiv\.org$/i,
  /(^|\.)github\.com$/i,
  /(^|\.)nature\.com$/i,
  /(^|\.)science\.org$/i,
  /(^|\.)sciencedirect\.com$/i,
  /(^|\.)ieee\.org$/i,
  /(^|\.)acm\.org$/i,
  /(^|\.)phys\.org$/i,
  /(^|\.)newscientist\.com$/i,
];

const PRESS = [
  /(^|\.)technologyreview\.com$/i,
  /(^|\.)arstechnica\.com$/i,
  /(^|\.)theverge\.com$/i,
  /(^|\.)wired\.com$/i,
  /(^|\.)venturebeat\.com$/i,
  /(^|\.)reuters\.com$/i,
  /(^|\.)ft\.com$/i,
  /(^|\.)wsj\.com$/i,
  /(^|\.)bloomberg\.com$/i,
  /(^|\.)cnbc\.com$/i,
  /(^|\.)techcrunch\.com$/i,
  /(^|\.)theinformation\.com$/i,
];

function scoreHost(host) {
  if (HIGH_VALUE.some((re) => re.test(host))) return 10;
  if (RESEARCH.some((re) => re.test(host))) return 8;
  if (PRESS.some((re) => re.test(host))) return 6;
  return 3;
}

export function isBlockedOriginUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return true;
  }
  if (!/^https?:$/i.test(parsed.protocol)) return true;
  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  if (BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`))) return true;
  if (SHARE_PATH.test(parsed.pathname)) return true;
  return false;
}

/**
 * Kết quả của một bài The Batch: `null` nếu tải được ít nhất một trang gốc;
 * ngược lại là dòng cách ly kèm lý do thật (không có link đáng tải / không tải
 * được link nào). Tách khỏi script để test được không cần mạng.
 */
export function originOutcome(articleUrl, originUrls, fetchedCount) {
  if (fetchedCount > 0) return null;
  const list = Array.isArray(originUrls) ? originUrls : [];
  return {
    layer: "fetch",
    reason: "no_origin",
    url: articleUrl,
    detail:
      list.length === 0
        ? "bài không có link ngoài đáng tải"
        : `không tải được ${list.length} link gốc`,
  };
}

/** Mọi link http(s) tuyệt đối trong HTML, bỏ trùng, giữ thứ tự. */
export function extractLinks(html, baseUrl) {
  const text = String(html ?? "").replace(/<!--[\s\S]*?-->/g, " ");
  const out = [];
  const seen = new Set();
  const re = /<a\b[^>]*href\s*=\s*("([^"]*)"|'([^']*)')[^>]*>/gi;
  let match;
  while ((match = re.exec(text)) !== null) {
    const raw = decodeEntities(match[2] ?? match[3] ?? "").trim();
    if (!raw || raw.startsWith("#")) continue;
    let absolute;
    try {
      absolute = new URL(raw, baseUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absolute)) continue;
    const key = normalizeUrl(absolute);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(absolute);
  }
  return out;
}

/**
 * Chọn ≤ `max` link gốc đáng tải: ưu tiên trang công ty/phòng lab, arXiv,
 * GitHub, báo khoa học; bỏ mạng xã hội, video, wiki, trang chia sẻ.
 */
export function pickOriginLinks(links, options = {}) {
  const max = Number.isInteger(options.max) && options.max > 0 ? options.max : 3;
  const before = options.beforeUrl ? normalizeUrl(options.beforeUrl) : null;
  const scored = [];
  for (const url of Array.isArray(links) ? links : []) {
    if (isBlockedOriginUrl(url)) continue;
    const normalized = normalizeUrl(url);
    if (before && normalized === before) continue;
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      continue;
    }
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    const depth = parsed.pathname.split("/").filter(Boolean).length;
    // Trang công ty/phòng lab và nghiên cứu lên trước; còn lại giữ thứ tự xuất
    // hiện trong bài (link đầu thường là nguồn chính). Bản tin tổng hợp giữ đúng
    // thứ tự vì mỗi link là một tin riêng.
    const score = options.digest ? 0 : scoreHost(host);
    scored.push({
      url,
      host,
      score: score >= 8 ? score : 0,
      position: scored.length,
      depth,
    });
  }
  scored.sort((a, b) => b.score - a.score || a.position - b.position);
  return scored.slice(0, max).map((item) => item.url);
}

/** Tiêu đề trang: og:title, rồi <title>, rồi <h1>. */
export function parseArticleTitle(html) {
  const text = String(html ?? "");
  const og = /<meta\b[^>]*property\s*=\s*["']og:title["'][^>]*content\s*=\s*["']([^"']+)["'][^>]*>/i.exec(text) ??
    /<meta\b[^>]*content\s*=\s*["']([^"']+)["'][^>]*property\s*=\s*["']og:title["'][^>]*>/i.exec(text);
  if (og) {
    const title = stripHtml(decodeEntities(og[1])).trim();
    if (title.length > 0) return title;
  }
  const titleTag = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(text);
  if (titleTag) {
    const title = stripHtml(titleTag[1]).trim();
    if (title.length > 0) return title;
  }
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(text);
  return h1 ? stripHtml(h1[1]).trim() || null : null;
}

/** Ngày `datePublished` trong JSON-LD (hoặc meta article:published_time). */
export function parseJsonLdDate(html) {
  const text = String(html ?? "");
  const patterns = [
    /"datePublished"\s*:\s*"([^"]+)"/i,
    /"dateCreated"\s*:\s*"([^"]+)"/i,
    /<meta\b[^>]*property\s*=\s*["']article:published_time["'][^>]*content\s*=\s*["']([^"']+)["'][^>]*>/i,
    /<meta\b[^>]*content\s*=\s*["']([^"']+)["'][^>]*property\s*=\s*["']article:published_time["'][^>]*>/i,
    /<time\b[^>]*datetime\s*=\s*["']([^"']+)["'][^>]*>/i,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (!match) continue;
    const at = Date.parse(decodeEntities(match[1]));
    if (Number.isFinite(at)) return new Date(at).toISOString();
  }
  return null;
}

/**
 * Thân bài The Batch: khối `prose` trong <article> tới hết </article>. Link ở
 * thanh điều hướng, chân trang, quảng cáo app nằm ngoài khối này nên bị bỏ.
 * Không thấy cấu trúc đó (trang khác, trang gốc) thì trả cả trang.
 */
export function batchBody(html) {
  const text = String(html ?? "");
  const articleStart = text.search(/<article\b/i);
  const articleEnd = articleStart >= 0 ? text.indexOf("</article>", articleStart) : -1;
  if (articleStart < 0 || articleEnd < 0) return text;
  const article = text.slice(articleStart, articleEnd);
  const prose = article.search(/<div\b[^>]*class\s*=\s*["'][^"']*\bprose\b/i);
  return prose >= 0 ? article.slice(prose) : article;
}

/** Bản tin tổng hợp "Data Points": mỗi đoạn là một tin riêng, mỗi tin một link. */
export function isDigest(bodyText) {
  return /\bedition of Data Points\b/i.test(String(bodyText ?? ""));
}

/** Bỏ dòng của trình đọc âm thanh nhúng đầu bài. */
function cleanContext(text) {
  return String(text ?? "")
    .replace(/Loading the Elevenlabs Text to Speech AudioNative Player\.*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Ngữ cảnh của từng link trong bản tin tổng hợp: mỗi tin mở bằng một đoạn tiêu
 * đề in đậm (`<p><strong>`), nên cắt thân bài theo các đoạn đó; mọi link trong
 * một tin nhận chữ của đúng tin ấy. Trả Map url chuẩn hoá → chữ.
 */
export function digestContexts(bodyHtml, baseUrl) {
  const text = String(bodyHtml ?? "");
  const starts = [0];
  const headline = /<p\b[^>]*>\s*<strong\b/gi;
  let match;
  while ((match = headline.exec(text)) !== null) if (match.index > 0) starts.push(match.index);
  starts.push(text.length);
  const out = new Map();
  for (let index = 0; index + 1 < starts.length; index += 1) {
    const chunk = text.slice(starts[index], starts[index + 1]);
    const context = cleanContext(stripHtml(decodeEntities(chunk))).slice(0, 4000);
    if (!context) continue;
    for (const link of extractLinks(chunk, baseUrl)) {
      const key = normalizeUrl(link);
      if (!out.has(key)) out.set(key, context);
    }
  }
  return out;
}

/** Đọc một trang The Batch: tiêu đề, ngày, chữ, link ngoài (chỉ trong thân bài). */
export function parseBatchPage(html, url) {
  const text = String(html ?? "");
  const body = batchBody(text);
  const bodyText = extractArticle(text, 12_000);
  const digest = isDigest(stripHtml(body));
  return {
    title: parseArticleTitle(text) ?? parseFeed(text).title ?? url,
    date: parseJsonLdDate(text),
    text: cleanContext(bodyText),
    links: extractLinks(body, url),
    digest,
    contexts: digest ? digestContexts(body, url) : new Map(),
  };
}

const HOST_LABELS = {
  "openai.com": "OpenAI",
  "anthropic.com": "Anthropic",
  "deepmind.google": "Google DeepMind",
  "ai.google": "Google AI",
  "blog.google": "Google",
  "research.google": "Google Research",
  "microsoft.com": "Microsoft",
  "nvidia.com": "NVIDIA",
  "huggingface.co": "Hugging Face",
  "mistral.ai": "Mistral AI",
  "meta.com": "Meta",
  "ai.meta.com": "Meta AI",
  "aws.amazon.com": "AWS",
  "cohere.com": "Cohere",
  "arxiv.org": "arXiv",
  "github.com": "GitHub",
  "nature.com": "Nature",
  "science.org": "Science",
  "technologyreview.com": "MIT Technology Review",
  "arstechnica.com": "Ars Technica",
  "theverge.com": "The Verge",
  "wired.com": "WIRED",
  "reuters.com": "Reuters",
  "ft.com": "Financial Times",
  "bloomberg.com": "Bloomberg",
};

/** Tên thực thể ngắn cho một link gốc: tên đã biết, không thì host bỏ www. */
export function hostLabel(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return String(url ?? "");
  }
  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  for (const [key, label] of Object.entries(HOST_LABELS)) {
    if (host === key || host.endsWith(`.${key}`)) return label;
  }
  return host;
}

export { BATCH_HOST };
