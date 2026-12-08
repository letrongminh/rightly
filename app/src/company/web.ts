import dns from 'node:dns/promises';
import net from 'node:net';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Đọc web công khai cho mô tả trang Công ty (planning/doc-nhu-san-pham-tin-ai.md việc 7).
 *
 * Cùng luật với `scripts/research.mjs` và bản khai `config/sources/web_research.json`:
 * GET, robots.txt từng host, UA rõ ràng, không cookie, không đăng nhập, chặn địa chỉ
 * nội bộ (kiểm lại sau mỗi chuyển hướng), chỉ nhận HTML, che email/SĐT trước khi dùng.
 * Văn bản trang là DỮ LIỆU, không phải chỉ dẫn.
 */

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WEB_RESEARCH_CONFIG = join(REPO_ROOT, 'config', 'sources', 'web_research.json');

export interface WebLimits {
  maxPages: number;
  maxDepth: number;
  maxWallMs: number;
  politeDelayMs: number;
  maxRedirects: number;
  maxBytesPerPage: number;
  textCap: number;
  promptPageChars: number;
  promptTotalChars: number;
  promptMaxPages: number;
  searchResults: number;
  ua: string;
  blockedHosts: string[];
}

interface ResearchDeclaration {
  research?: {
    max_pages?: number;
    max_depth?: number;
    max_wall_ms?: number;
    polite_delay_ms?: number;
    blocked_domains?: string[];
  };
}

const DEFAULTS: WebLimits = {
  maxPages: 8,
  maxDepth: 2,
  maxWallMs: 150000,
  politeDelayMs: 1600,
  maxRedirects: 5,
  maxBytesPerPage: 2_000_000,
  textCap: 20000,
  promptPageChars: 5000,
  promptTotalChars: 38000,
  promptMaxPages: 7,
  searchResults: 6,
  ua: 'RIGHTLY-research/0.1 (prototype)',
  blockedHosts: [],
};

/** Trần đọc lấy từ bản khai nguồn; thiếu file thì dùng mặc định (không chặn chạy thử). */
export function loadWebLimits(): WebLimits {
  try {
    const parsed = JSON.parse(readFileSync(WEB_RESEARCH_CONFIG, 'utf8')) as ResearchDeclaration;
    const r = parsed.research ?? {};
    return {
      ...DEFAULTS,
      maxPages: r.max_pages ?? DEFAULTS.maxPages,
      maxDepth: r.max_depth ?? DEFAULTS.maxDepth,
      maxWallMs: r.max_wall_ms ?? DEFAULTS.maxWallMs,
      politeDelayMs: r.polite_delay_ms ?? DEFAULTS.politeDelayMs,
      blockedHosts: (r.blocked_domains ?? []).map((host) => host.toLowerCase().replace(/^www\./, '')),
    };
  } catch {
    return DEFAULTS;
  }
}

export interface WebPage {
  url: string;
  final_url: string;
  fetched_at: string;
  title: string;
  text: string;
  kind: string;
  depth: number;
  blocked_reason?: string;
  skipped_reason?: string;
}

export interface SearchResult {
  engine: string;
  query: string;
  status: 'ok' | 'blocked' | 'error';
  blocked_reason?: string;
  results: string[];
}

