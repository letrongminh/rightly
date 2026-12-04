import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import {
  insertSourceRun,
  tempSourceDir,
  workerConfig,
} from './worker-helpers.ts';
import {
  budgetAlerts,
  releaseReservation,
  reserve,
  settle,
  spent,
  spendTotal,
} from '../src/worker/budget.ts';
import { enqueue } from '../src/db/queue.ts';
import { openDb } from '../src/db/connect.ts';
import { insertCostEvent } from '../src/db/repo.ts';
import { syncSources } from '../src/worker/sync.ts';
import { retryDeadJob } from '../src/worker/admin.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const YESTERDAY = new Date(T0.getTime() - 24 * 60 * 60 * 1000);

function job(db: ReturnType<typeof createTempDb>['db'], key: string, now: Date): { id: number } {
  return enqueue(db, { kind: 'fetch', sourceId: 'alpha', idemKey: key }, now);
}

test('ngân sách: hai kết nối cùng file DB, chỉ một giữ chỗ lọt khi chỉ đủ một', (t) => {
  const { db, path } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  const second = openDb(path, { busyTimeoutMs: 500 });
  t.after(() => second.close());

  const firstJob = job(db, 'fetch:alpha:1', T0);
  const secondJob = job(second, 'fetch:alpha:2', T0);

  const first = reserve(db, firstJob, 'alpha', cfg, T0);
  const other = reserve(second, secondJob, 'alpha', cfg, T0);

  assert.equal(
    [first.ok, other.ok].filter(Boolean).length,
    1,
    'kết nối thứ hai phải thấy khoản giữ chỗ của kết nối thứ nhất',
  );
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.maxTotalChargeUsd, 1);
  assert.equal(first.allowanceMicroUsd, 1_000_000);
  assert.equal(other.ok, false);
  if (other.ok) return;
  assert.equal(other.reason, 'budget');
  assert.equal(other.remainingMicroUsd, 0);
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
  const before = spent(db, { sourceId: 'alpha', now });
  assert.deepEqual(before, {
    day: { settledMicroUsd: 0, heldMicroUsd: 0 },
    month: { settledMicroUsd: 0, heldMicroUsd: 0 },
  });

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

test('ngân sách: settle null giữ khoản giữ chỗ, spent tách đã chốt và đang giữ', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:1', T0);

  const reserved = reserve(db, item, 'alpha', cfg, T0);
  assert.equal(reserved.ok, true);
  if (!reserved.ok) return;

  const held = spent(db, { sourceId: 'alpha', now: T0 }).day;
  assert.deepEqual(held, { settledMicroUsd: 0, heldMicroUsd: 1_000_000 });
  assert.equal(spendTotal(held), 1_000_000);

  const result = settle(db, item.id, null, T0);
  assert.equal(result.status, 'held');
  const row = db
    .prepare('SELECT status, actual_micro_usd FROM budget_reservation WHERE job_id = ?')
    .get(item.id) as { status: string; actual_micro_usd: number | null };
  assert.equal(row.status, 'held');
  assert.equal(row.actual_micro_usd, null);
  assert.deepEqual(spent(db, { sourceId: 'alpha', now: T0 }).day, {
    settledMicroUsd: 0,
    heldMicroUsd: 1_000_000,
  });
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    0,
  );
});

test('ngân sách: chốt chi phí thật chuyển từ giữ chỗ sang đã chốt', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:1', T0);
  assert.equal(reserve(db, item, 'alpha', cfg, T0).ok, true);

  const result = settle(db, item.id, 200_000, T0);
  assert.equal(result.status, 'settled');
  if (result.status !== 'settled') return;
  assert.equal(result.overAllowance, false);
  assert.deepEqual(spent(db, { sourceId: 'alpha', now: T0 }).day, {
    settledMicroUsd: 200_000,
    heldMicroUsd: 0,
  });
});

test('ngân sách: chi thật vượt khoản giữ chỗ vẫn ghi đủ, trả cờ overAllowance', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:1', T0);
  const reserved = reserve(db, item, 'alpha', cfg, T0);
  assert.equal(reserved.ok, true);

  const result = settle(db, item.id, 1_200_000, T0);
  assert.equal(result.status, 'settled');
  if (result.status !== 'settled') return;
  assert.equal(result.amountMicroUsd, 1_200_000);
  assert.equal(result.overAllowance, true);
  const cost = db.prepare('SELECT amount_micro_usd FROM cost_event').get() as {
    amount_micro_usd: number;
  };
  assert.equal(cost.amount_micro_usd, 1_200_000);
});

