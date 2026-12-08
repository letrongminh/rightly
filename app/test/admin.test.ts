import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import { syncSources } from '../src/worker/sync.ts';
import {
  FIXTURES_DIR,
  approveAll,
  enableCollect,
  tempSourceDir,
  workerConfig,
} from './worker-helpers.ts';
import { createSession } from '../src/reader/session.ts';
import {
  adminReaderOfToken,
} from '../src/admin/access.ts';
import { handleAdminCards, handleAdminSources, parseCardRef } from '../src/admin/http.ts';
import { loadAdminData, estimateMonthMicro } from '../src/admin/data.ts';
import { sourceCadenceOf, setSourceCadence, CPO_ACTOR } from '../src/worker/admin.ts';
import { monthCapOf, remainingBudget } from '../src/worker/budget.ts';
import { parseSourceConfig } from '../src/worker/common.ts';
import { scheduleDay } from '../src/worker/scheduler.ts';
import { checkGates } from '../src/worker/gates.ts';
import { runDailyTasks } from '../src/worker/daily.ts';
import type { PurgeOptions, PurgeResult } from '../src/jobs/purge.ts';
import { newGuestRef, isShareRef, shareRefForReader } from '../src/readers/share.ts';
import { REF_PATTERN, recordVisit } from '../src/reader/beacon.ts';
import type { Db } from '../src/db/connect.ts';

const AT = '2026-12-07T00:00:00.000Z';
const NOW = new Date('2026-12-10T03:00:00.000Z');

function seedReader(db: Db, id: string, isCpo: boolean): void {
  db.prepare(
    `INSERT OR IGNORE INTO reader (id, google_sub, email, display_name, is_cpo, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, `sub-${id}`, `${id}@example.com`, id, isCpo ? 1 : 0, AT);
}

function cookieFor(db: Db, readerId: string, now = NOW): string {
  seedReader(db, readerId, readerId === 'cpo');
  const { token } = createSession(db, readerId, now);
  return `rightly_session=${token}`;
}

function post(
  url: string,
  fields: Record<string, string>,
  options: { cookie?: string; origin?: string; host?: string } = {},
): Request {
  const headers: Record<string, string> = {
    'content-type': 'application/x-www-form-urlencoded',
    host: options.host ?? 'localhost',
  };
  if (options.cookie) headers.cookie = options.cookie;
  if (options.origin) headers.origin = options.origin;
  return new Request(url, {
    method: 'POST',
    headers,
    body: new URLSearchParams(fields).toString(),
  });
}

function seedSource(db: Db, id: string, config: Record<string, unknown>): void {
  db.prepare(
    `INSERT OR IGNORE INTO source (id, name, tier, kind, config_json, created_at, updated_at)
     VALUES (?, ?, 'green', 'http_json', ?, ?, ?)`,
  ).run(id, `Nguồn ${id}`, JSON.stringify(config), AT, AT);
}

function seedCard(db: Db, id: number, status: 'published' | 'removed' = 'published'): void {
  seedSource(db, 'ph', {});
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at) VALUES (?, 'product', ?, ?, ?)`,
  ).run(`ent-${id}`, `Thực thể ${id}`, AT, AT);
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id, status,
       first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES (?, '2026-W50', 30, '[]', NULL, 'new', ?, ?, 1, '[]', 50, ?)`,
  ).run(`story-${id}`, AT, AT, AT);
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'Tóm tắt', 'Nhận định', '[]', 'product', '[]', 50, ?, 'llm', ?, ?, ?, ?, ?)`,
  ).run(
    id,
    `ent-${id}`,
    `story-${id}`,
    `Tiêu đề ${id}`,
    `v-${id}`,
    status,
    status === 'removed' ? AT : null,
    AT,
    AT,
    AT,
  );
}

function auditRows(db: Db, action: string): { actor: string; detail_json: string }[] {
  return db
    .prepare('SELECT actor, detail_json FROM audit_log WHERE action = ? ORDER BY id')
    .all(action) as { actor: string; detail_json: string }[];
}

/* ---------- 404: chỉ CPO vào /admin ---------- */

test('/admin: khách và người không phải CPO không vào được, CPO thì vào', (t) => {
  const { db } = createTempDb(t);
  seedReader(db, 'cpo', true);
  seedReader(db, 'reader', false);

  assert.equal(adminReaderOfToken(db, null, NOW), null, 'khách phải bị chặn');
  const cpoToken = cookieFor(db, 'cpo', NOW).replace('rightly_session=', '');
  const readerToken = cookieFor(db, 'reader', NOW).replace('rightly_session=', '');
  assert.equal(adminReaderOfToken(db, cpoToken, NOW)?.id, 'cpo');
  assert.equal(adminReaderOfToken(db, readerToken, NOW), null);
});

