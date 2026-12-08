import { createHash, randomBytes } from 'node:crypto';
import type { Db } from '../db/connect.ts';
import { REF_PATTERN, visitorKeyOf } from './beacon.ts';
import { docShell } from './card-page.ts';
import { escapeHtml } from './format.ts';
import { isHttps, sameOrigin } from './session.ts';

/**
 * Form "Nhận tin mỗi ngày" (planning/mo-radar-va-do-cong.md việc 4, 012_gate_metrics).
 *
 * - `POST /api/subscribe`: form HTML thường hoặc fetch (JSON).
 * - Huỷ = XOÁ CỨNG dòng `subscription`; DB chỉ giữ sha256 của mã huỷ.
 * - Chống spam: ô honeypot ẩn, kiểm Origin cùng host, 5 lần gửi mỗi IP mỗi giờ.
 */

export const SUB_COOKIE = 'rightly_sub';
export const SUB_COOKIE_DAYS = 400;
export const CONSENT_VERSION = 'subscribe-v1';
export const SUB_RATE_LIMIT = 5;

const RATE_WINDOW_MS = 60 * 60 * 1000;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,120}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TELEGRAM_PATTERN = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;

export type SubscribeChannel = 'email' | 'telegram';

export type NormalizedAddress =
  | { ok: true; channel: SubscribeChannel; address: string; addressNorm: string }
  | { ok: false; error: string };

/** Chuẩn hoá địa chỉ: email lowercase/trim ≤ 254; Telegram bỏ @, so trùng lowercase. */
export function normalizeAddress(channel: string, raw: string): NormalizedAddress {
  const value = String(raw ?? '').trim();
  if (channel === 'email') {
    const address = value.toLowerCase();
    if (address.length === 0) return { ok: false, error: 'Chưa nhập địa chỉ email.' };
    if (address.length > 254) return { ok: false, error: 'Địa chỉ email quá dài (tối đa 254 ký tự).' };
    if (!EMAIL_PATTERN.test(address) || /[\u0000-\u001f\u007f]/.test(address)) {
      return { ok: false, error: 'Địa chỉ email chưa đúng dạng.' };
    }
    return { ok: true, channel: 'email', address, addressNorm: address };
  }
  if (channel === 'telegram') {
    const handle = value.startsWith('@') ? value.slice(1) : value;
    if (!TELEGRAM_PATTERN.test(handle)) {
      return { ok: false, error: 'Tên Telegram chưa đúng dạng (5–32 ký tự, bắt đầu bằng chữ).' };
    }
    return { ok: true, channel: 'telegram', address: handle, addressNorm: handle.toLowerCase() };
  }
  return { ok: false, error: 'Kênh nhận tin không hợp lệ.' };
}

/** Che bớt địa chỉ để hiện trong xác nhận, không lộ địa chỉ đầy đủ. */
export function maskAddress(channel: SubscribeChannel, address: string): string {
  if (channel === 'email') {
    const at = address.lastIndexOf('@');
    if (at <= 0) return '***';
    const local = address.slice(0, at);
    const domain = address.slice(at + 1);
    return `${local.slice(0, 1)}***@${domain}`;
  }
  return `@${address.slice(0, 1)}***`;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function newToken(): string {
  return randomBytes(32).toString('base64url');
}

function cookieValue(request: Request, name: string): string | null {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return part.slice(index + 1).trim();
    }
  }
  return null;
}