test('ngân sách: trả khoản giữ chỗ khi việc không thể phát sinh chi phí', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:1', T0);
  assert.equal(reserve(db, item, 'alpha', cfg, T0).ok, true);

  assert.equal(releaseReservation(db, item.id, T0), true);
  const row = db.prepare('SELECT status FROM budget_reservation WHERE job_id = ?').get(item.id) as {
    status: string;
  };
  assert.equal(row.status, 'released');
  assert.deepEqual(spent(db, { sourceId: 'alpha', now: T0 }).day, {
    settledMicroUsd: 0,
    heldMicroUsd: 0,
  });
  assert.equal(releaseReservation(db, item.id, T0), false, 'đã trả rồi thì không trả lại');
});

test('ngân sách: ước tính = min(chi phí chốt gần nhất, capDay) — không khoá chết', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t, (sources) => {
    const alpha = sources.find((source) => source.file === 'alpha.json');
    if (!alpha) throw new Error('thiếu fixture alpha');
    const data = structuredClone(alpha.data) as {
      id: string;
      spec: Record<string, unknown>;
    };
    data.id = 'omega';
    data.spec.id = 's-omega';
    data.spec.name = 'Nguồn thử omega';
    data.spec.capDay = 0.5;
    data.spec.capMonth = 10;
    sources.push({ file: 'omega.json', data: data as unknown as Record<string, unknown> });
  });
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  // Lần chạy hôm qua tốn $1, trần ngày của nguồn là $0,5: ước tính cũ $1 > $0,5
  // sẽ chặn vĩnh viễn; ước tính mới = min($1, $0,5) = $0,5 nên hôm nay chạy được.
  insertSourceRun(db, 'omega', 10, YESTERDAY, { costMicroUsd: 1_000_000 });

  const item = enqueue(db, { kind: 'fetch', sourceId: 'omega', idemKey: 'fetch:omega:1' }, T0);
  const result = reserve(db, item, 'omega', cfg, T0);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.estimateMicroUsd, 500_000);
  assert.equal(result.allowanceMicroUsd, 500_000);
});

test('ngân sách: nguồn trả tiền còn 0 hạn mức thì chặn (không chạy với hạn mức 0)', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  // Đã tiêu hết trần ngày $1 của alpha; lần chạy đã chốt gần nhất là $0 nên
  // ước tính bằng 0 — nếu không có luật "trả tiền phải còn hạn mức > 0" thì
  // việc vẫn lọt với hạn mức 0 (lỗi cũ).
  insertCostEvent(db, {
    ts: T0.toISOString(),
    sourceId: 'alpha',
    kind: 'acquire',
    amountMicroUsd: 1_000_000,
  });
  insertSourceRun(db, 'alpha', 10, YESTERDAY, { costMicroUsd: 0 });

  const result = reserve(db, job(db, 'fetch:alpha:1', T0), 'alpha', cfg, T0);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.reason, 'budget');
});

test('ngân sách: cảnh báo 80% cho nguồn và hệ thống, tính cả giữ chỗ', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig({ alertAtPct: 80 });

  insertCostEvent(db, { ts: T0.toISOString(), kind: 'acquire', amountMicroUsd: 800_000 });
  insertCostEvent(db, {
    ts: T0.toISOString(),
    sourceId: 'alpha',
    kind: 'acquire',
    amountMicroUsd: 600_000,
  });
  // Một khoản đang giữ chỗ của alpha: $0,2 nữa → tổng $0,8 = 80% trần ngày.
  db.prepare(
    `INSERT INTO job (kind, source_id, payload_json, idem_key, status, run_after, created_at, updated_at)
     VALUES ('fetch', 'alpha', '{}', 'fetch:alpha:held', 'queued', ?, ?, ?)`,
  ).run(T0.toISOString(), T0.toISOString(), T0.toISOString());
  const heldJob = db.prepare("SELECT id FROM job WHERE idem_key = 'fetch:alpha:held'").get() as {
    id: number;
  };
  db.prepare(
    `INSERT INTO budget_reservation (job_id, source_id, estimate_micro_usd, status, day, created_at)
     VALUES (?, 'alpha', 200_000, 'held', '2026-12-04', ?)`,
  ).run(heldJob.id, T0.toISOString());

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
  assert.equal(sourceDay?.settledMicroUsd, 600_000);
  assert.equal(sourceDay?.heldMicroUsd, 200_000);
  assert.equal(sourceDay?.totalMicroUsd, 800_000);
});

