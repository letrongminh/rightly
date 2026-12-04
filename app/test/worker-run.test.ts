import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { enqueue } from '../src/db/queue.ts';
import { createTempDb } from './helpers.ts';
import {
  approveSource,
  enableCollect,
  tempSourceDir,
  workerConfig,
} from './worker-helpers.ts';
import { setSwitch } from '../src/worker/admin.ts';
import { runOnce } from '../src/worker/run.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');

function setup(t: Parameters<typeof createTempDb>[0]): { db: Db; cfg: ReturnType<typeof workerConfig> } {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);
  return { db, cfg: workerConfig() };
}

function fetchJob(db: Db, key = 'fetch:alpha:2026-12-04'): number {
  return enqueue(db, { kind: 'fetch', sourceId: 'alpha', idemKey: key }, T0).id;
}

test('runOnce: chạy xong — reservation settled, cost_event, việc done, sức khoẻ cập nhật', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);
  const calls: { sourceId: string; maxTotalChargeUsd: number }[] = [];

  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async (sourceId, options) => {
        calls.push({ sourceId, maxTotalChargeUsd: options.maxTotalChargeUsd });
        return { records: 10, costMicroUsd: 0 };
      },
      clock: () => T0,
      workerId: 'test-worker',
    },
    T0,
  );

  assert.deepEqual(calls, [{ sourceId: 'alpha', maxTotalChargeUsd: 1 }]);
  assert.deepEqual(result.runs, [
    { sourceId: 'alpha', status: 'done', records: 10, costMicroUsd: 0 },
  ]);
  assert.equal(result.summarySent, true);

  const job = db.prepare('SELECT status, attempts, lease_token FROM job WHERE id = ?').get(jobId) as {
    status: string;
    attempts: number;
    lease_token: string | null;
  };
  assert.equal(job.status, 'done');
  assert.equal(job.attempts, 1);
  assert.equal(job.lease_token, null);

  const reservation = db
    .prepare('SELECT status, actual_micro_usd, estimate_micro_usd FROM budget_reservation WHERE job_id = ?')
    .get(jobId) as { status: string; actual_micro_usd: number; estimate_micro_usd: number };
  assert.equal(reservation.status, 'settled');
  assert.equal(reservation.actual_micro_usd, 0);
  assert.equal(reservation.estimate_micro_usd, 1_000_000);

  const cost = db.prepare('SELECT amount_micro_usd, settled FROM cost_event').all() as {
    amount_micro_usd: number;
    settled: number;
  }[];
  assert.equal(cost.length, 1);
  assert.equal(cost[0]?.amount_micro_usd, 0);
  assert.equal(cost[0]?.settled, 1);

  const health = db
    .prepare('SELECT paused, consecutive_errors, consecutive_zero FROM source_health WHERE source_id = ?')
    .get('alpha') as { paused: number; consecutive_errors: number; consecutive_zero: number };
  assert.deepEqual(health, { paused: 0, consecutive_errors: 0, consecutive_zero: 0 });

  const run = db
    .prepare('SELECT fetched_count, cost_micro_usd, cost_status, error FROM source_run WHERE source_id = ?')
    .get('alpha') as { fetched_count: number; cost_micro_usd: number; cost_status: string; error: string | null };
  assert.deepEqual(run, {
    fetched_count: 10,
    cost_micro_usd: 0,
    cost_status: 'settled',
    error: null,
  });

  const summary = db
    .prepare("SELECT text FROM notify_log WHERE kind = 'daily_summary'")
    .get() as { text: string };
  assert.match(summary.text, /10 bản ghi/);
});

test('runOnce: runner lỗi — việc về hàng với lùi, giữ chỗ vẫn held, sức khoẻ tăng lỗi', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);

  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new Error('boom');
      },
      clock: () => T0,
      workerId: 'test-worker',
    },
    T0,
  );

  assert.equal(result.runs[0]?.status, 'error');

  const job = db
    .prepare('SELECT status, attempts, run_after, last_error FROM job WHERE id = ?')
    .get(jobId) as { status: string; attempts: number; run_after: string; last_error: string };
  assert.equal(job.status, 'queued');
  assert.equal(job.attempts, 1);
  assert.equal(job.run_after, new Date(T0.getTime() + 60_000).toISOString());
  assert.equal(job.last_error, 'boom');

  const reservation = db
    .prepare('SELECT status FROM budget_reservation WHERE job_id = ?')
    .get(jobId) as { status: string };
  assert.equal(reservation.status, 'held');

  const health = db
    .prepare('SELECT consecutive_errors FROM source_health WHERE source_id = ?')
    .get('alpha') as { consecutive_errors: number };
  assert.equal(health.consecutive_errors, 1);

  const notifyRow = db
    .prepare("SELECT kind FROM notify_log WHERE kind = 'run_error'")
    .get() as { kind: string };
  assert.equal(notifyRow.kind, 'run_error');
});

test('runOnce: công tắc tắt giữa đặt lịch và chạy — việc dead, không gọi runner', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);
  setSwitch(db, 'alpha', 'collect', false, 'CPO', T0);

  let called = 0;
  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        called += 1;
        return { records: 10, costMicroUsd: 0 };
      },
      clock: () => T0,
      workerId: 'test-worker',
    },
    T0,
  );

  assert.equal(called, 0);
  assert.equal(result.runs[0]?.status, 'blocked');
  assert.deepEqual(result.runs[0]?.reasons, ['switch_off']);

  const job = db.prepare('SELECT status, last_error FROM job WHERE id = ?').get(jobId) as {
    status: string;
    last_error: string;
  };
  assert.equal(job.status, 'dead');
  assert.equal(job.last_error, 'gate:switch_off');
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM budget_reservation').get() as { n: number }).n,
    0,
  );
  const notifyRow = db
    .prepare("SELECT kind FROM notify_log WHERE kind = 'gate_blocked'")
    .get() as { kind: string };
  assert.equal(notifyRow.kind, 'gate_blocked');
});

test('runOnce: lỗi rồi thử lại cùng việc — không đụng UNIQUE giữ chỗ, dùng lại phần giữ chỗ cũ, chạy được lần hai', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);
  let n = 0;
  const runner = async (_s: string, o: { maxTotalChargeUsd: number }) => {
    n += 1;
    if (n === 1) throw new Error('lỗi mạng tạm thời');
    assert.ok(o.maxTotalChargeUsd > 0, 'lần thử lại vẫn được cấp hạn mức');
    return { records: 5, costMicroUsd: 120_000 };
  };
  await runOnce(db, cfg, { fetchRunner: runner, clock: () => T0, workerId: 'w' }, T0);
  const T1 = new Date(T0.getTime() + 2 * 60 * 1000); // sau backoff 1 phút
  const r2 = await runOnce(db, cfg, { fetchRunner: runner, clock: () => T1, workerId: 'w' }, T1);
  assert.equal(n, 2, 'runner được gọi lại');
  assert.equal(r2.runs[0]?.status, 'done');
  const res = db.prepare('SELECT count(*) AS c, max(status) AS s, max(actual_micro_usd) AS a FROM budget_reservation WHERE job_id = ?').get(jobId) as { c: number; s: string; a: number };
  assert.deepEqual(res, { c: 1, s: 'settled', a: 120_000 });
});