test('/api/admin/cards: khách và người thường nhận 404, không lộ chữ quản trị', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db, 1);
  const guest = await handleAdminCards(db, post('http://localhost/api/admin/cards', { card: '1' }));
  assert.equal(guest.status, 404);
  const guestText = await guest.text();
  assert.ok(!guestText.toLowerCase().includes('quản trị'));

  const readerToken = cookieFor(db, 'reader', NOW);
  const nonCpo = await handleAdminCards(
    db,
    post('http://localhost/api/admin/cards', { card: '1' }, { cookie: readerToken }),
  );
  assert.equal(nonCpo.status, 404);
});

test('/api/admin/cards: POST sai Origin bị từ chối dù là CPO', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db, 1);
  const cpoToken = cookieFor(db, 'cpo', NOW);
  const response = await handleAdminCards(
    db,
    post(
      'http://localhost/api/admin/cards',
      { card: '1', reason: 'sai' },
      { cookie: cpoToken, origin: 'https://evil.example' },
    ),
  );
  assert.equal(response.status, 403);
  const row = db.prepare('SELECT status FROM card WHERE id = 1').get() as { status: string };
  assert.equal(row.status, 'published', 'không được gỡ khi Origin sai');
});

/* ---------- gỡ / khôi phục ---------- */

test('gỡ tin bằng số và bằng link /news/<id>, thiếu lý do bị trả lỗi, khôi phục lại được', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db, 1);
  seedCard(db, 2);
  const cpoToken = cookieFor(db, 'cpo', NOW);

  assert.equal(parseCardRef('12'), 12);
  assert.equal(parseCardRef('/news/12'), 12);
  assert.equal(parseCardRef('https://rightly.vn/news/12?ref=abcd'), 12);
  assert.equal(parseCardRef('không phải'), null);

  const missingReason = await handleAdminCards(
    db,
    post('http://localhost/api/admin/cards', { card: '1', reason: '  ' }, { cookie: cpoToken }),
  );
  assert.equal(missingReason.status, 303);
  assert.match(missingReason.headers.get('location') ?? '', /go=error/);
  assert.equal(
    (db.prepare('SELECT status FROM card WHERE id = 1').get() as { status: string }).status,
    'published',
  );

  const byLink = await handleAdminCards(
    db,
    post(
      'http://localhost/api/admin/cards',
      { card: '/news/2', reason: 'sai nguồn' },
      { cookie: cpoToken },
    ),
  );
  assert.equal(byLink.status, 303);
  assert.match(byLink.headers.get('location') ?? '', /go=removed/);
  assert.equal(
    (db.prepare('SELECT status FROM card WHERE id = 2').get() as { status: string }).status,
    'removed',
  );
  const removedAudit = auditRows(db, 'card_remove');
  assert.equal(removedAudit.length, 1);
  assert.equal(removedAudit[0]?.actor, CPO_ACTOR);

  const restored = await handleAdminCards(
    db,
    post(
      'http://localhost/api/admin/cards',
      { action: 'restore', card: '2' },
      { cookie: cpoToken },
    ),
  );
  assert.equal(restored.status, 303);
  assert.match(restored.headers.get('location') ?? '', /go=restored/);
  assert.equal(
    (db.prepare('SELECT status FROM card WHERE id = 2').get() as { status: string }).status,
    'published',
  );
  assert.equal(auditRows(db, 'card_restore')[0]?.actor, CPO_ACTOR);
});

/* ---------- tần suất và trần tháng ---------- */

test('nguồn: đặt daily/weekly/off ghi audit với actor CPO; tần suất không thay duyệt pháp lý', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  syncSources(db, FIXTURES_DIR, new Date(AT));

  const weekly = setSourceCadence(
    db,
    'alpha',
    { by: CPO_ACTOR, cadence: 'weekly', monthCapUsd: null },
    NOW,
    cfg,
  );
  assert.equal(weekly.cadence, 'weekly');
  assert.equal(sourceCadenceOf(db, 'alpha')?.cadence, 'weekly');

  const audit = auditRows(db, 'source_cadence');
  assert.equal(audit[0]?.actor, CPO_ACTOR);
  assert.deepEqual(JSON.parse(audit[0]?.detail_json ?? '{}'), {
    from: null,
    to: 'weekly',
    monthCapFrom: null,
    monthCapTo: null,
  });

  // gamma thiếu người đọc: bật daily vẫn bị cổng chặn legal_missing.
  setSourceCadence(db, 'gamma', { by: CPO_ACTOR, cadence: 'daily', monthCapUsd: null }, NOW, cfg);
  const gate = checkGates(db, 'gamma', cfg, NOW, 'run');
  assert.equal(gate.allowed, false);
  assert.ok(gate.reasons.includes('legal_missing'));
});

