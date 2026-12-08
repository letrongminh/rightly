import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { openDb } from '../src/db/connect.ts';
import type { Db } from '../src/db/connect.ts';
import { DEFAULT_MIGRATIONS_DIR, migrate } from '../src/db/migrate.ts';
import {
  handleBeacon,
  recordVisit,
  resetBeaconStats,
  vnDayOf,
} from '../src/reader/beacon.ts';
import { computeGate, GATE_THRESHOLDS } from '../src/metrics/gate.ts';
import {
  CONSENT_VERSION,
  handleCancelGet,
  handleCancelPost,
  handleSubscribe,
  resetSubscribeRateLimit,
} from '../src/reader/subscribe.ts';
import { deleteReader, purgeReaderData } from '../src/readers/retention.ts';
import { createTempDb } from './helpers.ts';

/** Việc 3–4 của planning/mo-radar-va-do-cong.md: đếm người quay lại + form nhận tin. */

type TempDb = ReturnType<typeof createTempDb>['db'];

function tableExists(db: Db, name: string): boolean {
  return (
    db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !==
    undefined
  );
}

function atVnDay(day: string, time = '12:00:00'): Date {
  return new Date(`${day}T${time}+07:00`);
}

function seedReader(db: Db, id: string, isCpo: boolean): void {
  db.prepare(
    `INSERT INTO reader (id, google_sub, email, display_name, is_cpo, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, `sub-${id}`, `${id}@example.com`, id, isCpo ? 1 : 0, atVnDay('2026-12-01').toISOString());
}

function seedSession(db: Db, token: string, readerId: string, now = atVnDay('2026-12-10')): void {
  db.prepare('INSERT INTO session (id, reader_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    createHash('sha256').update(token).digest('hex'),
    readerId,
    now.toISOString(),
    new Date(now.getTime() + 86_400_000).toISOString(),
  );
}

function visitRequest(cookie: string | null, extra: Record<string, unknown> = {}): Request {
  return new Request('http://localhost/api/beacon', {
    method: 'POST',
    headers: {
      'user-agent': 'Mozilla/5.0 (Macintosh) Safari/605',
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify({ kind: 'visit', ...extra }),
  });
}

function formRequest(
  fields: Record<string, string>,
  url = 'http://localhost/api/subscribe',
  headers: Record<string, string> = {},
): Request {
  return new Request(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      accept: 'application/json',
      ...headers,
    },
    body: new URLSearchParams(fields).toString(),
  });
}

function count(db: Db, table: string): number {
  return (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
}

/* ---------- migration ---------- */

test('012 chạy trên DB mới: có visit_day, visit_count_day, subscription', (t) => {
  const { db } = createTempDb(t);
  for (const name of ['visit_day', 'visit_count_day', 'subscription']) {
    assert.ok(tableExists(db, name), `thiếu bảng ${name}`);
  }
  const applied = db
    .prepare('SELECT name FROM schema_migrations ORDER BY name')
    .all() as { name: string }[];
  assert.ok(applied.some((row) => row.name === '012_gate_metrics.sql'));
});

test('012 chạy tiếp trên DB đã có 001–011', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-gate-mig-'));
  const oldDir = join(dir, 'old');
  mkdirSync(oldDir);
  for (const name of readdirSync(DEFAULT_MIGRATIONS_DIR)) {
    if (name.endsWith('.sql') && name < '012_gate_metrics.sql') {
      copyFileSync(join(DEFAULT_MIGRATIONS_DIR, name), join(oldDir, name));
    }
  }
  const db = openDb(join(dir, 'upgrade.db'), { busyTimeoutMs: 500 });
  t.after(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });

  migrate(db, oldDir);
  assert.equal(tableExists(db, 'visit_day'), false, 'DB cũ chưa có bảng của 012');
  const result = migrate(db, DEFAULT_MIGRATIONS_DIR);
  assert.deepEqual(result.applied, [
    '012_gate_metrics.sql',
    '013_admin.sql',
    '014_issue_brief.sql',
    '015_pipeline_retry.sql',
    '016_key_points.sql',
    '018_company_profile.sql',
    '019_entity_parent.sql',
    '020_demand.sql',
    '022_personal_clause.sql',
  ]);
  for (const name of ['visit_day', 'visit_count_day', 'subscription']) {
    assert.ok(tableExists(db, name), `thiếu bảng ${name} sau khi nâng cấp`);
  }
});

/* ---------- beacon visit ---------- */

test('visit: đồng ý cookie ghi visit_day + views, không ghi read_event', async (t) => {
  const { db } = createTempDb(t);
  resetBeaconStats();
  const response = await handleBeacon(
    db,
    visitRequest('rightly_consent=yes; anon_id=abcdefghijklmnopqr'),
  );
  assert.equal(response.status, 204);

  const visit = db.prepare('SELECT * FROM visit_day').get() as {
    visitor_key: string;
    day: string;
  };
  assert.equal(visit.visitor_key, 'a:abcdefghijklmnopqr');
  assert.equal(visit.day, vnDayOf(new Date()));
  assert.equal(count(db, 'visit_count_day'), 1);
  assert.equal((db.prepare('SELECT views FROM visit_count_day').get() as { views: number }).views, 1);
  assert.equal(count(db, 'read_event'), 0, 'visit không ghi read_event');
});

test('visit: không đồng ý chỉ +1 views, không ghi visit_day', async (t) => {
  const { db } = createTempDb(t);
  await handleBeacon(db, visitRequest('anon_id=abcdefghijklmnopqr'));
  assert.equal(count(db, 'visit_day'), 0);
  assert.equal((db.prepare('SELECT views FROM visit_count_day').get() as { views: number }).views, 1);
});

test('visit: bot/HEAD không ghi gì', async (t) => {
  const { db } = createTempDb(t);
  const bot = await handleBeacon(
    db,
    new Request('http://localhost/api/beacon', {
      method: 'POST',
      headers: { 'user-agent': 'Googlebot/2.1', 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'visit' }),
    }),
  );
  assert.equal(bot.status, 204);
  const head = await handleBeacon(
    db,
    new Request('http://localhost/api/beacon', {
      method: 'HEAD',
      headers: { 'user-agent': 'Mozilla/5.0' },
    }),
  );
  assert.equal(head.status, 204);
  assert.equal(count(db, 'visit_day'), 0);
  assert.equal(count(db, 'visit_count_day'), 0);
});

test('visit: CPO không vào visit_day nhưng vẫn đếm views', async (t) => {
  const { db } = createTempDb(t);
  seedReader(db, 'cpo-1', true);
  seedSession(db, 'token-cpo-1234567890', 'cpo-1');
  const response = await handleBeacon(db, visitRequest('rightly_session=token-cpo-1234567890'));
  assert.equal(response.status, 204);
  assert.equal(count(db, 'visit_day'), 0);
  assert.equal((db.prepare('SELECT views FROM visit_count_day').get() as { views: number }).views, 1);
});

test('visit: cùng người cùng ngày hai lần chỉ một dòng; ref hợp lệ được lưu, ref sai bị bỏ', async (t) => {
  const { db } = createTempDb(t);
  const cookie = 'rightly_consent=yes; anon_id=abcdefghijklmnopqr';
  await handleBeacon(db, visitRequest(cookie, { ref: 'share-2026' }));
  await handleBeacon(db, visitRequest(cookie, { ref: 'ab' }));

  const rows = db.prepare('SELECT * FROM visit_day').all() as Array<{
    visitor_key: string;
    ref_code: string | null;
  }>;
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.ref_code, 'share-2026');
  assert.equal((db.prepare('SELECT views FROM visit_count_day').get() as { views: number }).views, 2);
});

/* ---------- computeGate ---------- */

function clearGate(db: Db): void {
  db.exec('DELETE FROM visit_day; DELETE FROM visit_count_day; DELETE FROM subscription;');
}

function addSubscription(db: Db, index: number, day = '2026-12-05'): void {
  db.prepare(
    `INSERT INTO subscription
       (channel, address, address_norm, consent_version, cancel_token_hash, created_at)
     VALUES ('email', ?, ?, ?, ?, ?)`,
  ).run(
    `u${index}@example.com`,
    `u${index}@example.com`,
    CONSENT_VERSION,
    createHash('sha256').update(`t-${index}`).digest('hex'),
    atVnDay(day, '03:00:00').toISOString(),
  );
}

test('computeGate: cửa sổ 7 ngày, pending, ngày VN', (t) => {
  const { db } = createTempDb(t);
  clearGate(db);
  const add = (visitor: string, days: string[], ref: string | null = null): void => {
    for (const day of days) recordVisit(db, { visitorKey: visitor, refCode: ref, now: atVnDay(day) });
  };
  add('a:an', ['2026-12-01', '2026-12-04'], 'share-x'); // cách 3 ngày → quay lại
  add('a:bn', ['2026-12-01', '2026-12-09']); // cách 8 ngày → không
  add('a:cn', ['2026-12-24']); // còn trong cửa sổ → pending
  add('a:dn', ['2026-12-10']); // đã quá cửa sổ → không pending
  add('a:en', ['2026-12-10', '2026-12-16']); // cách 6 ngày → quay lại

  const result = computeGate(db, {
    start: '2026-12-01',
    end: '2026-12-25',
    today: '2026-12-25',
  });
  assert.equal(result.viewers, 5);
  assert.equal(result.returners, 2);
  assert.equal(result.pending, 1);
  assert.equal(result.returnRate, 2 / 5);
  assert.deepEqual(result.byRef, { 'share-x': 1 });
  assert.equal(result.verdict, 'CHUA_DU_MAU');

  const first = result.daily.find((day) => day.day === '2026-12-01');
  assert.equal(first?.newViewers, 2, 'a:an và a:bn cùng xuất hiện ngày đầu');
  const fourth = result.daily.find((day) => day.day === '2026-12-04');
  assert.equal(fourth?.returners, 1);
});

test('computeGate: ranh giới ngày VN — 23:30 UTC là ngày hôm sau', (t) => {
  const { db } = createTempDb(t);
  clearGate(db);
  recordVisit(db, {
    visitorKey: 'a:zz',
    refCode: null,
    now: new Date('2026-12-10T23:30:00.000Z'),
  });
  const row = db.prepare('SELECT day FROM visit_day').get() as { day: string };
  assert.equal(row.day, '2026-12-11');
  assert.equal(computeGate(db, { start: '2026-12-11', end: '2026-12-11' }).viewers, 1);
  assert.equal(computeGate(db, { start: '2026-12-10', end: '2026-12-10' }).viewers, 0);
});

test('computeGate: bốn nhánh verdict với ngưỡng', (t) => {
  const { db } = createTempDb(t);

  const seed = (viewers: number, returners: number, signups: number): void => {
    clearGate(db);
    for (let index = 0; index < viewers; index += 1) {
      recordVisit(db, {
        visitorKey: `a:v${index}`,
        refCode: null,
        now: atVnDay('2026-12-01'),
      });
      if (index < returners) {
        recordVisit(db, {
          visitorKey: `a:v${index}`,
          refCode: null,
          now: atVnDay('2026-12-03'),
        });
      }
    }
    for (let index = 0; index < signups; index += 1) addSubscription(db, index);
  };

  const gate = () =>
    computeGate(db, { start: '2026-12-01', end: '2026-12-25', today: '2026-12-25' });

  seed(GATE_THRESHOLDS.minViewers - 1, 60, 40);
  assert.equal(gate().verdict, 'CHUA_DU_MAU');

  seed(200, 60, 30);
  assert.equal(gate().verdict, 'CONTINUE');

  seed(200, 10, 5);
  assert.equal(gate().verdict, 'KILL');

  seed(200, 10, 50);
  assert.equal(gate().verdict, 'DOI_HUONG');
});

/* ---------- form nhận tin ---------- */

test('nhận tin: email hợp lệ tạo dòng, chuẩn hoá, token băm SHA-256, đặt cookie', async (t) => {
  const { db } = createTempDb(t);
  resetSubscribeRateLimit();
  const response = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: '  An@Example.COM ', consent: '1' }),
  );
  assert.equal(response.status, 200);
  const body = (await response.json()) as { ok: boolean; message: string; cancelUrl: string };
  assert.equal(body.ok, true);

  const row = db.prepare('SELECT * FROM subscription').get() as {
    channel: string;
    address: string;
    address_norm: string;
    consent_version: string;
    cancel_token_hash: string;
  };
  assert.equal(row.channel, 'email');
  assert.equal(row.address, 'an@example.com');
  assert.equal(row.address_norm, 'an@example.com');
  assert.equal(row.consent_version, CONSENT_VERSION);
  assert.match(row.cancel_token_hash, /^[0-9a-f]{64}$/);
  const token = new URL(body.cancelUrl, 'http://localhost').searchParams.get('token') ?? '';
  assert.equal(row.cancel_token_hash, createHash('sha256').update(token).digest('hex'));
  assert.match(body.message, /Bắt đầu gửi từ tháng 1\/2027/);
  const cookie = response.headers.get('set-cookie') ?? '';
  assert.match(cookie, /rightly_sub=/);
  assert.match(cookie, /HttpOnly/);
});

test('nhận tin: Telegram bỏ @, so trùng lowercase', async (t) => {
  const { db } = createTempDb(t);
  resetSubscribeRateLimit();
  const response = await handleSubscribe(
    db,
    formRequest({ channel: 'telegram', address: '@Foo_Bar', consent: '1' }),
  );
  assert.equal(response.status, 200);
  const row = db.prepare('SELECT address, address_norm FROM subscription').get() as {
    address: string;
    address_norm: string;
  };
  assert.equal(row.address, 'Foo_Bar');
  assert.equal(row.address_norm, 'foo_bar');
});

test('nhận tin: địa chỉ sai, thiếu đồng ý, honeypot đều không tạo dòng', async (t) => {
  const { db } = createTempDb(t);
  resetSubscribeRateLimit();

  const badEmail = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'khong-phai-email', consent: '1' }),
  );
  assert.equal(badEmail.status, 400);

  const badTelegram = await handleSubscribe(
    db,
    formRequest({ channel: 'telegram', address: 'ab', consent: '1' }),
  );
  assert.equal(badTelegram.status, 400);

  const noConsent = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'ok@example.com' }),
  );
  assert.equal(noConsent.status, 400);

  const honeypot = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'bot@example.com', consent: '1', website: 'http://spam' }),
  );
  assert.equal(honeypot.status, 200);
  assert.equal(count(db, 'subscription'), 0);
});

test('nhận tin: trùng địa chỉ không thêm dòng, cùng thông báo thành công', async (t) => {
  const { db } = createTempDb(t);
  resetSubscribeRateLimit();
  const first = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'same@example.com', consent: '1' }),
  );
  const firstBody = (await first.json()) as { message: string };
  const second = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'SAME@example.com', consent: '1' }),
  );
  const secondBody = (await second.json()) as { message: string; ok: boolean };
  assert.equal(count(db, 'subscription'), 1);
  assert.equal(secondBody.ok, true);
  assert.equal(firstBody.message, secondBody.message);
  assert.ok(!('created' in secondBody), 'không lộ địa chỉ đã có');
});

test('nhận tin: giới hạn 5 lần gửi mỗi IP mỗi giờ', async (t) => {
  const { db } = createTempDb(t);
  resetSubscribeRateLimit();
  const headers = { 'x-forwarded-for': '203.0.113.9' };
  for (let index = 0; index < 5; index += 1) {
    const response = await handleSubscribe(
      db,
      formRequest({ channel: 'email', address: `rate${index}@example.com`, consent: '1' }, undefined, headers),
    );
    assert.equal(response.status, 200, `lần ${index + 1}`);
  }
  const blocked = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'rate5@example.com', consent: '1' }, undefined, headers),
  );
  assert.equal(blocked.status, 429);
  assert.equal(count(db, 'subscription'), 5);
});

test('huỷ: GET chỉ hiện nút, POST token đúng xoá dòng, token sai không xoá', async (t) => {
  const { db } = createTempDb(t);
  resetSubscribeRateLimit();
  const created = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'cancel@example.com', consent: '1' }),
  );
  const body = (await created.json()) as { cancelUrl: string };
  const token = new URL(body.cancelUrl, 'http://localhost').searchParams.get('token') ?? '';

  const get = handleCancelGet(db, new Request(`http://localhost/unsubscribe?token=${token}`));
  assert.equal(get.status, 200);
  assert.match(await get.text(), /Huỷ và xoá địa chỉ/);
  assert.equal(count(db, 'subscription'), 1, 'GET không huỷ');

  const wrong = await handleCancelPost(
    db,
    formRequest({ token: 'x'.repeat(32) }, 'http://localhost/unsubscribe'),
  );
  assert.equal(wrong.status, 404);
  assert.equal(count(db, 'subscription'), 1);

  const wrongGet = handleCancelGet(db, new Request('http://localhost/unsubscribe?token=abcd'));
  assert.equal(wrongGet.status, 404);

  const post = await handleCancelPost(
    db,
    formRequest({ token: token }, 'http://localhost/unsubscribe'),
  );
  assert.equal(post.status, 200);
  assert.match(await post.text(), /Đã huỷ và xoá địa chỉ/);
  assert.equal(count(db, 'subscription'), 0);
  assert.match(post.headers.get('set-cookie') ?? '', /rightly_sub=;.*Max-Age=0/);
});

