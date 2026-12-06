import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import {
  DEMO_READER_ID,
  createSession,
  ensureDemoReader,
  readerOfSession,
  revokeSession,
} from '../src/reader/session.ts';
import {
  cookieOf,
  handleDemoLogin,
  handleFeedbackPost,
  handleFeedbackState,
  handleLogout,
} from '../src/reader/session-http.ts';
import { createTempDb } from './helpers.ts';

const AT = '2026-12-05T08:00:00.000Z';
const NOW = new Date(AT);

function seedCard(db: Db, id: number): void {
  db.prepare(`INSERT INTO entity (id, kind, name, created_at, updated_at) VALUES (?, 'product', ?, ?, ?)`).run(
    `ent-${id}`,
    `Thực thể ${id}`,
    AT,
    AT,
  );
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id, status,
       first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES (?, '2026-W49', 30, '[]', NULL, 'new', ?, ?, 1, '["ph"]', 50, ?)`,
  ).run(`story-${id}`, AT, AT, AT);
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (?, ?, ?, 'Tiêu đề', 'Tóm tắt', NULL, '[]', 'product', '[]', 50, ?, 'human', 'published', ?, ?, ?,
       'template', 'ten', 1)`,
  ).run(id, `ent-${id}`, `story-${id}`, `v-${id}`, AT, AT, AT);
}

function withPassword<T>(password: string | undefined, run: () => T): T {
  const saved = process.env.RIGHTLY_DEMO_PASSWORD;
  if (password === undefined) delete process.env.RIGHTLY_DEMO_PASSWORD;
  else process.env.RIGHTLY_DEMO_PASSWORD = password;
  try {
    return run();
  } finally {
    if (saved === undefined) delete process.env.RIGHTLY_DEMO_PASSWORD;
    else process.env.RIGHTLY_DEMO_PASSWORD = saved;
  }
}

function tokenFromSetCookie(response: Response): string {
  const header = response.headers.get('set-cookie') ?? '';
  const match = /rightly_session=([^;]*)/u.exec(header);
  return match?.[1] ?? '';
}

