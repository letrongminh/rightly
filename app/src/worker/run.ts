import type { Db } from '../db/connect.ts';
import type { Job } from '../db/queue.ts';
import { claim, complete, fail, heartbeat } from '../db/queue.ts';
import { budgetAlerts, reserve, settle, spent } from './budget.ts';
import type { WorkerConfig } from './config.ts';
import { checkGates } from './gates.ts';
import { recordRun } from './health.ts';
import { beat } from './lock.ts';
import { notify } from './notify.ts';
import { vnDay, vnMonth } from './time.ts';

export interface FetchRunnerResult {
  records: number;
  costMicroUsd: number | null;
}

export interface FetchRunnerOptions {
  maxTotalChargeUsd: number;
}

export interface RunDeps {
  fetchRunner: (sourceId: string, options: FetchRunnerOptions) => Promise<FetchRunnerResult>;
  /** Đồng hồ cho nhịp sống; test truyền mốc cố định. */
  clock?: () => Date;
  workerId?: string;
  heartbeatMs?: number;
  log?: (message: string) => void;
}

export interface RunOutcome {
  sourceId: string;
  status: 'done' | 'error' | 'blocked' | 'budget';
  records: number;
  costMicroUsd: number | null;
  reasons?: string[];
}

export interface RunOnceResult {
  runs: RunOutcome[];
  summarySent: boolean;
}

const DEFAULT_HEARTBEAT_MS = 60_000;
const MAX_JOBS_PER_CALL = 1000;

function markDead(db: Db, job: Job, reason: string, now: Date): void {
  db.prepare(
    `UPDATE job
        SET status = 'dead', last_error = ?, updated_at = ?, finished_at = ?,
            lease_token = NULL, locked_until = NULL, locked_by = NULL
      WHERE id = ? AND status = 'running' AND lease_token = ?`,
  ).run(reason.slice(0, 2000), now.toISOString(), now.toISOString(), job.id, job.lease_token ?? '');
}

