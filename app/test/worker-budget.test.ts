import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import { tempSourceDir, workerConfig } from './worker-helpers.ts';
import { budgetAlerts, reserve, settle, spent } from '../src/worker/budget.ts';
import { enqueue } from '../src/db/queue.ts';
import { insertCostEvent } from '../src/db/repo.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');

function job(db: ReturnType<typeof createTempDb>['db'], key: string, now: Date): { id: number } {
  return enqueue(db, { kind: 'fetch', sourceId: 'alpha', idemKey: key }, now);
}

test('ngân sách: hai lần giữ chỗ cùng lúc, chỉ một lần lọt khi chỉ đủ một', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  const first = reserve(db, job(db, 'fetch:alpha:1', T0), 'alpha', cfg, T0);
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.maxTotalChargeUsd, 1);
  assert.equal(first.allowanceMicroUsd, 1_000_000);

  const second = reserve(db, job(db, 'fetch:alpha:2', T0), 'alpha', cfg, T0);
  assert.equal(second.ok, false);
  if (second.ok) return;
  assert.equal(second.reason, 'budget');
  assert.equal(second.remainingMicroUsd, 0);
});

test('ngân sách: trần hệ thống chặn dù trần nguồn còn', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig({ systemCapDayUsd: 1 });

  insertCostEvent(db, { ts: T0.toISOString(), kind: 'acquire', amountMicroUsd: 600_000 });

  const result = reserve(db, job(db, 'fetch:alpha:1', T0), 'alpha', cfg, T0);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.reason, 'budget');
  assert.equal(result.remainingMicroUsd, 400_000);
});

test('ngân sách: ranh giới tháng theo giờ VN', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const now = new Date('2026-12-01T00:00:00.000Z'); // 07:00 ngày 01/12 VN

  // 23:59 ngày 30/11 VN = 16:59Z 30/11 → không tính vào tháng 12.
  insertCostEvent(db, {
    ts: '2026-11-30T16:59:00.000Z',
    sourceId: 'alpha',
    kind: 'acquire',
    amountMicroUsd: 10_000_000,
  });
  assert.deepEqual(spent(db, { sourceId: 'alpha', now }), { dayMicroUsd: 0, monthMicroUsd: 0 });

  const firstJob = job(db, 'fetch:alpha:1', now);
  const first = reserve(db, firstJob, 'alpha', cfg, now);
  assert.equal(first.ok, true);
  if (!first.ok) return;
  settle(db, firstJob.id, 0, now);

  // Chi phí đúng ngày 01/12 VN đã chạm trần tháng của nguồn.
  insertCostEvent(db, {
    ts: '2026-12-01T00:00:00.000Z',
    sourceId: 'alpha',
    kind: 'acquire',
    amountMicroUsd: 10_000_000,
  });
  const blocked = reserve(db, job(db, 'fetch:alpha:2', now), 'alpha', cfg, now);
  assert.equal(blocked.ok, false);
  if (blocked.ok) return;
  assert.equal(blocked.remainingMicroUsd, 0);
});

test('ngân sách: settle null giữ khoản giữ chỗ và vẫn tính là đã chi', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:1', T0);

  const reserved = reserve(db, item, 'alpha', cfg, T0);
  assert.equal(reserved.ok, true);
  if (!reserved.ok) return;
  assert.equal(spent(db, { sourceId: 'alpha', now: T0 }).dayMicroUsd, 1_000_000);

  const result = settle(db, item.id, null, T0);
  assert.equal(result.status, 'held');
  const row = db
    .prepare('SELECT status, actual_micro_usd FROM budget_reservation WHERE job_id = ?')
    .get(item.id) as { status: string; actual_micro_usd: number | null };
  assert.equal(row.status, 'held');
  assert.equal(row.actual_micro_usd, null);
  assert.equal(spent(db, { sourceId: 'alpha', now: T0 }).dayMicroUsd, 1_000_000);
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    0,
  );
});

test('ngân sách: cảnh báo 80% cho nguồn và hệ thống', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig({ alertAtPct: 80 });

  insertCostEvent(db, { ts: T0.toISOString(), kind: 'acquire', amountMicroUsd: 800_000 });
  insertCostEvent(db, {
    ts: T0.toISOString(),
    sourceId: 'alpha',
    kind: 'acquire',
    amountMicroUsd: 800_000,
  });

  const alerts = budgetAlerts(db, cfg, T0);
  const systemDay = alerts.find(
    (alert) => alert.scope === 'system' && alert.period === 'day',
  );
  const sourceDay = alerts.find(
    (alert) => alert.scope === 'source' && alert.sourceId === 'alpha' && alert.period === 'day',
  );
  assert.ok(systemDay, 'phải báo hệ thống ngày');
  assert.equal(systemDay?.pct, 80);
  assert.ok(sourceDay, 'phải báo nguồn ngày');
  assert.equal(sourceDay?.pct, 80);
});

test('ngân sách: nguồn miễn phí (cap 0) được cấp 0 và vẫn qua', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = enqueue(db, { kind: 'fetch', sourceId: 'epsilon', idemKey: 'fetch:epsilon:1' }, T0);

  const result = reserve(db, item, 'epsilon', cfg, T0);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.allowanceMicroUsd, 0);
  assert.equal(result.maxTotalChargeUsd, 0);
});
