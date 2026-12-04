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
import { checkGates } from '../src/worker/gates.ts';
import { runOnce } from '../src/worker/run.ts';
import { syncSources } from '../src/worker/sync.ts';
import { insertCostEvent } from '../src/db/repo.ts';
import { FetchError } from '../src/jobs/fetch.ts';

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
  const calls: { sourceId: string; maxTotalChargeUsd: number | null }[] = [];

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
  assert.match(summary.text, /đã chi \$0\.0000, đang giữ chỗ \$0\.0000/);
  assert.match(summary.text, /tháng đã chi \$0\.0000, đang giữ chỗ \$0\.0000/);
});

test('runOnce: lỗi chắc chắn không mất tiền — việc về hàng với lùi, trả khoản giữ chỗ, sức khoẻ tăng lỗi', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);

  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new FetchError('boom', { billable: false });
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
  assert.equal(reservation.status, 'released', 'không thể mất tiền thì trả lại khoản giữ chỗ');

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
  setSwitch(db, 'alpha', 'collect', false, 'CPO', T0, cfg);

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
  const runner = async (_s: string, o: { maxTotalChargeUsd: number | null }) => {
    n += 1;
    if (n === 1) throw new FetchError('lỗi mạng tạm thời', { billable: false });
    assert.ok(
      o.maxTotalChargeUsd !== null && o.maxTotalChargeUsd > 0,
      'lần thử lại vẫn được cấp hạn mức',
    );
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

test('runOnce: nguồn miễn phí — runner nhận maxTotalChargeUsd null', async (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveSource(db, 'epsilon', T0);
  enableCollect(db, 'epsilon', T0);
  const cfg = workerConfig();
  enqueue(db, { kind: 'fetch', sourceId: 'epsilon', idemKey: 'fetch:epsilon:2026-12-04' }, T0);

  let seen: number | null | undefined;
  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async (_sourceId, options) => {
        seen = options.maxTotalChargeUsd;
        return { records: 3, costMicroUsd: 0 };
      },
      clock: () => T0,
      workerId: 'test-worker',
    },
    T0,
  );
  assert.equal(seen, null);
  assert.equal(result.runs[0]?.status, 'done');
});

test('runOnce: việc bị cổng chặn khi thử lại — khoản giữ chỗ cũ được trả lại', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);

  await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new FetchError('lỗi lần đầu', { billable: false });
      },
      clock: () => T0,
      workerId: 'w',
    },
    T0,
  );
  const held = db.prepare('SELECT status FROM budget_reservation WHERE job_id = ?').get(jobId) as {
    status: string;
  };
  assert.equal(held.status, 'released');

  setSwitch(db, 'alpha', 'collect', false, 'CPO', T0, cfg);
  const T1 = new Date(T0.getTime() + 2 * 60 * 1000);
  await runOnce(db, cfg, { fetchRunner: async () => ({ records: 1, costMicroUsd: 0 }), clock: () => T1, workerId: 'w' }, T1);

  const job = db.prepare('SELECT status FROM job WHERE id = ?').get(jobId) as { status: string };
  assert.equal(job.status, 'dead');
  const released = db
    .prepare('SELECT status FROM budget_reservation WHERE job_id = ?')
    .get(jobId) as { status: string };
  assert.equal(released.status, 'released');
});

test('runOnce: việc bị ngân sách chặn khi thử lại — khoản giữ chỗ cũ được trả lại', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);

  await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new FetchError('lỗi lần đầu', { billable: false });
      },
      clock: () => T0,
      workerId: 'w',
    },
    T0,
  );

  // Khoản giữ chỗ cũ là của NGÀY TRƯỚC và tháng này đã gần hết trần: lần thử
  // lại không được cộng lại khoản giữ chỗ cũ (khác ngày) nên rơi vào nhánh ngân sách.
  db.prepare('UPDATE budget_reservation SET day = ?, estimate_micro_usd = ? WHERE job_id = ?').run(
    '2026-12-03',
    400_000,
    jobId,
  );
  insertCostEvent(db, {
    ts: '2026-12-03T00:00:00.000Z',
    sourceId: 'alpha',
    kind: 'acquire',
    amountMicroUsd: 9_500_000,
  });
  // Lần chạy gần nhất đã chốt tốn trọn trần ngày: ước tính = min(1M, capDay) = 1M,
  // lớn hơn phần còn lại 0,5M → nhánh ngân sách.
  db.prepare(
    `UPDATE source_run SET cost_micro_usd = 1000000, cost_status = 'settled' WHERE source_id = 'alpha'`,
  ).run();

  const T1 = new Date(T0.getTime() + 2 * 60 * 1000);
  const result = await runOnce(
    db,
    cfg,
    { fetchRunner: async () => ({ records: 1, costMicroUsd: 0 }), clock: () => T1, workerId: 'w' },
    T1,
  );
  assert.equal(result.runs[0]?.status, 'budget');
  const released = db
    .prepare('SELECT status FROM budget_reservation WHERE job_id = ?')
    .get(jobId) as { status: string };
  assert.equal(released.status, 'released');
});