test('ngân sách: nguồn miễn phí (cap 0) được cấp 0, maxTotalChargeUsd null, vẫn qua', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = enqueue(db, { kind: 'fetch', sourceId: 'epsilon', idemKey: 'fetch:epsilon:1' }, T0);

  const result = reserve(db, item, 'epsilon', cfg, T0);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.free, true);
  assert.equal(result.allowanceMicroUsd, 0);
  assert.equal(result.maxTotalChargeUsd, null);
});

function sourceWith(
  t: Parameters<typeof tempSourceDir>[0],
  id: string,
  patch: (spec: Record<string, unknown>) => void,
): string {
  return tempSourceDir(t, (sources) => {
    const alpha = sources.find((source) => source.file === 'alpha.json');
    if (!alpha) throw new Error('thiếu fixture alpha');
    const data = structuredClone(alpha.data) as {
      id: string;
      spec: Record<string, unknown>;
    };
    data.id = id;
    data.spec.id = `s-${id}`;
    data.spec.name = `Nguồn thử ${id}`;
    patch(data.spec);
    sources.push({ file: `${id}.json`, data: data as unknown as Record<string, unknown> });
  });
}

test('ngân sách: actor Apify không trần ngày/tháng bị chặn budget_no_cap, không tạo giữ chỗ', (t) => {
  const { db } = createTempDb(t);
  const dir = sourceWith(t, 'apifyfree', (spec) => {
    spec.connector = 'apify_actor';
    spec.capDay = 0;
    spec.capMonth = 0;
  });
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = enqueue(db, { kind: 'fetch', sourceId: 'apifyfree', idemKey: 'fetch:apifyfree:1' }, T0);

  const result = reserve(db, item, 'apifyfree', cfg, T0);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.reason, 'budget_no_cap', 'actor Apify không trần không bao giờ chạy trần mở');
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM budget_reservation').get() as { n: number }).n,
    0,
    'bị chặn trước khi giữ chỗ',
  );
});

test('ngân sách: nguồn trả tiền chỉ có trần tháng → ước tính = min(chi phí chốt gần nhất ?? capMonth, capMonth)', (t) => {
  const { db } = createTempDb(t);
  const dir = sourceWith(t, 'monthly', (spec) => {
    spec.connector = 'http_json';
    spec.capDay = 0;
    spec.capMonth = 1;
  });
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  const first = enqueue(db, { kind: 'fetch', sourceId: 'monthly', idemKey: 'fetch:monthly:1' }, T0);
  const reserved = reserve(db, first, 'monthly', cfg, T0);
  assert.equal(reserved.ok, true);
  if (!reserved.ok) return;
  assert.equal(reserved.estimateMicroUsd, 1_000_000, 'chưa có lần chốt → ước tính bằng capMonth');
  assert.equal(reserved.allowanceMicroUsd, 1_000_000);
  settle(db, first.id, 0, T0);

  insertSourceRun(db, 'monthly', 5, YESTERDAY, { costMicroUsd: 500_000 });
  const second = enqueue(db, { kind: 'fetch', sourceId: 'monthly', idemKey: 'fetch:monthly:2' }, T0);
  const again = reserve(db, second, 'monthly', cfg, T0);
  assert.equal(again.ok, true);
  if (!again.ok) return;
  assert.equal(again.estimateMicroUsd, 500_000, 'có lần chốt → ước tính bằng chi phí chốt gần nhất');
});

test('ngân sách: thử lại việc sau lỗi có thể bị thu tiền KHÔNG cộng trả khoản giữ chỗ cũ', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:billable', T0);

  const first = reserve(db, item, 'alpha', cfg, T0);
  assert.equal(first.ok, true);
  // Chi phí chưa rõ: giữ `held` (đã tiêu hết hạn mức) và gắn danh tính lần chạy.
  assert.deepEqual(settle(db, item.id, null, T0, null, { runId: 'r1', providerRunIds: ['ap-1'] }), {
    status: 'held',
  });

  const again = reserve(db, item, 'alpha', cfg, T0);
  assert.equal(again.ok, true, 'dùng lại đúng khoản đang giữ cho lần thử lại');
  if (!again.ok) return;
  assert.equal(again.allowanceMicroUsd, 1_000_000, 'không cấp thêm hạn mức ngoài khoản đã giữ');
  assert.equal(again.maxTotalChargeUsd, 1);
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM budget_reservation').get() as { n: number }).n,
    1,
  );
  const daySpend = spent(db, { sourceId: 'alpha', now: T0 }).day;
  assert.equal(spendTotal(daySpend), 1_000_000, 'tổng đang giữ vẫn là một hạn mức, không nhân đôi');
});

