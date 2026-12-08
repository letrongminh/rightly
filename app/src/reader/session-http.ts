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
import { loadSnapshot } from './data.ts';
import {
  MAX_SAVED,
  mergeSaved,
  savedCardIds,
  setSaved,
  setWatch,
  setWatchTopic,
  watchFreshCount,
  watchedEntityIds,
  watchedTopicIds,
} from './library.ts';
import { buildSearchPayload } from './search-palette.ts';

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

/**
 * Đường quay về sau đăng nhập: chỉ đường dẫn nội bộ của app đọc (chống open redirect):
 * bắt đầu bằng một "/", không "//" hay "/\\", không giao thức, thuộc các trang đọc được.
 */
export function safeNext(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const value = raw.trim();
  if (value.length === 0 || value.length > 300) return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\') || /[\u0000-\u001f\\]/.test(value)) {
    return '/';
  }
  let url: URL;
  try {
    url = new URL(value, 'http://rightly.local');
  } catch {
    return '/';
  }
  if (url.host !== 'rightly.local') return '/';
  const allowed = /^\/(|news\/\d+|issues|issues\/\d+|saved|following|profile|search|sources|companies|topics|companies\/[A-Za-z0-9%._:-]{1,120}|topics\/[A-Za-z0-9%._:-]{1,120})$/;
  if (!allowed.test(url.pathname)) return '/';
  url.searchParams.delete('r');
  return url.pathname + url.search;
}

/** POST /api/login/demo — chỉ khi bản demo có mật khẩu. Form có thể gửi `next`. */
export async function handleDemoLogin(db: Db, request: Request, now = new Date()): Promise<Response> {
  if (!demoLoginEnabled()) return new Response('Đăng nhập demo đang tắt.', { status: 404 });
  if (!sameOrigin(request)) return new Response('Sai nguồn yêu cầu.', { status: 403 });
  let next = '/';
  try {
    const form = await request.formData();
    next = safeNext(form.get('next'));
  } catch {
    next = '/';
  }
  const readerId = ensureDemoReader(db, now);
  const { token, expiresAt } = createSession(db, readerId, now);
  const maxAge = Math.floor((expiresAt.getTime() - now.getTime()) / 1000);
  return redirect(next, sessionCookie(request, token, maxAge));
}

/** POST /api/logout — thu hồi phiên, xoá cookie. */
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

/** GET /api/feedback — trạng thái đăng nhập và phản hồi đã chọn của người đọc. */
export function handleFeedbackState(db: Db, request: Request, now = new Date()): Response {
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ signedIn: false });
  return json({
    signedIn: true,
    name: reader.displayName,
    feedback: feedbackOf(db, reader.id),
    saved: savedCardIds(db, reader.id).map(String),
    watching: watchedEntityIds(db, reader.id),
    watchingTopics: watchedTopicIds(db, reader.id),
    watchFresh: watchFreshCount(db, reader.id, loadSnapshot(db)),
  });
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * POST /api/save — `{card_id, on}` bật/tắt Lưu; `{merge: [mã…]}` gộp danh sách trong trình duyệt
 * lúc mới đăng nhập. Trả danh sách lưu sau khi ghi.
 */
export async function handleSavedPost(db: Db, request: Request, now = new Date()): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ error: 'login' }, 401);
  const body = await readJson(request);
  if (!body) return json({ error: 'json' }, 400);
  if (Array.isArray(body.merge)) {
    const ids = body.merge.slice(0, MAX_SAVED).map(Number).filter((id) => Number.isInteger(id) && id > 0);
    const added = mergeSaved(db, reader.id, ids, now);
    return json({ ok: true, added, saved: savedCardIds(db, reader.id).map(String) });
  }
  const cardId = Number(body.card_id);
  if (!Number.isInteger(cardId) || cardId <= 0) return json({ error: 'card_id' }, 400);
  if (typeof body.on !== 'boolean') return json({ error: 'on' }, 400);
  if (!setSaved(db, reader.id, cardId, body.on, now)) return json({ error: 'card' }, 404);
  return json({ ok: true, saved: savedCardIds(db, reader.id).map(String) });
}

/**
 * POST /api/follow — `{entity_id, on}` theo dõi / bỏ theo dõi một công ty,
 * hay `{kind: "topic", query: "<mã chủ đề>", on}` theo dõi / bỏ theo dõi một chủ đề.
 */
export async function handleWatchPost(db: Db, request: Request, now = new Date()): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ error: 'login' }, 401);
  const body = await readJson(request);
  if (!body) return json({ error: 'json' }, 400);
  if (typeof body.on !== 'boolean') return json({ error: 'on' }, 400);
  if (body.kind === 'topic') {
    const topic = typeof body.query === 'string' ? body.query : '';
    if (topic.length === 0) return json({ error: 'input' }, 400);
    if (!setWatchTopic(db, reader.id, topic, body.on, now)) return json({ error: 'topic' }, 404);
    return json({ ok: true, watchingTopics: watchedTopicIds(db, reader.id) });
  }
  const entityId = typeof body.entity_id === 'string' ? body.entity_id : '';
  if (entityId.length === 0) return json({ error: 'input' }, 400);
  if (!setWatch(db, reader.id, entityId, body.on, now)) return json({ error: 'entity' }, 404);
  return json({ ok: true, watching: watchedEntityIds(db, reader.id) });
}

/**
 * GET /api/search?q=&tab=all|news|companies|topics — bảng lệnh ⌘K: nhóm tin/công ty/chủ đề,
 * "Đang nóng" khi chưa gõ, tra link nguồn khi dán URL. Không cần đăng nhập.
 * `results` giữ đúng hành vi cũ cho trang `/search` và client cũ.
 */
export function handleSearch(db: Db, request: Request, now = new Date()): Response {
  const params = new URL(request.url).searchParams;
  const payload = buildSearchPayload(db, loadSnapshot(db), {
    q: params.get('q') ?? '',
    tab: params.get('tab') ?? 'all',
    now,
  });
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'private, no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

/** POST /api/feedback `{card_id, value: "worth"|"not_fit"|null}`. */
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

/** POST /api/delete-account — người đọc tự xoá tài khoản và mọi dữ liệu gắn với mình (DSAR, xoá cứng ngay). */
export function handleAccountDelete(db: Db, request: Request, now = new Date()): Response {
  if (!sameOrigin(request)) return new Response('Sai nguồn yêu cầu.', { status: 403 });
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return redirect('/login');
  deleteReader(db, reader.id, { now, actor: 'reader' });
  return redirect('/?deleted=1', sessionCookie(request, '', 0));
}
