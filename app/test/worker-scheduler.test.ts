import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import {
  approveAll,
  enableCollect,
  tempSourceDir,
  workerConfig,
} from './worker-helpers.ts';
import { scheduleDay } from '../src/worker/scheduler.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-03T20:00:00.000Z');

test('lịch: trước 06:00 VN không đặt gì, không ghi gate_decision', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const before = new Date('2026-12-03T22:00:00.000Z'); // 05:00 ngày 04/12 VN

  const result = scheduleDay(db, cfg, before);
  assert.equal(result.beforeDaily, true);
  assert.equal(result.day, '2026-12-04');
  assert.deepEqual(result.scheduled, []);
  assert.deepEqual(result.blocked, []);
  assert.equal((db.prepare('SELECT count(*) AS n FROM job').get() as { n: number }).n, 0);
  assert.equal((db.prepare('SELECT count(*) AS n FROM gate_decision').get() as { n: number }).n, 0);
});

test('lịch: sau 06:00 VN đặt một việc cho nguồn hằng ngày đã qua cổng, chạy lại không nhân đôi', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveAll(db, dir, T0);
  enableCollect(db, 'alpha', T0);
  enableCollect(db, 'gamma', T0);
  const cfg = workerConfig();
  const after = new Date('2026-12-03T23:30:00.000Z'); // 06:30 ngày 04/12 VN

  const first = scheduleDay(db, cfg, after);
  assert.equal(first.beforeDaily, false);
  assert.deepEqual(
    first.scheduled.map((item) => item.source),
    ['alpha'],
    'beta nhịp tuần không vào lịch, gamma bị cổng chặn',
  );
  assert.equal(first.scheduled[0]?.created, true);
  const blocked = new Map(first.blocked.map((item) => [item.source, item.reasons]));
  assert.deepEqual(blocked.get('gamma'), ['legal_missing']);
  assert.deepEqual(blocked.get('epsilon'), ['switch_off']);
  assert.equal(first.blocked.length, 2, 'epsilon, gamma bị chặn');

  const jobs = db.prepare('SELECT kind, source_id, idem_key, run_after FROM job').all() as {
    kind: string;
    source_id: string;
    idem_key: string;
    run_after: string;
  }[];
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0]?.kind, 'fetch');
  assert.equal(jobs[0]?.source_id, 'alpha');
  assert.equal(jobs[0]?.idem_key, 'fetch:alpha:2026-12-04');
  assert.equal(jobs[0]?.run_after, '2026-12-03T23:00:00.000Z');

  const decisionsAfterFirst = (
    db.prepare('SELECT count(*) AS n FROM gate_decision').get() as { n: number }
  ).n;
  const second = scheduleDay(db, cfg, new Date('2026-12-03T23:45:00.000Z'));
  assert.deepEqual(second.scheduled, [], 'việc của ngày đã có thì không kiểm cổng/đặt lại');
  assert.equal((db.prepare('SELECT count(*) AS n FROM job').get() as { n: number }).n, 1);
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM gate_decision').get() as { n: number }).n,
    decisionsAfterFirst,
    'không ghi thêm gate_decision khi kết quả không đổi',
  );
});

test('lịch: việc của ngày chỉ dead → đặt lại r2, r3; tối đa 3 lần/ngày; việc sống thì không đặt', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveAll(db, dir, T0);
  enableCollect(db, 'alpha', T0);
  const cfg = workerConfig();
  const after = new Date('2026-12-03T23:30:00.000Z'); // 06:30 ngày 04/12 VN

  const first = scheduleDay(db, cfg, after);
  assert.deepEqual(first.scheduled.map((item) => item.source), ['alpha']);

  // Việc gốc dead → đặt lại r2.
  db.prepare("UPDATE job SET status = 'dead' WHERE idem_key = 'fetch:alpha:2026-12-04'").run();
  const second = scheduleDay(db, cfg, after);
  assert.deepEqual(second.scheduled.map((item) => item.source), ['alpha']);
  let keys = db
    .prepare("SELECT idem_key FROM job WHERE source_id = 'alpha' ORDER BY id")
    .all() as { idem_key: string }[];
  assert.deepEqual(keys.map((row) => row.idem_key), [
    'fetch:alpha:2026-12-04',
    'fetch:alpha:2026-12-04:r2',
  ]);

  // r2 còn sống (queued) → không đặt thêm.
  const third = scheduleDay(db, cfg, after);
  assert.deepEqual(third.scheduled, [], 'còn việc sống thì không đặt thêm');

  // r2 dead → r3; r3 dead → chạm trần 3 lần/ngày.
  db.prepare("UPDATE job SET status = 'dead' WHERE idem_key = 'fetch:alpha:2026-12-04:r2'").run();
  const fourth = scheduleDay(db, cfg, after);
  assert.deepEqual(fourth.scheduled.map((item) => item.source), ['alpha']);
  keys = db
    .prepare("SELECT idem_key FROM job WHERE source_id = 'alpha' ORDER BY id")
    .all() as { idem_key: string }[];
  assert.equal(keys[keys.length - 1]?.idem_key, 'fetch:alpha:2026-12-04:r3');

  db.prepare("UPDATE job SET status = 'dead' WHERE idem_key = 'fetch:alpha:2026-12-04:r3'").run();
  const fifth = scheduleDay(db, cfg, after);
  assert.deepEqual(fifth.scheduled, [], 'tối đa 3 lần/ngày');
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM job WHERE source_id = 'alpha'").get() as { n: number }).n,
    3,
  );
});