test('runOnce: tự tạm dừng → gửi thông báo source_paused', async (t) => {
  const { db } = setup(t);
  const cfg = workerConfig({ autoPause: { consecutiveErrors: 1 } });
  fetchJob(db);

  await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new Error('boom');
      },
      clock: () => T0,
      workerId: 'w',
    },
    T0,
  );

  const row = db
    .prepare("SELECT text FROM notify_log WHERE kind = 'source_paused'")
    .get() as { text: string } | undefined;
  assert.ok(row, 'phải có thông báo source_paused');
  assert.match(row.text, /tự tạm dừng: error_streak/);
});

test('runOnce: lần thử cuối thất bại → job_dead, không báo "sẽ thử lại"', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = enqueue(
    db,
    { kind: 'fetch', sourceId: 'alpha', idemKey: 'fetch:alpha:2026-12-04', maxAttempts: 1 },
    T0,
  ).id;

  await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new FetchError('boom', { billable: false });
      },
      clock: () => T0,
      workerId: 'w',
    },
    T0,
  );

  const job = db.prepare('SELECT status FROM job WHERE id = ?').get(jobId) as { status: string };
  assert.equal(job.status, 'dead');
  const dead = db
    .prepare("SELECT text FROM notify_log WHERE kind = 'job_dead'")
    .get() as { text: string } | undefined;
  assert.ok(dead, 'phải có thông báo job_dead');
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM notify_log WHERE kind = 'run_error'").get() as { n: number })
      .n,
    0,
    'việc đã dead thì không báo sẽ thử lại',
  );
  const reservation = db
    .prepare('SELECT status FROM budget_reservation WHERE job_id = ?')
    .get(jobId) as { status: string };
  assert.equal(reservation.status, 'released', 'lỗi chắc chắn không mất tiền → trả khoản giữ chỗ');
});

test('runOnce: mất hạn thuê giữa lúc chạy — vẫn settle + recordRun, không complete, báo lease_lost', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);

  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        db.prepare('UPDATE job SET lease_token = ? WHERE id = ?').run('stolen', jobId);
        await new Promise((resolve) => setTimeout(resolve, 25));
        return { records: 4, costMicroUsd: 50_000 };
      },
      clock: () => T0,
      workerId: 'w',
      heartbeatMs: 1,
    },
    T0,
  );

  assert.equal(result.runs[0]?.status, 'done');
  const job = db.prepare('SELECT status, lease_token FROM job WHERE id = ?').get(jobId) as {
    status: string;
    lease_token: string | null;
  };
  assert.equal(job.status, 'running');
  assert.equal(job.lease_token, 'stolen');
  const reservation = db
    .prepare('SELECT status, actual_micro_usd FROM budget_reservation WHERE job_id = ?')
    .get(jobId) as { status: string; actual_micro_usd: number };
  assert.equal(reservation.status, 'settled');
  assert.equal(reservation.actual_micro_usd, 50_000);
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM source_run WHERE source_id = ?').get('alpha') as { n: number }).n,
    1,
  );
  assert.ok(
    db.prepare("SELECT 1 AS found FROM notify_log WHERE kind = 'lease_lost'").get(),
    'phải báo lease_lost',
  );
});

