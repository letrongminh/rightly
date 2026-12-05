import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { ProviderCostError, settlePendingCosts } from '../src/jobs/settle-cost.ts';
import { insertCostEventOnce } from '../src/db/repo.ts';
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

test('settle-cost: lần chạy cũ vẫn được đọc lại — không còn cửa sổ 7 ngày', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, {
    id: 'old',
    jobId: 7,
    providerIds: ['ap-1'],
    finishedAt: '2026-11-01T00:00:00.000Z',
  });
  insertHeldReservation(db, 7);
  const result = await settlePendingCosts(db, {
    now: T0,
    getRunCost: async () => 0.01,
  });
  assert.equal(result.checked, 1);
  assert.equal(result.settled, 1);
  const run = db
    .prepare('SELECT cost_status FROM source_run WHERE id = ?')
    .get('old') as { cost_status: string };
  assert.equal(run.cost_status, 'settled');
});

test('settle-cost: thiếu token → giữ pending, không chốt mù, báo một lần', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, { id: 'r1', jobId: 7, providerIds: ['ap-1'] });
  insertHeldReservation(db, 7);
  const notes: { kind: string; dedupeKey: string }[] = [];

  const result = await settlePendingCosts(db, {
    now: T0,
    providerAvailable: false,
    getRunCost: async () => 0.01,
    notify: (input) => notes.push({ kind: input.kind, dedupeKey: input.dedupeKey }),
  });

  assert.equal(result.checked, 1);
  assert.equal(result.settled, 0);
  assert.equal(result.stillPending, 1);
  assert.equal(result.unknownSettled, 0);
  assert.deepEqual(notes, [
    { kind: 'settle_cost_failed', dedupeKey: 'settle_cost_failed:missing_token:2026-12-04' },
  ]);
  const reservation = db
    .prepare('SELECT status FROM budget_reservation WHERE job_id = ?')
    .get(7) as { status: string };
  assert.equal(reservation.status, 'held');
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    0,
  );
});

test('settle-cost: 401/HTTP lỗi → giữ pending, không chốt mù', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, { id: 'r1', jobId: 7, providerIds: ['ap-1'] });
  insertHeldReservation(db, 7);
  const noteKinds: string[] = [];

  const result = await settlePendingCosts(db, {
    now: T0,
    getRunCost: async () => {
      throw new ProviderCostError('http_401', 'Unauthorized');
    },
    notify: (input) => noteKinds.push(input.kind),
  });

  assert.equal(result.settled, 0);
  assert.equal(result.stillPending, 1);
  assert.deepEqual(noteKinds, ['settle_cost_failed']);
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    0,
  );
});

test('settle-cost: khoản giữ chỗ đã mất vẫn ghi cost_event một lần theo (nguồn, lần chạy)', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertPendingRun(db, { id: 'r1', jobId: 7, providerIds: ['ap-1'] });
  insertJob(db, 7); // không có budget_reservation `held`

  const first = await settlePendingCosts(db, {
    now: T0,
    getRunCost: async () => 0.51,
  });
  assert.equal(first.settled, 1);

  const cost = db
    .prepare('SELECT amount_micro_usd, run_id FROM cost_event')
    .all() as { amount_micro_usd: number; run_id: string }[];
  assert.deepEqual(cost, [{ amount_micro_usd: 510_000, run_id: 'r1' }]);

  // Nhập lại cùng lần chạy (import-data chạy sau) không nhân đôi dòng chi phí.
  // `origin` trùng dòng worker đã chốt ('worker') — 007 thêm origin vào khoá để
  // tách select khỏi compose, nên người ghi khác nhau phải dùng cùng origin.
  insertCostEventOnce(db, {
    ts: T0.toISOString(),
    runId: 'r1',
    sourceId: 'alpha',
    origin: 'worker',
    kind: 'acquire',
    unit: 'run',
    amountMicroUsd: 510_000,
  });
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    1,
  );
});

test('settle-cost: chốt mù 24 giờ chỉ cho khoản KHÔNG có mã nhà cung cấp', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertJob(db, 7);
  const oldAt = '2026-12-02T00:00:00.000Z';
  const insert = db.prepare(
    `INSERT INTO budget_reservation
       (job_id, source_id, owner_tenant_id, estimate_micro_usd, actual_micro_usd,
        status, day, created_at, settled_at, lease_token, run_id, provider_run_ids_json)
     VALUES (?, 'alpha', NULL, ?, NULL, 'held', '2026-12-02', ?, NULL, NULL, ?, ?)`,
  );
  insert.run(7, 1_000_000, oldAt, null, '[]');
  // Khoản có mã nhà cung cấp: KHÔNG được chốt mù, kể cả khi đã quá 24 giờ.
  insertJob(db, 8);
  insert.run(8, 2_000_000, oldAt, 'r8', JSON.stringify(['ap-8']));

  const result = await settlePendingCosts(db, {
    now: T0,
    providerAvailable: false,
    getRunCost: async () => 0.01,
  });

  assert.equal(result.unknownSettled, 1);
  assert.equal(result.unknownMicroUsd, 1_000_000);
  const rows = db
    .prepare('SELECT job_id, status, actual_micro_usd FROM budget_reservation ORDER BY job_id')
    .all() as { job_id: number; status: string; actual_micro_usd: number | null }[];
  assert.deepEqual(rows, [
    { job_id: 7, status: 'settled', actual_micro_usd: 1_000_000 },
    { job_id: 8, status: 'held', actual_micro_usd: null },
  ]);
});