function safeNotify(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  input: { kind: string; dedupeKey: string; text: string },
  now: Date,
): boolean {
  try {
    return notify(db, cfg, input, now).sent;
  } catch (error) {
    deps.log?.(`notify bỏ qua: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

/**
 * Một vòng nhận việc `fetch`: claim → cổng lại → giữ chỗ ngân sách → nhịp sống
 * trong lúc chạy → settle → ghi sức khoẻ → xong. Lỗi runner thì trả việc về
 * hàng với lùi dần; cổng/ngân sách chặn thì việc thành `dead` kèm lý do.
 */
export async function runOnce(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  now: Date,
): Promise<RunOnceResult> {
  const workerId = deps.workerId ?? 'worker';
  const clock = deps.clock ?? (() => now);
  const heartbeatMs = deps.heartbeatMs ?? DEFAULT_HEARTBEAT_MS;
  const runs: RunOutcome[] = [];

  for (let i = 0; i < MAX_JOBS_PER_CALL; i += 1) {
    const tick = clock(); // giờ mới mỗi vòng: lượt chạy dài không dùng mốc cũ cho hạn thuê, cổng, ngân sách
    const job = claim(db, { workerId, kinds: ['fetch'] }, tick);
    if (!job) break;
    const leaseToken = job.lease_token;
    if (!leaseToken) throw new Error(`Việc ${job.id} không có lease_token sau khi claim`);
    const sourceId = job.source_id;
    if (!sourceId) {
      markDead(db, job, 'missing_source', clock());
      runs.push({ sourceId: '(không rõ)', status: 'blocked', records: 0, costMicroUsd: null, reasons: ['missing_source'] });
      continue;
    }

    const gate = checkGates(db, sourceId, cfg, tick, 'run');
    if (!gate.allowed) {
      const reason = `gate:${gate.reasons.join(',')}`;
      markDead(db, job, reason, clock());
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'gate_blocked',
          dedupeKey: `gate:${sourceId}:${gate.reasons.join(',')}:${vnDay(clock(), cfg.timezone)}`,
          text: `Nguồn ${sourceId} bị cổng chặn khi chạy: ${gate.reasons.join(', ')}`,
        },
        clock(),
      );
      runs.push({ sourceId, status: 'blocked', records: 0, costMicroUsd: null, reasons: gate.reasons });
      continue;
    }

    const reservation = reserve(db, job, sourceId, cfg, tick);
    if (!reservation.ok) {
      markDead(db, job, 'budget', clock());
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'budget_blocked',
          dedupeKey: `budget_blocked:${sourceId}:${vnDay(clock(), cfg.timezone)}`,
          text: `Nguồn ${sourceId} không chạy: hết ngân sách`,
        },
        clock(),
      );
      runs.push({ sourceId, status: 'budget', records: 0, costMicroUsd: null, reasons: ['budget'] });
      continue;
    }

    const timer = setInterval(() => {
      const at = clock();
      heartbeat(db, job.id, leaseToken, at);
      beat(db, workerId, at);
    }, heartbeatMs);
    timer.unref();

    let fetched: FetchRunnerResult;
    try {
      fetched = await deps.fetchRunner(sourceId, {
        maxTotalChargeUsd: reservation.maxTotalChargeUsd,
      });
    } catch (error) {
      clearInterval(timer);
      const message = error instanceof Error ? error.message : String(error);
      settle(db, job.id, null, clock());
      recordRun(db, sourceId, { ok: false, records: 0, error: message }, clock(), cfg);
      fail(db, job.id, leaseToken, error, clock());
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'run_error',
          dedupeKey: `run_error:${sourceId}:${vnDay(clock(), cfg.timezone)}`,
          text: `Nguồn ${sourceId} lỗi lần ${job.attempts}; hàng việc sẽ thử lại`,
        },
        clock(),
      );
      runs.push({ sourceId, status: 'error', records: 0, costMicroUsd: null });
      continue;
    }
    clearInterval(timer);

    const finishedAt = clock();
    settle(db, job.id, fetched.costMicroUsd, finishedAt);
    recordRun(
      db,
      sourceId,
      { ok: true, records: fetched.records, costMicroUsd: fetched.costMicroUsd },
      finishedAt,
      cfg,
    );
    // TODO(S4): sau `fetch` đặt tiếp `records` trong CÙNG giao dịch với complete.
    complete(db, job.id, leaseToken, [], finishedAt);
    runs.push({
      sourceId,
      status: 'done',
      records: fetched.records,
      costMicroUsd: fetched.costMicroUsd,
    });
  }

  if (runs.length === 0) return { runs, summarySent: false };

  const at = clock();
  const day = vnDay(at, cfg.timezone);
  const records = runs.reduce((sum, run) => sum + run.records, 0);
  const systemSpend = spent(db, { sourceId: null, now: at, timeZone: cfg.timezone });
  const summarySent = safeNotify(
    db,
    cfg,
    deps,
    {
      kind: 'daily_summary',
      dedupeKey: `daily_summary:${day}`,
      text:
        `Tóm tắt ${day}: ${runs.length} lượt chạy, ${records} bản ghi, ` +
        `chi phí ngày $${(systemSpend.dayMicroUsd / 1_000_000).toFixed(4)}, ` +
        `tháng $${(systemSpend.monthMicroUsd / 1_000_000).toFixed(4)}`,
    },
    at,
  );

  for (const alert of budgetAlerts(db, cfg, at)) {
    const periodKey = alert.period === 'day' ? day : vnMonth(at, cfg.timezone);
    const label = alert.sourceId ? `Nguồn ${alert.sourceId}` : 'Toàn hệ thống';
    safeNotify(
      db,
      cfg,
      deps,
      {
        kind: 'budget_alert',
        dedupeKey: `budget:${alert.scope}:${alert.sourceId ?? 'system'}:${alert.period}:${periodKey}`,
        text: `${label} đã dùng ${alert.pct.toFixed(0)}% trần ${alert.period === 'day' ? 'ngày' : 'tháng'}`,
      },
      at,
    );
  }

  return { runs, summarySent };
}