test('runOnce: shouldStop dừng nhận việc kế tiếp, việc đang chạy vẫn trả về xong', async (t) => {
  const { db, cfg } = setup(t);
  const first = fetchJob(db);
  const second = enqueue(
    db,
    { kind: 'fetch', sourceId: 'alpha', idemKey: 'fetch:alpha:2026-12-04:r2' },
    T0,
  ).id;

  let calls = 0;
  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        calls += 1;
        return { records: 1, costMicroUsd: 0 };
      },
      clock: () => T0,
      workerId: 'w',
      shouldStop: () => calls >= 1,
    },
    T0,
  );

  assert.equal(calls, 1, 'không nhận việc kế sau tín hiệu dừng');
  assert.equal(result.runs.length, 1);
  const done = db.prepare('SELECT status FROM job WHERE id = ?').get(first) as { status: string };
  assert.equal(done.status, 'done');
  const queued = db.prepare('SELECT status FROM job WHERE id = ?').get(second) as { status: string };
  assert.equal(queued.status, 'queued', 'việc kế còn nguyên trong hàng');
});

test('cổng/runOnce: nguồn lạ trả unknown_source, không ghi gate_decision, việc thành dead', async (t) => {
  const { db, cfg } = setup(t);

  const gate = checkGates(db, 'ghost', cfg, T0, 'run');
  assert.deepEqual(gate, { allowed: false, reasons: ['unknown_source'] });
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM gate_decision').get() as { n: number }).n,
    0,
    'không được ghi gate_decision cho nguồn không có trong source (FK)',
  );

  const jobId = enqueue(db, { kind: 'fetch', sourceId: 'ghost', idemKey: 'fetch:ghost:2026-12-04' }, T0).id;
  const result = await runOnce(
    db,
    cfg,
    { fetchRunner: async () => ({ records: 0, costMicroUsd: 0 }), clock: () => T0, workerId: 'w' },
    T0,
  );
  assert.deepEqual(result.runs[0]?.reasons, ['unknown_source']);
  const job = db.prepare('SELECT status, last_error FROM job WHERE id = ?').get(jobId) as {
    status: string;
    last_error: string;
  };
  assert.equal(job.status, 'dead');
  assert.equal(job.last_error, 'gate:unknown_source');
});

test('runOnce: chi thật vượt khoản giữ chỗ → báo over_allowance, vẫn ghi đủ chi phí', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = fetchJob(db);

  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => ({ records: 1, costMicroUsd: 1_500_000 }),
      clock: () => T0,
      workerId: 'w',
    },
    T0,
  );

  assert.equal(result.runs[0]?.status, 'done');
  const cost = db.prepare('SELECT amount_micro_usd FROM cost_event').get() as {
    amount_micro_usd: number;
  };
  assert.equal(cost.amount_micro_usd, 1_500_000);
  const row = db
    .prepare("SELECT text FROM notify_log WHERE kind = 'over_allowance'")
    .get() as { text: string } | undefined;
  assert.ok(row, 'phải báo over_allowance');
  assert.match(row.text, /vượt khoản giữ chỗ/);
  assert.equal(
    (db.prepare('SELECT status FROM budget_reservation WHERE job_id = ?').get(jobId) as { status: string })
      .status,
    'settled',
  );
});

test('runOnce: việc không còn nguồn — dead và trả khoản giữ chỗ cũ', async (t) => {
  const { db, cfg } = setup(t);
  const jobId = enqueue(db, { kind: 'fetch', sourceId: null, idemKey: 'fetch:missing:1' }, T0).id;
  db.prepare(
    `INSERT INTO budget_reservation (job_id, source_id, estimate_micro_usd, status, day, created_at)
     VALUES (?, NULL, 100000, 'held', '2026-12-04', ?)`,
  ).run(jobId, T0.toISOString());

  const result = await runOnce(
    db,
    cfg,
    { fetchRunner: async () => ({ records: 0, costMicroUsd: 0 }), clock: () => T0, workerId: 'w' },
    T0,
  );

  assert.deepEqual(result.runs[0]?.reasons, ['missing_source']);
  const job = db.prepare('SELECT status, last_error FROM job WHERE id = ?').get(jobId) as {
    status: string;
    last_error: string;
  };
  assert.equal(job.status, 'dead');
  assert.equal(job.last_error, 'missing_source');
  const reservation = db
    .prepare('SELECT status FROM budget_reservation WHERE job_id = ?')
    .get(jobId) as { status: string };
  assert.equal(reservation.status, 'released');
});
