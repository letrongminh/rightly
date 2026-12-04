import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import {
  approveSource,
  count,
  insertSourceRun,
  tempSourceDir,
  workerConfig,
} from './worker-helpers.ts';
import { unpause } from '../src/worker/admin.ts';
import { recordRun } from '../src/worker/health.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const minutes = (m: number): Date => new Date(T0.getTime() + m * 60_000);
const days = (d: number): Date => new Date(T0.getTime() - d * 24 * 60 * 60 * 1000);

test('sức khoẻ: 3 lỗi liền → tự tạm dừng, có audit', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  assert.equal(recordRun(db, 'alpha', { ok: false, records: 0, error: 'lỗi 1' }, minutes(0), cfg).paused, false);
  assert.equal(recordRun(db, 'alpha', { ok: false, records: 0, error: 'lỗi 2' }, minutes(1), cfg).paused, false);
  const third = recordRun(db, 'alpha', { ok: false, records: 0, error: 'lỗi 3' }, minutes(2), cfg);
  assert.equal(third.paused, true);
  assert.match(third.pauseReason ?? '', /error_streak/);
  assert.equal(third.consecutiveErrors, 3);

  const health = db
    .prepare('SELECT paused, pause_reason, consecutive_errors FROM source_health WHERE source_id = ?')
    .get('alpha') as { paused: number; pause_reason: string; consecutive_errors: number };
  assert.equal(health.paused, 1);
  assert.match(health.pause_reason, /lỗi liên tiếp 3/);
  assert.equal(health.consecutive_errors, 3);
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'source_pause'").get() as { n: number }).n,
    1,
  );
});

test('sức khoẻ: 2 lần 0 bản ghi liền → tự tạm dừng', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  assert.equal(recordRun(db, 'alpha', { ok: true, records: 0 }, minutes(0), cfg).paused, false);
  const second = recordRun(db, 'alpha', { ok: true, records: 0 }, minutes(1), cfg);
  assert.equal(second.paused, true);
  assert.match(second.pauseReason ?? '', /zero_streak/);
  assert.equal(second.consecutiveZero, 2);
});

test('sức khoẻ: sụt > 50% so với trung bình 7 ngày (khi đã có ≥ 3 lần trước)', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  insertSourceRun(db, 'alpha', 10, days(3));
  insertSourceRun(db, 'alpha', 10, days(2));
  insertSourceRun(db, 'alpha', 10, days(1));

  const result = recordRun(db, 'alpha', { ok: true, records: 4 }, T0, cfg);
  assert.equal(result.paused, true);
  assert.match(result.pauseReason ?? '', /drop_7d/);
});

test('sức khoẻ: dưới 3 lần trước thì không áp luật sụt 7 ngày', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  insertSourceRun(db, 'alpha', 10, days(2));
  insertSourceRun(db, 'alpha', 10, days(1));
  const result = recordRun(db, 'alpha', { ok: true, records: 1 }, T0, cfg);
  assert.equal(result.paused, false);
});

test('sức khoẻ: unpause xoá cờ và bộ đếm', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  const cfg = workerConfig();

  recordRun(db, 'alpha', { ok: false, records: 0, error: 'x' }, minutes(0), cfg);
  recordRun(db, 'alpha', { ok: false, records: 0, error: 'x' }, minutes(1), cfg);
  recordRun(db, 'alpha', { ok: false, records: 0, error: 'x' }, minutes(2), cfg);
  assert.equal(count(db, 'source_health'), 1);

  const row = unpause(db, 'alpha', 'CPO', minutes(3), cfg);

  assert.equal(row.paused, 0);
  assert.equal(row.consecutive_errors, 0);
  assert.equal(row.consecutive_zero, 0);
  assert.equal(row.pause_reason, null);
});
