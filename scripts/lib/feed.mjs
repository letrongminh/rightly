// feed.mjs — đọc RSS 2.0 / Atom, lọc tin, tải bài gốc.
//
// Không thêm thư viện: toàn bộ là Node thuần (kien-truc/04, luật "không thêm
// dependency" của repo). Dùng cho `scripts/feed-fetch.mjs` (8 nguồn AI chính
// thức) và `scripts/thebatch-fetch.mjs` (tải trang gốc).
//
// Hàm thuần để test được không cần mạng:
//   parseFeed(xml)              → { format, title, items[] }
//   selectItems(items, opts)    → lọc quá cũ, sắp mới trước, cắt maxItems
//   extractArticle(html)        → chữ chính của trang (bỏ nav/script/style)
//   robotsAllows(text, url)     → tôn trọng robots.txt
//   createRateLimiter(ms)       → ≥ 1 giây mỗi host
//   fetchArticleText(url, opts) → tải + trích chữ, có timeout

export const DEFAULT_UA = "RIGHTLY-prototype/0.1 (public-source reader)";
export const DEFAULT_TIMEOUT_MS = 20_000;
export const DEFAULT_MIN_HOST_INTERVAL_MS = 1_000;

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  copy: "©",
  reg: "®",
  trade: "™",
  middot: "·",
  bull: "•",
  deg: "°",
};

/** Giải mã entity HTML/XML (named + số thập phân + hex). */
export function decodeEntities(value) {
  return String(value ?? "").replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (whole, body) => {
    if (body[0] === "#") {
      const hex = body[1] === "x" || body[1] === "X";
      const code = Number.parseInt(hex ? body.slice(2) : body.slice(1), hex ? 16 : 10);
      if (!Number.isFinite(code) || code <= 0) return whole;
      try {
        return String.fromCodePoint(code);
      } catch {
        return whole;
      }
    }
    const low = body.toLowerCase();
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, low) ? NAMED_ENTITIES[low] : whole;
  });
}

function unwrapCdata(value) {
  return String(value ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .trim();
}

function firstTag(block, names) {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`<${escaped}\\b[^>]*>([\\s\\S]*?)</${escaped}>`, "i").exec(block);
    if (match && match[1] != null) {
      const text = unwrapCdata(match[1]);
      if (text.length > 0) return text;
    }
  }
  return null;
}