function cancelToken(request: Request): string | null {
  const token = cookieValue(request, SUB_COOKIE);
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

function subCookie(request: Request, token: string, maxAgeSeconds: number): string {
  const parts = [
    `${SUB_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps(request)) parts.push('Secure');
  return parts.join('; ');
}

export function subscriptionExists(db: Db, token: string | null): boolean {
  if (!token || !TOKEN_PATTERN.test(token)) return false;
  return db.prepare('SELECT 1 FROM subscription WHERE cancel_token_hash = ?').get(hashToken(token)) !== undefined;
}

/** Huỷ = xoá cứng dòng. Trả true khi có dòng bị xoá. */
export function cancelSubscription(db: Db, token: string | null): boolean {
  if (!token || !TOKEN_PATTERN.test(token)) return false;
  return db.prepare('DELETE FROM subscription WHERE cancel_token_hash = ?').run(hashToken(token)).changes > 0;
}

interface SubscriptionRow {
  id: number;
  cancel_token_hash: string;
}

export interface CreateSubscriptionInput {
  channel: SubscribeChannel;
  address: string;
  addressNorm: string;
  visitorKey: string | null;
  refCode: string | null;
  existingToken: string | null;
  now: Date;
}

/**
 * Tạo đăng ký mới, hoặc giữ/đổi mã huỷ khi địa chỉ đã có (không tạo dòng mới).
 * Trả mã huỷ thô (chỉ trả một lần; DB giữ băm) và cờ `created`.
 */
export function createSubscription(
  db: Db,
  input: CreateSubscriptionInput,
): { token: string; created: boolean } {
  const find = db.prepare(
    'SELECT id, cancel_token_hash FROM subscription WHERE channel = ? AND address_norm = ?',
  );
  const existing = find.get(input.channel, input.addressNorm) as SubscriptionRow | undefined;
  if (existing) {
    // Trình duyệt đã có cookie đúng dòng này thì dùng lại mã; ngược lại đổi mã
    // (vẫn không tạo dòng mới, và thông báo thành công không đổi).
    if (input.existingToken && hashToken(input.existingToken) === existing.cancel_token_hash) {
      return { token: input.existingToken, created: false };
    }
    const token = newToken();
    db.prepare('UPDATE subscription SET cancel_token_hash = ? WHERE id = ?').run(
      hashToken(token),
      existing.id,
    );
    return { token, created: false };
  }

  const token = newToken();
  db.prepare(
    `INSERT INTO subscription
       (channel, address, address_norm, consent_version, cancel_token_hash, visitor_key, ref_code, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.channel,
    input.address,
    input.addressNorm,
    CONSENT_VERSION,
    hashToken(token),
    input.visitorKey,
    input.refCode,
    input.now.toISOString(),
  );
  return { token, created: true };
}

/* ---------- giới hạn tần suất trong tiến trình ---------- */

const submissions = new Map<string, number[]>();

/** Chỉ test/vận hành: xoá bộ đếm giới hạn tần suất. */
export function resetSubscribeRateLimit(): void {
  submissions.clear();
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return 'local';
}

function allowSubmission(key: string, now: Date): boolean {
  const cutoff = now.getTime() - RATE_WINDOW_MS;
  const recent = (submissions.get(key) ?? []).filter((at) => at > cutoff);
  if (recent.length >= SUB_RATE_LIMIT) {
    submissions.set(key, recent);
    return false;
  }
  recent.push(now.getTime());
  submissions.set(key, recent);
  return true;
}

/* ---------- phản hồi ---------- */

function wantsJson(request: Request): boolean {
  if (request.headers.get('x-rightly-fetch') === '1') return true;
  return (request.headers.get('accept') ?? '').includes('application/json');
}

function json(body: unknown, status = 200, cookie?: string): Response {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  if (cookie) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

function htmlPage(title: string, content: string, status = 200, cookie?: string): Response {
  const html = docShell({ title: `${title} · RIGHTLY Radar`, content, noindex: true });
  const headers = new Headers({
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-robots-tag': 'noindex',
  });
  if (cookie) headers.append('set-cookie', cookie);
  return new Response(html, { status, headers });
}

function successMessage(channel: SubscribeChannel, address: string): string {
  return `Đã ghi nhận ${maskAddress(channel, address)}. Bắt đầu gửi từ tháng 1/2027.`;
}

function confirmationContent(message: string, cancelUrl: string | null): string {
  const cancel = cancelUrl
    ? `<p class="sub-msg-note">Lưu link này để huỷ bất cứ lúc nào: <a href="${escapeHtml(cancelUrl)}">${escapeHtml(cancelUrl)}</a></p>`
    : '';
  return `<main class="wrap" data-page="subscribe">
  <div class="page-head"><h1>Nhận tin mỗi ngày</h1></div>
  <div class="sub-confirm">
    <p class="sub-msg">${escapeHtml(message)}</p>
    ${cancel}
    <p class="sub-note"><a href="/">Về Radar</a></p>
  </div>
</main>`;
}

function errorContent(message: string): string {
  return `<main class="wrap" data-page="subscribe">
  <div class="page-head"><h1>Nhận tin mỗi ngày</h1></div>
  <div class="sub-confirm">
    <p class="sub-msg sub-msg-error">${escapeHtml(message)}</p>
    <p class="sub-note"><a href="/">Về Radar</a></p>
  </div>
</main>`;
}

function readField(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

function consentGiven(form: FormData): boolean {
  const value = readField(form, 'consent').toLowerCase();
  return value === '1' || value === 'on' || value === 'yes' || value === 'true';
}

function refOf(form: FormData, request: Request): string | null {
  const fromForm = readField(form, 'ref');
  if (REF_PATTERN.test(fromForm)) return fromForm;
  const fromUrl = new URL(request.url).searchParams.get('ref') ?? '';
  return REF_PATTERN.test(fromUrl) ? fromUrl : null;
}

/** POST /api/subscribe — nhận form thường hoặc fetch JSON. */
export async function handleSubscribe(db: Db, request: Request, now = new Date()): Promise<Response> {
  if (!sameOrigin(request)) {
    return wantsJson(request)
      ? json({ ok: false, error: 'origin' }, 403)
      : htmlPage('Sai nguồn yêu cầu', errorContent('Sai nguồn yêu cầu.'), 403);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return wantsJson(request)
      ? json({ ok: false, error: 'form' }, 400)
      : htmlPage('Thiếu thông tin', errorContent('Không đọc được thông tin gửi lên.'), 400);
  }

  // Honeypot: bot điền ô ẩn. Trả thành công giả, không ghi gì.
  if (readField(form, 'website').trim().length > 0) {
    return wantsJson(request) ? json({ ok: true }) : htmlPage('Đã ghi nhận', confirmationContent('Đã ghi nhận.', null));
  }

  const channelRaw = readField(form, 'channel');
  const normalized = normalizeAddress(channelRaw, readField(form, 'address'));
  if (!normalized.ok) {
    return wantsJson(request)
      ? json({ ok: false, error: normalized.error }, 400)
      : htmlPage('Chưa gửi được', errorContent(normalized.error), 400);
  }
  if (!consentGiven(form)) {
    const message = 'Cần tick đồng ý để RIGHTLY lưu địa chỉ và gửi tin.';
    return wantsJson(request)
      ? json({ ok: false, error: message }, 400)
      : htmlPage('Chưa gửi được', errorContent(message), 400);
  }

  const key = clientKey(request);
  if (!allowSubmission(key, now)) {
    const message = 'Bạn đã gửi quá 5 lần trong một giờ. Thử lại sau.';
    return wantsJson(request)
      ? json({ ok: false, error: message }, 429)
      : htmlPage('Gửi quá nhiều lần', errorContent(message), 429);
  }

  const result = createSubscription(db, {
    channel: normalized.channel,
    address: normalized.address,
    addressNorm: normalized.addressNorm,
    visitorKey: visitorKeyOf(db, request, now),
    refCode: refOf(form, request),
    existingToken: cancelToken(request),
    now,
  });

  const message = successMessage(normalized.channel, normalized.address);
  const cancelUrl = `/unsubscribe?token=${result.token}`;
  const cookie = subCookie(request, result.token, SUB_COOKIE_DAYS * 24 * 60 * 60);

  if (wantsJson(request)) {
    // Không trả cờ "đã có từ trước": thông báo của địa chỉ mới và địa chỉ trùng
    // phải giống nhau để không lộ địa chỉ nào đã nằm trong danh sách.
    return json({ ok: true, message, cancelUrl }, 200, cookie);
  }
  return htmlPage('Đã ghi nhận', confirmationContent(message, cancelUrl), 200, cookie);
}

/** GET /api/subscribe — trình duyệt này đã đăng ký chưa (theo cookie). */
export function handleSubscribeState(db: Db, request: Request): Response {
  const token = cancelToken(request);
  return json({ subscribed: token ? subscriptionExists(db, token) : false });
}

function cancelPage(db: Db, request: Request): Response {
  const url = new URL(request.url);
  const fromUrl = url.searchParams.get('token');
  const token = fromUrl && TOKEN_PATTERN.test(fromUrl) ? fromUrl : cancelToken(request);
  if (!token || !subscriptionExists(db, token)) {
    return htmlPage(
      'Không tìm thấy đăng ký',
      errorContent('Không tìm thấy đăng ký này. Có thể đã huỷ trước đó.'),
      404,
    );
  }
  const content = `<main class="wrap" data-page="cancel">
  <div class="page-head"><h1>Huỷ nhận tin</h1></div>
  <div class="sub-confirm">
    <p class="sub-msg">RIGHTLY sẽ xoá địa chỉ này khỏi danh sách nhận tin. Không thể hoàn tác.</p>
    <form method="post" action="/unsubscribe">
      <input type="hidden" name="token" value="${escapeHtml(token)}">
      <button class="sub-submit" type="submit">Huỷ và xoá địa chỉ</button>
    </form>
    <p class="sub-note"><a href="/">Giữ đăng ký, về Radar</a></p>
  </div>
</main>`;
  return htmlPage('Huỷ nhận tin', content);
}

/** GET /unsubscribe — chỉ hiện nút xác nhận, KHÔNG huỷ bằng GET. */
export function handleCancelGet(db: Db, request: Request): Response {
  return cancelPage(db, request);
}

/** POST /unsubscribe — xoá cứng dòng theo băm mã huỷ. */
export async function handleCancelPost(db: Db, request: Request): Promise<Response> {
  if (!sameOrigin(request)) {
    return htmlPage('Sai nguồn yêu cầu', errorContent('Sai nguồn yêu cầu.'), 403);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    form = new FormData();
  }
  const fromForm = readField(form, 'token');
  const fromUrl = new URL(request.url).searchParams.get('token');
  const token =
    fromForm && TOKEN_PATTERN.test(fromForm)
      ? fromForm
      : fromUrl && TOKEN_PATTERN.test(fromUrl)
        ? fromUrl
        : cancelToken(request);

  if (!cancelSubscription(db, token)) {
    return htmlPage(
      'Không tìm thấy đăng ký',
      errorContent('Không tìm thấy đăng ký này. Có thể đã huỷ trước đó.'),
      404,
    );
  }
  return htmlPage(
    'Đã huỷ',
    `<main class="wrap" data-page="cancel">
  <div class="page-head"><h1>Đã huỷ</h1></div>
  <div class="sub-confirm">
    <p class="sub-msg">Đã huỷ và xoá địa chỉ.</p>
    <p class="sub-note"><a href="/">Về Radar</a></p>
  </div>
</main>`,
    200,
    subCookie(request, '', 0),
  );
}