test('huỷ: cookie rightly_sub cho phép huỷ không cần link', async (t) => {
  const { db } = createTempDb(t);
  resetSubscribeRateLimit();
  const created = await handleSubscribe(
    db,
    formRequest({ channel: 'email', address: 'cookie@example.com', consent: '1' }),
  );
  const cookie = (created.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  assert.match(cookie, /^rightly_sub=/);

  const get = handleCancelGet(db, new Request('http://localhost/unsubscribe', { headers: { cookie } }));
  assert.equal(get.status, 200);
  assert.match(await get.text(), /Huỷ và xoá địa chỉ/);

  const post = await handleCancelPost(
    db,
    formRequest({}, 'http://localhost/unsubscribe', { cookie }),
  );
  assert.equal(post.status, 200);
  assert.equal(count(db, 'subscription'), 0);
});

test('xoá tài khoản xoá visit_day của người đó; dọn hằng ngày xoá visit_day quá 90 ngày', (t) => {
  const { db } = createTempDb(t);
  seedReader(db, 'rd1', false);
  recordVisit(db, { visitorKey: 'r:rd1', refCode: null, now: atVnDay('2026-12-10') });
  recordVisit(db, { visitorKey: 'a:abcdefghijklmnopqr', refCode: null, now: atVnDay('2026-12-10') });
  recordVisit(db, { visitorKey: 'a:oldoldoldoldoldold', refCode: null, now: atVnDay('2026-08-01') });
  const deleted = deleteReader(db, 'rd1', { now: atVnDay('2026-12-11') });
  assert.equal(deleted.rows.visit_day, 1);
  assert.equal(count(db, 'visit_day'), 2);
  const purged = purgeReaderData(db, atVnDay('2026-12-11'));
  assert.equal(purged.rows.visit_day, 1);
  const left = db.prepare('SELECT visitor_key FROM visit_day').all() as { visitor_key: string }[];
  assert.deepEqual(left.map((row) => row.visitor_key), ['a:abcdefghijklmnopqr']);
});
