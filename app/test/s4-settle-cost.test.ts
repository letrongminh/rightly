import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { settlePendingCosts } from '../src/jobs/settle-cost.ts';
import { createTempDb, seedSource } from './helpers.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');

function insertPendingRun(
  db: Db,
  input: {
    id: string;
    jobId: number | null;
    providerIds: string[];
    finishedAt?: string;
    costStatus?: 'pending' | 'settled';
  },
): void {
  db.prepare(
    `INSERT INTO source_run
       (id, source_id, owner_tenant_id, started_at, finished_at, fetched_count, valid_count,
        duplicate_count, cost_micro_usd, cost_status, actor_id, actor_build, error,
        job_id, provider_run_ids_json)
     VALUES (?, 'alpha', NULL, ?, ?, 1, 1, 0, NULL, ?, 'apify~demo', '1', NULL, ?, ?)`,
  ).run(
    input.id,
    T0.toISOString(),
    input.finishedAt ?? T0.toISOString(),
    input.costStatus ?? 'pending',
    input.jobId,
    JSON.stringify(input.providerIds),
  );
}

function insertJob(db: Db, id: number): void {
  db.prepare(
    `INSERT INTO job
       (id, kind, source_id, owner_tenant_id, payload_json, idem_key, status, priority,
        attempts, max_attempts, run_after, created_at, updated_at)
     VALUES (?, 'fetch', 'alpha', NULL, '{}', ?, 'done', 0, 1, 3, ?, ?, ?)`,
  ).run(id, `job-${id}`, T0.toISOString(), T0.toISOString(), T0.toISOString());
}

function insertHeldReservation(db: Db, jobId: number): void {
  insertJob(db, jobId);
  db.prepare(
    `INSERT INTO budget_reservation
       (job_id, source_id, owner_tenant_id, estimate_micro_usd, actual_micro_usd,
        status, day, created_at, settled_at, lease_token)
     VALUES (?, 'alpha', NULL, 1000000, NULL, 'held', '2026-12-04', ?, NULL, 'tok')`,
  ).run(jobId, T0.toISOString());
}

test('settle-cost: đọc lại chi phí thật → chốt source_run, khoản giữ chỗ, ghi cost_event + audit', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, { id: 'r1', jobId: 7, providerIds: ['ap-1', 'ap-2'] });
  insertHeldReservation(db, 7);

  const seen: string[] = [];
  const result = await settlePendingCosts(db, {
    now: T0,
    getRunCost: async (id) => {
      seen.push(id);
      return id === 'ap-1' ? 0.01 : 0.02;
    },
  });

  assert.deepEqual(seen, ['ap-1', 'ap-2']);
  assert.equal(result.checked, 1);
  assert.equal(result.settled, 1);
  assert.equal(result.stillPending, 0);
  assert.equal(result.totalMicroUsd, 30_000);

  const run = db
    .prepare('SELECT cost_micro_usd, cost_status FROM source_run WHERE id = ?')
    .get('r1') as { cost_micro_usd: number; cost_status: string };
  assert.deepEqual(run, { cost_micro_usd: 30_000, cost_status: 'settled' });

  const reservation = db
    .prepare('SELECT status, actual_micro_usd FROM budget_reservation WHERE job_id = ?')
    .get(7) as { status: string; actual_micro_usd: number };
  assert.deepEqual(reservation, { status: 'settled', actual_micro_usd: 30_000 });

  const cost = db
    .prepare('SELECT amount_micro_usd, run_id, settled FROM cost_event')
    .all() as { amount_micro_usd: number; run_id: string | null; settled: number }[];
  assert.deepEqual(cost, [{ amount_micro_usd: 30_000, run_id: 'r1', settled: 1 }]);

  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'cost_settled'").get() as {
      n: number;
    }).n,
    1,
  );
});

test('settle-cost: nhà cung cấp chưa chốt chi phí → giữ pending, không đoán, không chốt giữ chỗ', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, { id: 'r1', jobId: 7, providerIds: ['ap-1', 'ap-2'] });
  insertHeldReservation(db, 7);

  const result = await settlePendingCosts(db, {
    now: T0,
    getRunCost: async (id) => (id === 'ap-1' ? 0.01 : null),
  });

  assert.equal(result.settled, 0);
  assert.equal(result.stillPending, 1);
  assert.deepEqual(result.skipped, [
    { runId: 'r1', reason: 'nhà cung cấp chưa chốt chi phí' },
  ]);
  const run = db
    .prepare('SELECT cost_status FROM source_run WHERE id = ?')
    .get('r1') as { cost_status: string };
  assert.equal(run.cost_status, 'pending');
  const reservation = db
    .prepare('SELECT status FROM budget_reservation WHERE job_id = ?')
    .get(7) as { status: string };
  assert.equal(reservation.status, 'held');
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    0,
  );
});

test('settle-cost: lần chạy không có job_id hoặc mã nhà cung cấp → bỏ qua, giữ pending', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, { id: 'r1', jobId: null, providerIds: ['ap-1'] });
  insertPendingRun(db, { id: 'r2', jobId: 8, providerIds: [] });

  const result = await settlePendingCosts(db, {
    now: T0,
    getRunCost: async () => 0.01,
  });

  // Chỉ dòng có mã nhà cung cấp mới vào cửa sổ đọc chi phí; dòng không có mã
  // không chiếm chỗ trong LIMIT và vẫn pending cho sweep 24 giờ.
  assert.equal(result.checked, 1);
  assert.equal(result.settled, 0);
  assert.equal(result.stillPending, 1);
  assert.deepEqual(
    result.skipped.map((row) => row.reason),
    ['không có job_id'],
  );
  const still = db
    .prepare("SELECT count(*) AS n FROM source_run WHERE cost_status = 'pending'")
    .get() as { n: number };
  assert.equal(still.n, 2);
});

test('settle-cost: lần chạy xong quá lâu ngoài cửa sổ thì không xét', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, {
    id: 'old',
    jobId: 7,
    providerIds: ['ap-1'],
    finishedAt: '2026-11-01T00:00:00.000Z',
  });
  const result = await settlePendingCosts(db, {
    now: T0,
    lookbackDays: 7,
    getRunCost: async () => 0.01,
  });
  assert.equal(result.checked, 0);
  assert.equal(result.settled, 0);
});