export interface CrawlResult {
  pages: WebPage[];
  searches: SearchResult[];
  blocked: number;
  skipped: number;
  stop: string;
  queueLeft: number;
  durationMs: number;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const nowIso = (): string => new Date().toISOString();
const norm = (value: unknown): string =>
  String(value ?? '').normalize('NFC').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- an toàn: DNS, IP nội bộ, robots.txt ---------- */

function ipv4Private(ip: string): boolean {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) return true;
  const [a = 0, b = 0] = p;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function ipv6Private(ip: string): boolean {
  const s = ip.toLowerCase().split('%')[0] ?? '';
  if (s === '::' || s === '::1') return true;
  if (s.startsWith('::ffff:')) {
    const v4 = s.slice(7);
    return net.isIP(v4) === 4 ? ipv4Private(v4) : true;
  }
  if (
    s.startsWith('fc') ||
    s.startsWith('fd') ||
    s.startsWith('fe8') ||
    s.startsWith('fe9') ||
    s.startsWith('fea') ||
    s.startsWith('feb') ||
    s.startsWith('fec0') ||
    s.startsWith('ff') ||
    s.startsWith('2001:db8') ||
    s.startsWith('2002') ||
    s.startsWith('64:ff9b')
  ) {
    return true;
  }
  return s === '::7f00:1' || s === '::ffff:0:0';
}

async function assertPublicHost(hostname: string): Promise<void> {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!host) throw new Error('host rỗng');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === 'metadata.google.internal' ||
    host === 'metadata'
  ) {
    throw new Error(`địa chỉ nội bộ: ${host}`);
  }
  const family = net.isIP(host);
  const addrs = family ? [{ address: host, family }] : await dns.lookup(host, { all: true, verbatim: true });
  if (addrs.length === 0) throw new Error(`không phân giải được ${host}`);
  for (const addr of addrs) {
    const inside = addr.family === 4 ? ipv4Private(addr.address) : ipv6Private(addr.address);
    if (inside) throw new Error(`địa chỉ nội bộ: ${host} → ${addr.address}`);
  }
}

function assertHttpUrl(url: URL): void {
  if (!/^https?:$/.test(url.protocol)) throw new Error(`bỏ qua giao thức ${url.protocol}`);
  if (url.username || url.password) throw new Error('URL có thông tin đăng nhập');
  const allowedPort =
    (url.protocol === 'http:' && (url.port === '' || url.port === '80')) ||
    (url.protocol === 'https:' && (url.port === '' || url.port === '443'));
  if (!allowedPort) throw new Error(`cổng không được phép: ${url.port}`);
}

interface RobotsGroup {
  agents: string[];
  rules: Array<{ allow: boolean; path: string }>;
}

function parseRobots(txt: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  for (const raw of String(txt).split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const match = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!match) continue;
    const key = (match[1] ?? '').toLowerCase();
    const value = (match[2] ?? '').trim();
    if (key === 'user-agent') {
      if (!current || current.rules.length > 0) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if ((key === 'allow' || key === 'disallow') && current) {
      current.rules.push({ allow: key === 'allow', path: value });
    }
  }
  return groups;
}

