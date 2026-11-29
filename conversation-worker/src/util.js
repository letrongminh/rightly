// Tiện ích chung: không phụ thuộc thư viện ngoài.
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const clip = (s, n = 1500) => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().slice(0, n);
export const nowISO = () => new Date().toISOString();
export const ageDays = d => (d ? (Date.now() - Date.parse(d)) / 864e5 : Infinity);
// Cùng thuật toán băm với Demand Ledger v3 (HTML) để mã xoá người và kết quả tương thích.
export const hash = s => { let h = 5381; for (const ch of String(s)) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return "h" + (h >>> 0).toString(36); };
export const pkey = n => `${n.platform}:${n.author}`;

export class HttpError extends Error {
  constructor(status, body, url) { super(`HTTP ${status} ${url.split("?")[0]}: ${String(body).slice(0, 200)}`); this.status = status; this.body = body; this.blocked = status === 401 || status === 403 || status === 429; }
}
// fetch JSON có thử lại cho 429/5xx; tôn trọng Retry-After và x-ratelimit-reset.
export async function http(url, { method = "GET", headers = {}, body, retries = 3, log = () => {} } = {}) {
  for (let a = 0; ; a++) {
    const res = await fetch(url, { method, headers, body });
    const text = await res.text();
    if (res.ok) {
      const rem = Number(res.headers.get("x-ratelimit-remaining")), reset = Number(res.headers.get("x-ratelimit-reset"));
      if (Number.isFinite(rem) && rem < 2 && Number.isFinite(reset) && reset > 0) { const wait = Math.min(reset > 1e9 ? reset * 1000 - Date.now() : reset * 1000, 120000); log(`  hạn mức sắp hết, chờ ${Math.round(wait / 1000)}s`); await sleep(Math.max(0, wait)); }
      try { return JSON.parse(text); } catch { return text; }
    }
    if ((res.status === 429 || res.status >= 500) && a < retries) {
      const ra = Number(res.headers.get("retry-after")); const wait = Number.isFinite(ra) && ra > 0 ? ra * 1000 : 2000 * 2 ** a;
      log(`  HTTP ${res.status}, thử lại sau ${Math.round(wait / 1000)}s`); await sleep(Math.min(wait, 120000)); continue;
    }
    throw new HttpError(res.status, text, url);
  }
}
// Chạy song song có giới hạn.
export async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: Math.max(1, n) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}
export const csvCell = v => /[",\n]/.test(String(v ?? "")) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? "");