test('scheduler: dòng tần suất quyết định ngày chạy, weekly chỉ thứ Hai, web_research không bao giờ', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();
  approveAll(db, dir, new Date(AT));
  enableCollect(db, 'alpha', new Date(AT));

  const sunday = new Date('2026-12-06T03:00:00.000Z'); // Chủ nhật 10:00 VN
  const monday = new Date('2026-12-07T03:00:00.000Z'); // thứ Hai 10:00 VN
  const scheduled = (at: Date): string[] =>
    scheduleDay(db, cfg, at)
      .scheduled.map((job) => job.source)
      .sort();

  // Không có dòng: giữ hành vi cũ (alpha "Hằng ngày" chạy, beta "Hằng tuần" nghỉ).
  assert.deepEqual(scheduled(sunday), ['alpha']);

  // weekly không chạy Chủ nhật, chạy thứ Hai; off không chạy ngày nào.
  setSourceCadence(db, 'alpha', { by: CPO_ACTOR, cadence: 'weekly', monthCapUsd: null }, NOW, cfg);
  assert.deepEqual(scheduled(sunday), []);
  assert.deepEqual(scheduled(monday), ['alpha']);

  setSourceCadence(db, 'alpha', { by: CPO_ACTOR, cadence: 'off', monthCapUsd: null }, NOW, cfg);
  assert.deepEqual(scheduled(monday), [], 'off tắt hẳn');

  // web_research không bao giờ vào lịch dù có dòng daily.
  seedSource(db, 'web_research', { id: 'web_research', spec: { tier: 'grey', capDay: 0, capMonth: 0 } });
  setSourceCadence(
    db,
    'web_research',
    { by: CPO_ACTOR, cadence: 'daily', monthCapUsd: null },
    NOW,
    cfg,
  );
  assert.deepEqual(scheduled(monday), []);
});

test('trần tháng đặt trên web thay capMonth của bản khai (và 0 = dừng)', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  syncSources(db, FIXTURES_DIR, new Date(AT));
  const alpha = db.prepare('SELECT config_json FROM source WHERE id = ?').get('alpha') as {
    config_json: string;
  };
  const config = parseSourceConfig(alpha);

  assert.deepEqual(monthCapOf(db, 'alpha', config), { microUsd: 10_000_000, explicit: false });

  setSourceCadence(db, 'alpha', { by: CPO_ACTOR, cadence: 'daily', monthCapUsd: 2 }, NOW, cfg);
  assert.deepEqual(monthCapOf(db, 'alpha', config), { microUsd: 2_000_000, explicit: true });
  assert.equal(remainingBudget(db, 'alpha', cfg, NOW).sourceMonthMicroUsd, 2_000_000);

  setSourceCadence(db, 'alpha', { by: CPO_ACTOR, cadence: 'daily', monthCapUsd: 0 }, NOW, cfg);
  assert.equal(remainingBudget(db, 'alpha', cfg, NOW).sourceMonthMicroUsd, 0, 'trần 0 = dừng');
});

test('ước chi tháng: chi lần chạy đã chốt × 30 (daily) / × 4,3 (weekly) / 0 (off)', (t) => {
  const { db } = createTempDb(t);
  syncSources(db, FIXTURES_DIR, new Date(AT));
  const alpha = db.prepare('SELECT config_json FROM source WHERE id = ?').get('alpha') as {
    config_json: string;
  };
  const config = parseSourceConfig(alpha);

  db.prepare(
    `INSERT INTO source_run (id, source_id, started_at, finished_at, cost_status, cost_micro_usd)
     VALUES ('run-1', 'alpha', ?, ?, 'settled', 100000)`,
  ).run(AT, AT);

  assert.equal(estimateMonthMicro(db, 'alpha', config, 'daily'), 3_000_000);
  assert.equal(estimateMonthMicro(db, 'alpha', config, 'weekly'), 430_000);
  assert.equal(estimateMonthMicro(db, 'alpha', config, 'off'), 0);
});

test('trang /admin đánh dấu nguồn đã chạm trần tháng', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  syncSources(db, FIXTURES_DIR, new Date(AT));
  setSourceCadence(db, 'alpha', { by: CPO_ACTOR, cadence: 'daily', monthCapUsd: 1 }, NOW, cfg);
  db.prepare(
    `INSERT INTO cost_event (ts, day, source_id, kind, amount_micro_usd, created_at)
     VALUES (?, '2026-12-10', 'alpha', 'acquire', 1000000, ?)`,
  ).run(AT, AT);

  const data = loadAdminData(db, cfg, NOW);
  const alphaRow = data.sources.find((row) => row.id === 'alpha');
  assert.ok(alphaRow);
  assert.equal(alphaRow.reachedCap, true);
  assert.equal(data.estimateTotalMicro, data.sources.reduce((n, row) => n + row.estimateMonthMicro, 0));
});