/** Chữ thuần từ một đoạn HTML (dùng cho tóm tắt trong feed). */
export function stripHtml(html) {
  const decoded = decodeEntities(unwrapCdata(html));
  return decoded
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function attr(tag, name) {
  const match = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(tag);
  return match ? decodeEntities(match[2] ?? match[3] ?? "") : null;
}

function isoOrNull(value) {
  if (!value) return null;
  const text = stripHtml(value).trim();
  if (text.length === 0) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function rssLink(block) {
  const plain = firstTag(block, ["link", "guid"]);
  if (plain) {
    const text = stripHtml(plain);
    if (/^https?:\/\//i.test(text)) return text;
  }
  const tagMatch = /<link\b[^>]*>/i.exec(block);
  if (tagMatch) {
    const href = attr(tagMatch[0], "href");
    if (href && /^https?:\/\//i.test(href)) return href;
  }
  return null;
}

function atomLink(block) {
  const tags = block.match(/<link\b[^>]*>/gi) ?? [];
  let fallback = null;
  for (const tag of tags) {
    const href = attr(tag, "href");
    if (!href) continue;
    const rel = (attr(tag, "rel") ?? "alternate").toLowerCase();
    if (rel === "alternate") return href;
    if (!fallback) fallback = href;
  }
  return fallback;
}

function itemTitle(block) {
  const raw = firstTag(block, ["title"]);
  return raw ? stripHtml(raw).replace(/\s+/g, " ").trim() : null;
}

function itemSummary(block, format) {
  const raw =
    format === "atom"
      ? firstTag(block, ["summary", "content"])
      : firstTag(block, ["content:encoded", "description", "summary", "content"]);
  return raw ? stripHtml(raw) : null;
}

function itemDate(block, format) {
  const raw =
    format === "atom"
      ? firstTag(block, ["published", "updated", "issued", "modified"])
      : firstTag(block, ["pubDate", "dc:date", "published", "updated", "date"]);
  return isoOrNull(raw);
}

/**
 * Đọc RSS 2.0 hoặc Atom. Trả về item theo thứ tự trong tài liệu; việc sắp và
 * lọc tuổi do `selectItems` làm. Mục thiếu link hoặc tiêu đề bị bỏ.
 */
export function parseFeed(xml) {
  const text = String(xml ?? "");
  const isAtom = /<feed\b/i.test(text) && !/<rss\b/i.test(text);
  const format = isAtom ? "atom" : "rss";
  const channelTitle = (() => {
    const channel = /<channel\b[^>]*>([\s\S]*?)<\/channel>/i.exec(text);
    const source = channel ? channel[1] : text;
    const raw = firstTag(source, ["title"]);
    return raw ? stripHtml(raw) : null;
  })();

  const blocks = [];
  const re = isAtom ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = re.exec(text)) !== null) blocks.push(match[1]);

  const items = [];
  for (const block of blocks) {
    const link = isAtom ? atomLink(block) : rssLink(block);
    const title = itemTitle(block);
    if (!link || !title) continue;
    const summary = itemSummary(block, format);
    items.push({
      title,
      link: link.trim(),
      date: itemDate(block, format),
      summary: summary && summary.length > 0 ? summary : null,
      guid: firstTag(block, ["guid", "id"]) ?? link,
    });
  }
  return { format, title: channelTitle, items };
}

/**
 * Sắp mới trước, bỏ mục quá `maxAgeDays` ngày (mục không có ngày thì giữ, xếp
 * cuối), rồi cắt `maxItems`.
 */
export function selectItems(items, options = {}) {
  const maxItems = Number.isInteger(options.maxItems) && options.maxItems > 0 ? options.maxItems : Infinity;
  const maxAgeDays = Number.isFinite(options.maxAgeDays) && options.maxAgeDays > 0 ? options.maxAgeDays : null;
  const now = options.now instanceof Date ? options.now : new Date(options.now ?? Date.now());
  const cutoff = maxAgeDays === null ? null : now.getTime() - maxAgeDays * 86_400_000;

  let droppedOld = 0;
  const kept = [];
  for (const item of Array.isArray(items) ? items : []) {
    const at = item && item.date ? Date.parse(item.date) : Number.NaN;
    if (cutoff !== null && Number.isFinite(at) && at < cutoff) {
      droppedOld += 1;
      continue;
    }
    kept.push(item);
  }
  kept.sort((a, b) => {
    const left = a && a.date ? Date.parse(a.date) : Number.NaN;
    const right = b && b.date ? Date.parse(b.date) : Number.NaN;
    if (Number.isFinite(left) && Number.isFinite(right)) return right - left;
    if (Number.isFinite(left)) return -1;
    if (Number.isFinite(right)) return 1;
    return 0;
  });
  return { items: kept.slice(0, maxItems), droppedOld, total: kept.length };
}

/** Chữ chính của một trang: ưu tiên <article>, rồi <main>, rồi <body>. */
export function extractArticle(html, maxChars = 6000) {
  let source = String(html ?? "").replace(/<!--[\s\S]*?-->/g, " ");
  const article = /<article\b[^>]*>([\s\S]*?)<\/article>/i.exec(source);
  if (article) {
    source = article[1];
  } else {
    const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(source);
    if (main) source = main[1];
    else {
      const body = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(source);
      if (body) source = body[1];
    }
  }

  const text = source
    .replace(/<(script|style|noscript|svg|iframe|nav|header|footer|aside|form|template)\b[^>]*>[\s\S]*?<\/\1>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|blockquote|pre)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const plain = decodeEntities(text)
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (plain.length <= maxChars) return plain;
  const cut = plain.slice(0, maxChars);
  const space = cut.lastIndexOf(" ");
  return `${(space > maxChars * 0.6 ? cut.slice(0, space) : cut).replace(/\s+$/, "")}…`;
}

function pathMatches(pattern, path) {
  if (!pattern) return false;
  let re = "^";
  for (const char of pattern) {
    if (char === "*") re += ".*";
    else if (char === "$") re += "$";
    else re += char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  try {
    return new RegExp(re).test(path);
  } catch {
    return path.startsWith(pattern);
  }
}

/**
 * robots.txt đơn giản: nhóm `User-agent` khớp (`*` hoặc token trong UA), luật
 * Allow/Disallow, khớp dài nhất thắng, bằng nhau thì Allow thắng. Không có luật
 * khớp = cho phép.
 */
export function robotsAllows(robotsText, url, ua = DEFAULT_UA) {
  const text = String(robotsText ?? "");
  if (text.trim().length === 0) return true;
  const groups = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (line.length === 0) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (key === "user-agent") {
      if (!current || current.rules.length > 0) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if ((key === "allow" || key === "disallow") && current) {
      current.rules.push({ allow: key === "allow", path: value });
    }
  }

  const token = String(ua ?? "").toLowerCase();
  let chosen = groups.filter((group) => group.agents.some((agent) => agent !== "*" && token.includes(agent)));
  if (chosen.length === 0) chosen = groups.filter((group) => group.agents.includes("*"));
  if (chosen.length === 0) return true;

  let path = "/";
  try {
    const parsed = new URL(url);
    path = `${parsed.pathname}${parsed.search}`;
  } catch {
    path = String(url);
  }

  let best = null;
  for (const group of chosen) {
    for (const rule of group.rules) {
      if (!rule.path) continue;
      if (!pathMatches(rule.path, path)) continue;
      if (
        best === null ||
        rule.path.length > best.path.length ||
        (rule.path.length === best.path.length && rule.allow && !best.allow)
      ) {
        best = rule;
      }
    }
  }
  return best === null ? true : best.allow;
}

/** Giãn cách ≥ `minIntervalMs` giữa hai lần gọi cùng một host. */
export function createRateLimiter(minIntervalMs = DEFAULT_MIN_HOST_INTERVAL_MS) {
  const last = new Map();
  return {
    async wait(url) {
      let host = "";
      try {
        host = new URL(url).host.toLowerCase();
      } catch {
        host = String(url);
      }
      const previous = last.get(host) ?? 0;
      const delta = previous + minIntervalMs - Date.now();
      if (delta > 0) await new Promise((resolve) => setTimeout(resolve, delta));
      last.set(host, Date.now());
    },
  };
}

/** GET một URL, trả text; lỗi mạng/HTTP ném lỗi có `status` nếu có. */
export async function fetchText(url, options = {}) {
  const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": options.ua ?? DEFAULT_UA,
        Accept: options.accept ?? "text/html,application/xhtml+xml,application/xml,text/xml;q=0.9,*/*;q=0.8",
        ...(options.headers ?? {}),
      },
    });
    const body = await response.text();
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status} cho ${url}`);
      error.status = response.status;
      throw error;
    }
    return body;
  } catch (error) {
    if (error && error.name === "AbortError") {
      const timedOut = new Error(`quá hạn ${Math.round(timeoutMs / 1000)} giây cho ${url}`);
      timedOut.timeout = true;
      throw timedOut;
    }
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchFeed(url, options = {}) {
  const xml = await fetchText(url, { ...options, accept: "application/rss+xml,application/atom+xml,application/xml,text/xml;q=0.9,*/*;q=0.8" });
  return parseFeed(xml);
}

const robotsCache = new Map();

async function robotsFor(url, options) {
  let origin;
  try {
    origin = new URL(url).origin;
  } catch {
    return "";
  }
  if (robotsCache.has(origin)) return robotsCache.get(origin);
  let text = "";
  try {
    text = await fetchText(`${origin}/robots.txt`, {
      ...options,
      accept: "text/plain,*/*;q=0.5",
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    });
  } catch {
    // Không đọc được robots.txt: coi như không có luật (vẫn tôn trọng UA).
    text = "";
  }
  robotsCache.set(origin, text);
  return text;
}

/**
 * Tải một trang bài và trích chữ chính, tôn trọng robots.txt và giãn cách host.
 * Trả về `{ ok, text, error, status }`; không ném để nguồn còn chạy tiếp.
 */
export async function fetchArticleText(url, options = {}) {
  const limiter = options.limiter ?? createRateLimiter(options.minHostIntervalMs ?? DEFAULT_MIN_HOST_INTERVAL_MS);
  try {
    const robots = await robotsFor(url, options);
    if (!robotsAllows(robots, url, options.ua ?? DEFAULT_UA)) {
      return { ok: false, text: null, error: "robots_disallow", status: null };
    }
    await limiter.wait(url);
    const html = await fetchText(url, options);
    if (options.beforeExtract) options.beforeExtract(html, url);
    const text = extractArticle(html, options.maxChars ?? 6000);
    if (!text || text.length < 40) {
      return { ok: false, text: null, error: "empty_text", status: null };
    }
    return { ok: true, text, error: null, status: null };
  } catch (error) {
    return {
      ok: false,
      text: null,
      error: error && error.message ? error.message : String(error),
      status: error && Number.isFinite(error.status) ? error.status : null,
    };
  }
}
