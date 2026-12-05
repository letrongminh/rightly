import type { Db } from '../db/connect.ts';
import { deleteReader } from '../readers/retention.ts';
import {
  SESSION_COOKIE,
  createSession,
  demoLoginEnabled,
  ensureDemoReader,
  feedbackOf,
  isHttps,
  readerOfSession,
  revokeSession,
  sameOrigin,
  setFeedback,
} from './session.ts';
import type { FeedbackValue } from './session.ts';

/** Lấy giá trị một cookie từ header `cookie` của yêu cầu. */
export function cookieOf(request: Request, name: string): string | null {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return null;
}

function sessionCookie(request: Request, token: string, maxAgeSeconds: number): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps(request)) parts.push('Secure');
  return parts.join('; ');
}

function redirect(location: string, cookie?: string): Response {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  if (cookie) headers.append('set-cookie', cookie);
  return new Response(null, { status: 303, headers });
}

/** POST /api/dang-nhap/demo — chỉ khi bản demo có mật khẩu. */
export function handleDemoLogin(db: Db, request: Request, now = new Date()): Response {
  if (!demoLoginEnabled()) return new Response('Đăng nhập demo đang tắt.', { status: 404 });
  if (!sameOrigin(request)) return new Response('Sai nguồn yêu cầu.', { status: 403 });
  const readerId = ensureDemoReader(db, now);
  const { token, expiresAt } = createSession(db, readerId, now);
  const maxAge = Math.floor((expiresAt.getTime() - now.getTime()) / 1000);
  return redirect('/', sessionCookie(request, token, maxAge));
}

/** POST /api/dang-xuat — thu hồi phiên, xoá cookie. */
export function handleLogout(db: Db, request: Request, now = new Date()): Response {
  if (!sameOrigin(request)) return new Response('Sai nguồn yêu cầu.', { status: 403 });
  revokeSession(db, cookieOf(request, SESSION_COOKIE), now);
  return redirect('/', sessionCookie(request, '', 0));
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/** GET /api/phan-hoi — trạng thái đăng nhập và phản hồi đã chọn của người đọc. */
export function handleFeedbackState(db: Db, request: Request, now = new Date()): Response {
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ signedIn: false });
  return json({ signedIn: true, name: reader.displayName, feedback: feedbackOf(db, reader.id) });
}

/** POST /api/phan-hoi `{card_id, value: "worth"|"not_fit"|null}`. */
export async function handleFeedbackPost(db: Db, request: Request, now = new Date()): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ error: 'login' }, 401);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'json' }, 400);
  }
  const record = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const cardId = Number(record.card_id);
  const value = record.value;
  if (!Number.isInteger(cardId) || cardId <= 0) return json({ error: 'card_id' }, 400);
  if (value !== null && value !== 'worth' && value !== 'not_fit') return json({ error: 'value' }, 400);
  if (!setFeedback(db, reader.id, cardId, value as FeedbackValue | null, now)) return json({ error: 'card' }, 404);
  return json({ ok: true, card_id: cardId, value });
}

/** POST /api/xoa-tai-khoan — người đọc tự xoá tài khoản và mọi dữ liệu gắn với mình (DSAR, xoá cứng ngay). */
export function handleAccountDelete(db: Db, request: Request, now = new Date()): Response {
  if (!sameOrigin(request)) return new Response('Sai nguồn yêu cầu.', { status: 403 });
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return redirect('/dang-nhap');
  deleteReader(db, reader.id, { now, actor: 'reader' });
  return redirect('/?da-xoa=1', sessionCookie(request, '', 0));
}