test('phiên: DB chỉ giữ hash, hết hạn và thu hồi thì không còn là người đọc', (t) => {
  const { db } = createTempDb(t);
  const readerId = ensureDemoReader(db, NOW, { RIGHTLY_DEMO_READER_NAME: 'Minh' } as unknown as NodeJS.ProcessEnv);
  const { token } = createSession(db, readerId, NOW);
  const stored = db.prepare(`SELECT id FROM session`).get() as { id: string };
  assert.notEqual(stored.id, token);
  assert.equal(readerOfSession(db, token, NOW)?.displayName, 'Minh');
  assert.equal(readerOfSession(db, token, new Date('2027-02-01T00:00:00Z')), null, 'quá 30 ngày');
  assert.equal(readerOfSession(db, 'x'.repeat(43), NOW), null, 'mã lạ');
  revokeSession(db, token, NOW);
  assert.equal(readerOfSession(db, token, NOW), null, 'đã thu hồi');
  // Gọi lại không nhân đôi tài khoản demo.
  ensureDemoReader(db, NOW);
  assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM reader`).get() as { n: number }).n, 1);
});

test('đăng nhập demo: tắt khi không có mật khẩu demo; bật thì đặt cookie HttpOnly và vào được', async (t) => {
  const { db } = createTempDb(t);
  const request = () =>
    new Request('http://x.trycloudflare.com/api/dang-nhap/demo', {
      method: 'POST',
      headers: { host: 'x.trycloudflare.com', origin: 'https://x.trycloudflare.com', 'x-forwarded-proto': 'https', 'x-forwarded-host': 'x.trycloudflare.com' },
    });
  assert.equal((await withPassword(undefined, () => handleDemoLogin(db, request(), NOW))).status, 404);
  const response = await withPassword('mk', () => handleDemoLogin(db, request(), NOW));
  assert.equal(response.status, 303);
  const cookie = response.headers.get('set-cookie') ?? '';
  assert.match(cookie, /HttpOnly/u);
  assert.match(cookie, /SameSite=Lax/u);
  assert.match(cookie, /Secure/u);
  assert.equal(readerOfSession(db, tokenFromSetCookie(response), NOW)?.id, DEMO_READER_ID);
  // Gửi chéo trang bị chặn.
  const cross = new Request('http://x.trycloudflare.com/api/dang-nhap/demo', {
    method: 'POST',
    headers: { host: 'x.trycloudflare.com', origin: 'https://evil.example' },
  });
  assert.equal((await withPassword('mk', () => handleDemoLogin(db, cross, NOW))).status, 403);
});

test('phản hồi: khách bị từ chối; người đăng nhập ghi, đổi, bỏ chọn; đăng xuất thì mất quyền', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db, 7);
  const readerId = ensureDemoReader(db, NOW);
  const { token } = createSession(db, readerId, NOW);
  const post = (body: unknown, cookie?: string) =>
    new Request('http://localhost/api/phan-hoi', {
      method: 'POST',
      headers: { host: 'localhost', 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(body),
    });
  const cookie = `theme=dark; rightly_session=${token}`;
  assert.equal(cookieOf(post({}, cookie), 'rightly_session'), token);

  assert.equal((await handleFeedbackPost(db, post({ card_id: 7, value: 'worth' }), NOW)).status, 401);
  assert.equal((await handleFeedbackPost(db, post({ card_id: 7, value: 'worth' }, cookie), NOW)).status, 200);
  assert.equal((await handleFeedbackPost(db, post({ card_id: 7, value: 'not_fit' }, cookie), NOW)).status, 200);
  assert.equal((await handleFeedbackPost(db, post({ card_id: 7, value: 'like' }, cookie), NOW)).status, 400);
  assert.equal((await handleFeedbackPost(db, post({ card_id: 999, value: 'worth' }, cookie), NOW)).status, 404);

  const state = (await handleFeedbackState(db, new Request('http://localhost/api/phan-hoi', { headers: { cookie } }), NOW).json()) as {
    signedIn: boolean;
    feedback: Record<string, string>;
  };
  assert.equal(state.signedIn, true);
  assert.deepEqual(state.feedback, { '7': 'not_fit' });

  assert.equal((await handleFeedbackPost(db, post({ card_id: 7, value: null }, cookie), NOW)).status, 200);
  assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM card_feedback`).get() as { n: number }).n, 0);

  const logout = handleLogout(db, new Request('http://localhost/api/dang-xuat', { method: 'POST', headers: { host: 'localhost', cookie } }), NOW);
  assert.equal(logout.status, 303);
  assert.match(logout.headers.get('set-cookie') ?? '', /Max-Age=0/u);
  assert.equal((await handleFeedbackPost(db, post({ card_id: 7, value: 'worth' }, cookie), NOW)).status, 401);
  const guest = (await handleFeedbackState(db, new Request('http://localhost/api/phan-hoi'), NOW).json()) as { signedIn: boolean };
  assert.equal(guest.signedIn, false);
});

test('xoá tài khoản trên web: khách bị đưa về đăng nhập; người đăng nhập bị xoá cứng và mất phiên', async (t) => {
  const { db } = createTempDb(t);
  const { handleAccountDelete } = await import('../src/reader/session-http.ts');
  const readerId = ensureDemoReader(db, NOW);
  const { token } = createSession(db, readerId, NOW);
  const req = (cookie?: string) =>
    new Request('http://localhost/api/xoa-tai-khoan', {
      method: 'POST',
      headers: { host: 'localhost', ...(cookie ? { cookie: `rightly_session=${cookie}` } : {}) },
    });
  const guest = handleAccountDelete(db, req(), NOW);
  assert.equal(guest.headers.get('location'), '/dang-nhap');
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM reader').get() as { n: number }).n, 1);
  const done = handleAccountDelete(db, req(token), NOW);
  assert.equal(done.status, 303);
  assert.match(done.headers.get('set-cookie') ?? '', /Max-Age=0/u);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM reader').get() as { n: number }).n, 0);
  assert.equal(readerOfSession(db, token, NOW), null);
});