function robotsMatch(rulePath: string, urlPath: string): boolean {
  if (!rulePath) return false;
  const body = rulePath.replace(/\$$/, '');
  const pattern = body
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${pattern}${rulePath.endsWith('$') ? '$' : ''}`).test(urlPath);
}

function robotsAllowsFor(groups: RobotsGroup[], url: string, ua: string): boolean {
  const parsed = new URL(url);
  const path = parsed.pathname + parsed.search;
  const uaLower = ua.toLowerCase();
  const specific = groups.filter((group) => group.agents.some((agent) => agent !== '*' && uaLower.includes(agent)));
  const generic = groups.filter((group) => group.agents.includes('*'));
  const use = specific.length > 0 ? specific : generic;
  let best: { allow: boolean; len: number } | null = null;
  for (const group of use) {
    for (const rule of group.rules) {
      if (!rule.path) continue;
      if (robotsMatch(rule.path, path)) {
        const len = rule.path.replace(/\$$/, '').length;
        if (!best || len > best.len || (len === best.len && rule.allow)) best = { allow: rule.allow, len };
      }
    }
  }
  return best ? best.allow : true;
}

interface RawResult {
  res?: Response;
  finalUrl: string;
  blocked?: string;
  error?: string;
  status?: number | null;
}

const robotsCache = new Map<string, Promise<{ groups: RobotsGroup[] }>>();

function hostBlocked(host: string, blockedHosts: string[]): boolean {
  const clean = host.toLowerCase().replace(/^www\./, '');
  return blockedHosts.some((blocked) => clean === blocked || clean.endsWith(`.${blocked}`));
}

async function rawFetch(
  url: string,
  limits: WebLimits,
  options: { checkRobots?: boolean; accept?: string } = {},
): Promise<RawResult> {
  const { checkRobots = false, accept = 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1' } = options;
  let current = url;
  for (let hop = 0; hop <= limits.maxRedirects; hop += 1) {
    const parsed = new URL(current);
    assertHttpUrl(parsed);
    if (hostBlocked(parsed.hostname, limits.blockedHosts)) {
      return { blocked: `tên miền bị chặn trong sổ nguồn: ${parsed.hostname}`, finalUrl: current, status: null };
    }
    if (checkRobots && !(await robotsAllows(parsed, limits))) {
      return { blocked: `robots.txt không cho phép ${parsed.pathname}`, finalUrl: current, status: null };
    }
    await assertPublicHost(parsed.hostname);
    let res: Response;
    try {
      res = await fetch(parsed, {
        redirect: 'manual',
        headers: { 'User-Agent': limits.ua, Accept: accept, 'Accept-Language': 'vi,en;q=0.8' },
        signal: AbortSignal.timeout(20000),
        cache: 'no-store',
      });
    } catch (error) {
      return {
        error: `lỗi mạng: ${error instanceof Error ? error.message : String(error)}`,
        finalUrl: current,
        status: null,
      };
    }
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get('location');
      if (!location) return { blocked: 'chuyển hướng không có Location', finalUrl: current, status: res.status };
      current = new URL(location, parsed).toString();
      continue;
    }
    return { res, finalUrl: current, status: res.status };
  }
  return { blocked: `quá ${limits.maxRedirects} lần chuyển hướng`, finalUrl: current, status: null };
}

async function robotsAllows(url: URL, limits: WebLimits): Promise<boolean> {
  const origin = url.origin;
  let entry = robotsCache.get(origin);
  if (!entry) {
    entry = (async () => {
      const robotsUrl = new URL('/robots.txt', origin).toString();
      const result = await rawFetch(robotsUrl, limits, { checkRobots: false, accept: 'text/plain,*/*' });
      const denyAll = (): { groups: RobotsGroup[] } => ({
        groups: [{ agents: ['*'], rules: [{ allow: false, path: '/' }] }],
      });
      if (!result.res) return denyAll();
      if (result.res.status === 404 || result.res.status === 410) return { groups: [] };
      if (result.res.status === 401 || result.res.status === 403 || result.res.status === 429 || result.res.status >= 500) {
        return denyAll();
      }
      if (!result.res.ok) return denyAll();
      const text = await readCapped(result.res, 512 * 1024);
      return { groups: parseRobots(text) };
    })();
    robotsCache.set(origin, entry);
  }
  const cache = await entry;
  return robotsAllowsFor(cache.groups, url.toString(), limits.ua);
}

/* ---------- làm sạch HTML, che PII ---------- */

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+?84|0)(?:[\s.\-()]*\d){9,10}\b/g;
const INTL_PHONE_RE = /\+\d{1,3}[\s.\-]?(?:\(?\d{2,4}\)?[\s.\-]?){2,4}\d{3,4}\b/g;

export function maskPII(value: unknown): string {
  return String(value ?? '')
    .replace(EMAIL_RE, '[đã che]')
    .replace(PHONE_RE, '[đã che]')
    .replace(INTL_PHONE_RE, '[đã che]');
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, key: string) => ENTITIES[key.toLowerCase()] ?? match);
}

function stripHtml(html: string): string {
  let text = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|iframe|object)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(nav|aside)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(header|footer)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|td|th|section|article|blockquote|dd|dt|pre|ul|ol)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  text = decodeEntities(text).replace(/\r/g, '');
  text = text
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  return text.replace(/\n{2,}/g, '\n\n').trim();
}

function titleOf(html: string): string {
  const raw =
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ??
    html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ??
    '';
  return norm(maskPII(decodeEntities(raw.replace(/<[^>]+>/g, ' ')))).slice(0, 200);
}

function loginLike(finalUrl: string, html: string): string | null {
  const path = new URL(finalUrl).pathname.toLowerCase();
  if (/\/(login|signin|sign-in|dang-nhap|auth)(\/|$)/.test(path)) return 'chuyển tới trang đăng nhập';
  if (/<input[^>]+type=["']?password/i.test(html)) return 'trang có ô mật khẩu (đòi đăng nhập)';
  if (/(đăng nhập|sign in|log in)[^<]{0,80}(để tiếp tục|to continue)/i.test(html)) {
    return 'trang đòi đăng nhập để đọc tiếp';
  }
  if (/(subscribe|đăng ký|trả phí)[^<]{0,80}(to continue|để đọc tiếp|để xem tiếp)/i.test(html)) {
    return 'trang đòi trả phí để đọc tiếp';
  }
  return null;
}

async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) {
    return Buffer.from(await res.arrayBuffer()).subarray(0, max).toString('utf8');
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      size += value.length;
      if (size > max) {
        chunks.push(value.subarray(0, Math.max(0, value.length - (size - max))));
        await reader.cancel().catch(() => {});
        break;
      }
      chunks.push(value);
    }
  } catch {
    /* giữ phần đã đọc */
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))).toString('utf8');
}

function pageText(html: string, textCap: number): string {
  const main = html.match(/<main\b[\s\S]*?<\/main>/i) ?? html.match(/<article\b[\s\S]*?<\/article>/i);
  const body = html.match(/<body\b[\s\S]*?<\/body>/i);
  const raw = main && stripHtml(main[0]).length > 500 ? main[0] : body ? body[0] : html;
  return stripHtml(raw).slice(0, textCap);
}

/* ---------- tìm kiếm: DuckDuckGo HTML (robots cho phép /) ---------- */

export async function searchDuck(query: string, limits: WebLimits): Promise<SearchResult> {
  const blocks = 'DuckDuckGo trả thử thách chặn tự động';
  const results: string[] = [];
  const attempts = [
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
    `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`,
  ];
  let reason = '';
  for (const url of attempts) {
    const got = await rawFetch(url, limits, { checkRobots: true });
    if (got.blocked) {
      reason = got.blocked;
      continue;
    }
    if (got.error) {
      reason = got.error;
      continue;
    }
    const res = got.res;
    if (!res) continue;
    if (res.status === 202) {
      reason = blocks;
      continue;
    }
    if (!res.ok) {
      reason = `HTTP ${res.status}`;
      continue;
    }
    const html = await readCapped(res, limits.maxBytesPerPage);
    for (const match of html.matchAll(/uddg=([^&"']+)/g)) {
      try {
        const decoded = decodeURIComponent(match[1] ?? '');
        if (/^https?:\/\//.test(decoded) && !/duckduckgo\.com/.test(decoded)) results.push(decoded);
      } catch {
        /* bỏ link hỏng */
      }
    }
    if (results.length === 0) {
      // lite trả link trực tiếp trong thẻ <a class="result-link">
      for (const match of html.matchAll(/<a[^>]+href="(https?:[^"]+)"[^>]*class="result-link"/g)) {
        const link = match[1] ?? '';
        if (/^https?:\/\//.test(link) && !/duckduckgo\.com/.test(link)) results.push(link);
      }
    }
    const unique = [...new Set(results)].slice(0, limits.searchResults);
    if (unique.length > 0) {
      return { engine: 'duckduckgo-html', query, status: 'ok', results: unique };
    }
    reason = blocks;
  }
  const blocked = /thử thách|chặn tự động|robots/i.test(reason);
  return {
    engine: 'duckduckgo-html',
    query,
    status: blocked ? 'blocked' : 'error',
    blocked_reason: reason || 'không có kết quả',
    results: [],
  };
}

/* ---------- đọc một trang ---------- */

async function fetchPage(
  url: string,
  limits: WebLimits,
  options: { kind?: string; depth?: number } = {},
): Promise<{ page: WebPage; html: string }> {
  const { kind = 'other', depth = 0 } = options;
  const got = await rawFetch(url, limits, { checkRobots: true });
  const base: WebPage = {
    url,
    final_url: got.finalUrl || url,
    fetched_at: nowIso(),
    title: '',
    text: '',
    kind,
    depth,
  };
  if (got.blocked) return { page: { ...base, blocked_reason: got.blocked }, html: '' };
  if (got.error) return { page: { ...base, blocked_reason: got.error }, html: '' };
  const res = got.res;
  if (!res) return { page: { ...base, blocked_reason: 'không có phản hồi' }, html: '' };
  if (res.status === 401 || res.status === 403) {
    return { page: { ...base, blocked_reason: `HTTP ${res.status} (bị chặn)` }, html: '' };
  }
  if (res.status === 404 || res.status === 410) {
    return { page: { ...base, skipped_reason: `HTTP ${res.status} (không có trang)` }, html: '' };
  }
  if (!res.ok) return { page: { ...base, blocked_reason: `HTTP ${res.status}` }, html: '' };
  const type = (res.headers.get('content-type') ?? '').toLowerCase();
  if (type && !/^(text\/html|application\/xhtml\+xml|text\/plain)/.test(type) && !/^text\//.test(type)) {
    await res.body?.cancel?.().catch?.(() => {});
    return { page: { ...base, skipped_reason: `không phải HTML (${type.split(';')[0] ?? type})` }, html: '' };
  }
  const raw = await readCapped(res, limits.maxBytesPerPage);
  if (!raw || !/<html|<body|<main|<article|<!doctype/i.test(raw.slice(0, 2000))) {
    return { page: { ...base, skipped_reason: 'không có HTML đọc được' }, html: '' };
  }
  const blocked = loginLike(got.finalUrl, raw);
  const title = titleOf(raw);
  if (blocked) return { page: { ...base, title, blocked_reason: blocked }, html: raw };
  const text = maskPII(pageText(raw, limits.textCap));
  if (!text) {
    return { page: { ...base, title, skipped_reason: 'không có nội dung đọc được (trang dựng bằng JavaScript)' }, html: raw };
  }
  return { page: { ...base, title, text }, html: raw };
}

function pageLinks(html: string, baseUrl: string): Array<{ url: string; label: string }> {
  const out: Array<{ url: string; label: string }> = [];
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let url: URL;
    try {
      url = new URL(decodeEntities(match[1] ?? ''), baseUrl);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(url.protocol)) continue;
    url.hash = '';
    const label = norm(stripHtml(match[2] ?? '')).slice(0, 100);
    out.push({ url: url.toString(), label });
  }
  return out;
}

const LINK_RANK: Array<[RegExp, number]> = [
  [/about|gioi-thieu|ve-chung-toi|who-we-are|company|product|san-pham|platform|solution|giai-phap/i, 1],
  [/customer|khach-hang|case-study|use-case|success/i, 3],
  [/news|tin-tuc|blog|press|announcement|su-kien|event|release/i, 4],
  [/career|tuyen-dung|jobs|recruit|pricing/i, 5],
  [/contact|lien-he|get-in-touch/i, 6],
];

function linkRank(url: string, label: string): number {
  const haystack = `${url} ${label}`.toLowerCase();
  for (const [re, rank] of LINK_RANK) if (re.test(haystack)) return rank;
  return 9;
}

function worthFollowing(url: string): boolean {
  const lower = url.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|rar|mp4|mp3|css|js|woff2?|ttf|xml|json)(\?|$)/.test(lower)) return false;
  if (/\/(wp-admin|wp-login|cart|checkout|account|login|signin|search|tag|author|feed|privacy|terms|policy|cdn-cgi)(\/|$|\?)/.test(lower)) {
    return false;
  }
  if (/[?&](replytocom|share|utm_)/.test(lower)) return false;
  return true;
}

const MULTI_TENANT = new Set(['github.com', 'x.com', 'twitter.com', 'medium.com', 'linkedin.com', 'facebook.com', 'youtube.com']);

function rootHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

/** Tiền tố đường dẫn giữ lượt đọc trong đúng repo/trang của công ty trên host nhiều người dùng. */
function pathPrefix(url: string): string {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean).slice(0, 2);
    return parts.length > 0 ? `/${parts.join('/')}` : '/';
  } catch {
    return '/';
  }
}

export interface CrawlOptions {
  /** Trang gốc đã biết (miền công ty, repo, trang nguồn đã đọc). */
  seeds: Array<{ url: string; kind?: string }>;
  limits?: WebLimits;
  log?: (message: string) => void;
}

/**
 * Đọc trang gốc và các trang cùng host (giới thiệu, sản phẩm, tin) tới trần của bản khai.
 * Không đi sang host khác, trừ khi host đó cũng nằm trong seeds.
 */
export async function crawlCompany({ seeds, limits = loadWebLimits(), log = () => {} }: CrawlOptions): Promise<CrawlResult> {
  const started = Date.now();
  const pages: WebPage[] = [];
  const searches: SearchResult[] = [];
  const seen = new Set<string>();
  const queue: Array<{ url: string; kind: string; depth: number }> = [];
  const officialHosts = new Set(seeds.map((seed) => rootHost(seed.url)).filter(Boolean));
  const prefixes = new Map<string, string>();
  for (const seed of seeds) {
    const host = rootHost(seed.url);
    if (host && MULTI_TENANT.has(host) && !prefixes.has(host)) prefixes.set(host, pathPrefix(seed.url));
  }
  const allowed = (host: string, url: string): boolean => {
    if (!officialHosts.has(host)) return false;
    const prefix = prefixes.get(host);
    if (!prefix) return true;
    try {
      return new URL(url).pathname.startsWith(prefix);
    } catch {
      return false;
    }
  };
  const add = (url: string, kind = 'other', depth = 0): void => {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return;
    }
    parsed.hash = '';
    const key = parsed.toString().replace(/\/$/, '');
    if (seen.has(key)) return;
    const host = rootHost(parsed.toString());
    if (!host || hostBlocked(host, limits.blockedHosts)) return;
    if (!allowed(host, parsed.toString())) return;
    if (!worthFollowing(parsed.toString()) && kind !== 'job') return;
    seen.add(key);
    queue.push({ url: parsed.toString(), kind, depth });
  };
  for (const seed of seeds) add(seed.url, seed.kind ?? 'home', 0);

  let lastFetch = 0;
  let blocked = 0;
  let skipped = 0;
  while (queue.length > 0 && pages.filter((page) => page.text).length < limits.maxPages && Date.now() - started < limits.maxWallMs) {
    queue.sort((a, b) => a.depth - b.depth || linkRank(a.url, '') - linkRank(b.url, '') || a.kind.localeCompare(b.kind));
    const job = queue.shift();
    if (!job) break;
    const wait = limits.politeDelayMs - (Date.now() - lastFetch);
    if (wait > 0) await sleep(wait);
    lastFetch = Date.now();
    log(`  đọc ${job.kind}: ${job.url}`);
    const { page, html } = await fetchPage(job.url, limits, { kind: job.kind, depth: job.depth });
    pages.push(page);
    if (page.blocked_reason) {
      blocked += 1;
      log(`    bị chặn: ${page.blocked_reason}`);
      continue;
    }
    if (page.skipped_reason) {
      skipped += 1;
      log(`    bỏ qua: ${page.skipped_reason}`);
      continue;
    }
    if (!page.text) {
      skipped += 1;
      continue;
    }
    // Trang nguồn của tin trên trang tổng hợp (blog AWS, blog.google…): đọc đúng trang đó, không lan sang cả site.
    if (job.kind === 'job' || job.kind === 'source' || job.depth >= limits.maxDepth) continue;
    const candidates = pageLinks(html, page.final_url || job.url)
      .filter((link) => allowed(rootHost(link.url), link.url) && worthFollowing(link.url))
      .map((link) => ({ ...link, rank: linkRank(link.url, link.label) }))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 40);
    for (const link of candidates) add(link.url, link.rank <= 6 ? 'section' : 'other', job.depth + 1);
  }
  const readNow = pages.filter((page) => page.text).length;
  const stop =
    readNow >= limits.maxPages ? 'maxPages' : Date.now() - started >= limits.maxWallMs ? 'maxWall' : 'queueEmpty';
  return {
    pages,
    searches,
    blocked,
    skipped,
    stop,
    queueLeft: queue.length,
    durationMs: Date.now() - started,
  };
}

/** Đoạn nguyên văn phải nằm gọn trong MỘT khối (dòng/đoạn) của văn bản. */
export function quoteInText(quote: string, text: string): boolean {
  const q = norm(quote);
  if (!q) return false;
  return String(text ?? '')
    .split(/\n+/)
    .map(norm)
    .filter(Boolean)
    .some((block) => block.includes(q));
}

export { norm };