test('thử lại việc chết do billable_unknown: chỉ người thật, giữ khoản giữ chỗ, ghi audit', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:retry', T0);
  const reserved = reserve(db, item, 'alpha', cfg, T0);
  assert.equal(reserved.ok, true);
  settle(db, item.id, null, T0, null, { runId: 'r1', providerRunIds: ['ap-1'] });
  db.prepare(
    `UPDATE job SET status = 'dead', last_error = 'billable_unknown', attempts = 3 WHERE id = ?`,
  ).run(item.id);

  assert.throws(() => retryDeadJob(db, item.id, 'Claude', T0, cfg), /agent|người/i);

  const result = retryDeadJob(db, item.id, 'CPO', T0, cfg);
  assert.equal(result.jobId, item.id);
  const jobRow = db
    .prepare('SELECT status, attempts, last_error, lease_token FROM job WHERE id = ?')
    .get(item.id) as {
    status: string;
    attempts: number;
    last_error: string | null;
    lease_token: string | null;
  };
  assert.deepEqual(jobRow, {
    status: 'queued',
    attempts: 0,
    last_error: null,
    lease_token: null,
  });

  // Khoản giữ chỗ của lần thử trước vẫn còn: settle-cost đối chiếu đúng lần chạy.
  const reservation = db
    .prepare('SELECT status, run_id FROM budget_reservation WHERE job_id = ?')
    .get(item.id) as { status: string; run_id: string | null };
  assert.deepEqual(reservation, { status: 'held', run_id: 'r1' });

  const audit = db
    .prepare("SELECT actor, action FROM audit_log WHERE action = 'job_retry' ORDER BY id DESC LIMIT 1")
    .get() as { actor: string; action: string } | undefined;
  assert.deepEqual(audit, { actor: 'CPO', action: 'job_retry' });
});

test('ngân sách: giữ chỗ gắn lease_token; worker mất hạn thuê không chốt/trả khoản đã bị nhận lại', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  const item = job(db, 'fetch:alpha:token', T0);

  const reserved = reserve(db, { id: item.id, lease_token: 'lease-old' }, 'alpha', cfg, T0);
  assert.equal(reserved.ok, true);
  const stored = db
    .prepare('SELECT lease_token FROM budget_reservation WHERE job_id = ?')
    .get(item.id) as { lease_token: string | null };
  assert.equal(stored.lease_token, 'lease-old', 'reserve lưu token của lần nhận việc');

  // Worker khác nhận lại việc và giữ chỗ lại với token mới.
  const retaken = reserve(db, { id: item.id, lease_token: 'lease-new' }, 'alpha', cfg, T0);
  assert.equal(retaken.ok, true);

  assert.deepEqual(settle(db, item.id, 50_000, T0, 'lease-old'), { status: 'stale' });
  assert.equal(releaseReservation(db, item.id, T0, 'lease-old'), false);
  const held = db
    .prepare('SELECT status, actual_micro_usd FROM budget_reservation WHERE job_id = ?')
    .get(item.id) as { status: string; actual_micro_usd: number | null };
  assert.equal(held.status, 'held');
  assert.equal(held.actual_micro_usd, null);
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    0,
    'không ghi chi phí khi token cũ',
  );

  const settled = settle(db, item.id, 50_000, T0, 'lease-new');
  assert.equal(settled.status, 'settled');

  // Trả khoản giữ chỗ cũng phải khớp token.
  const other = job(db, 'fetch:alpha:token2', T0);
  db.prepare(
    `INSERT INTO budget_reservation (job_id, source_id, estimate_micro_usd, status, day, created_at, lease_token)
     VALUES (?, 'alpha', 100000, 'held', '2026-12-04', ?, 'lease-new')`,
  ).run(other.id, T0.toISOString());
  assert.equal(releaseReservation(db, other.id, T0, 'lease-old'), false);
  assert.equal(
    (db.prepare('SELECT status FROM budget_reservation WHERE job_id = ?').get(other.id) as { status: string }).status,
    'held',
  );
  assert.equal(releaseReservation(db, other.id, T0, 'lease-new'), true);
});