test('/api/admin/sources: đổi tần suất qua HTTP, kiểm Origin và actor', async (t) => {
  const { db } = createTempDb(t);
  syncSources(db, FIXTURES_DIR, new Date(AT));
  const cpoToken = cookieFor(db, 'cpo', NOW);

  const bad = await handleAdminSources(
    db,
    post(
      'http://localhost/api/admin/sources',
      { source_id: 'alpha', cadence: 'off' },
      { cookie: cpoToken, origin: 'https://evil.example' },
    ),
  );
  assert.equal(bad.status, 403);

  const ok = await handleAdminSources(
    db,
    post(
      'http://localhost/api/admin/sources',
      { source_id: 'alpha', cadence: 'weekly', month_cap_usd: '1,50' },
      { cookie: cpoToken },
    ),
  );
  assert.equal(ok.status, 303);
  const row = sourceCadenceOf(db, 'alpha');
  assert.equal(row?.cadence, 'weekly');
  assert.equal(row?.month_cap_usd, 1.5);
  assert.equal(row?.updated_by, CPO_ACTOR);
});

/* ---------- purge nguồn mỗi ngày ---------- */

test('runDailyTasks gọi purge nguồn một lần mỗi ngày VN và lỗi purge không làm dừng worker', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  let calls = 0;
  const purge = (_db: Db, _options: PurgeOptions): PurgeResult => {
    calls += 1;
    return { records: 2, envelopes: 0, events: 0, cards: 0, files: [], cutoff: AT };
  };
  const logs: string[] = [];
  const state = {};

  runDailyTasks(db, cfg, new Date('2026-12-08T00:50:00.000Z'), state, (line) => logs.push(line), {
    purge,
  });
  runDailyTasks(db, cfg, new Date('2026-12-08T01:50:00.000Z'), state, (line) => logs.push(line), {
    purge,
  });
  assert.equal(calls, 1, 'cùng ngày VN chỉ purge một lần');
  assert.equal(logs.filter((line) => line.includes('[purge] xoá văn bản')).length, 1);

  runDailyTasks(db, cfg, new Date('2026-12-09T00:50:00.000Z'), state, (line) => logs.push(line), {
    purge,
  });
  assert.equal(calls, 2, 'sang ngày mới purge lại');

  const failing = (): PurgeResult => {
    throw new Error('đĩa lỗi');
  };
  assert.doesNotThrow(() =>
    runDailyTasks(
      db,
      cfg,
      new Date('2026-12-10T00:50:00.000Z'),
      state,
      (line) => logs.push(line),
      { purge: failing },
    ),
  );
  assert.ok(logs.some((line) => line.includes('[purge] lỗi: đĩa lỗi')));
});

/* ---------- mã giới thiệu ---------- */

test('mã giới thiệu: người đăng nhập có mã cố định, khách có mã ngẫu nhiên đúng dạng', () => {
  const a = shareRefForReader('reader-1');
  const b = shareRefForReader('reader-1');
  const other = shareRefForReader('reader-2');
  assert.equal(a, b);
  assert.notEqual(a, other);
  assert.match(a, REF_PATTERN);
  assert.ok(isShareRef(a));

  const guest = newGuestRef(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]));
  assert.equal(guest.length, 8);
  assert.match(guest, /^[A-Za-z0-9]{8}$/);
  assert.ok(isShareRef(guest));
  assert.equal(isShareRef('ab'), false);
  assert.equal(isShareRef('có dấu'), false);
});

test('beacon visit ghi ref_code vào visit_day để byRef đếm', (t) => {
  const { db } = createTempDb(t);
  const code = shareRefForReader('reader-1');
  recordVisit(db, { visitorKey: 'a:anon-1', refCode: code, now: NOW });
  recordVisit(db, { visitorKey: 'a:anon-2', refCode: code, now: NOW });
  recordVisit(db, { visitorKey: 'a:anon-3', refCode: null, now: NOW });

  const rows = db
    .prepare('SELECT visitor_key, ref_code FROM visit_day ORDER BY visitor_key')
    .all() as { visitor_key: string; ref_code: string | null }[];
  assert.equal(rows.length, 3);
  assert.equal(rows[0]?.ref_code, code);
  assert.equal(rows[1]?.ref_code, code);
  assert.equal(rows[2]?.ref_code, null);

  const data = loadAdminData(
    db,
    workerConfig(),
    NOW,
  );
  assert.deepEqual(data.share[0], { code, viewers: 2 });
});
