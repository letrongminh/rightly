import type { Db } from '../db/connect.ts';
import type { Job } from '../db/queue.ts';
import { claim, complete, fail, heartbeat } from '../db/queue.ts';
import {
  budgetAlerts,
  releaseReservation,
  reserve,
  settle,
  spent,
} from './budget.ts';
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
  /** null = nguồn miễn phí: runner không gửi tham số trần cho nhà cung cấp. */
  maxTotalChargeUsd: number | null;
}

export interface RunDeps {
  fetchRunner: (sourceId: string, options: FetchRunnerOptions) => Promise<FetchRunnerResult>;
  /** Đồng hồ cho nhịp sống; test truyền mốc cố định. */
  clock?: () => Date;
  workerId?: string;
  /** Token chủ sở hữu worker (khớp dòng khoá) để gia hạn nhịp sống. */
  ownerToken?: string;
  heartbeatMs?: number;
  log?: (message: string) => void;
  /** Tín hiệu dừng: kiểm trước mỗi lần nhận việc kế tiếp, không cắt việc đang chạy. */
  shouldStop?: () => boolean;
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

function usd(micro: number): string {
  return `$${(micro / 1_000_000).toFixed(4)}`;
}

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

/** Thông báo tự tạm dừng: một lần cho mỗi nguồn mỗi ngày VN. */
function notifyPause(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  sourceId: string,
  reason: string,
  now: Date,
): void {
  safeNotify(
    db,
    cfg,
    deps,
    {
      kind: 'source_paused',
      dedupeKey: `source_paused:${sourceId}:${vnDay(now, cfg.timezone)}`,
      text: `Nguồn ${sourceId} tự tạm dừng: ${reason}`,
    },
    now,
  );
}

/**
 * Một vòng nhận việc `fetch`: claim → cổng lại → giữ chỗ ngân sách → nhịp sống
 * trong lúc chạy → settle → ghi sức khoẻ → xong. Lỗi runner thì trả việc về
 * hàng với lùi dần; cổng/ngân sách chặn thì việc thành `dead` kèm lý do và
 * khoản giữ chỗ cũ (nếu có) được trả lại vì chắc chắn không phát sinh chi phí.
 */
export async function runOnce(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  now: Date,
): Promise<RunOnceResult> {
  const workerId = deps.workerId ?? 'worker';
  const ownerToken = deps.ownerToken ?? workerId;
  const clock = deps.clock ?? (() => now);
  const heartbeatMs = deps.heartbeatMs ?? DEFAULT_HEARTBEAT_MS;
  const runs: RunOutcome[] = [];

  for (let i = 0; i < MAX_JOBS_PER_CALL; i += 1) {
    // Đã có tín hiệu dừng: không nhận việc mới; việc đang chạy đã trả về trước vòng này.
    if (deps.shouldStop?.()) break;
    const tick = clock(); // giờ mới mỗi vòng: lượt chạy dài không dùng mốc cũ cho hạn thuê, cổng, ngân sách
    const job = claim(db, { workerId, kinds: ['fetch'] }, tick);
    if (!job) break;
    const leaseToken = job.lease_token;
    if (!leaseToken) throw new Error(`Việc ${job.id} không có lease_token sau khi claim`);
    const sourceId = job.source_id;
    if (!sourceId) {
      releaseReservation(db, job.id, clock(), leaseToken);
      markDead(db, job, 'missing_source', clock());
      runs.push({ sourceId: '(không rõ)', status: 'blocked', records: 0, costMicroUsd: null, reasons: ['missing_source'] });
      continue;
    }

    const gate = checkGates(db, sourceId, cfg, tick, 'run');
    if (!gate.allowed) {
      const reason = `gate:${gate.reasons.join(',')}`;
      // Trả khoản giữ chỗ TRƯỚC khi xoá lease_token: hàm trả kiểm token của
      // khoản giữ chỗ hoặc (khi khoản cũ) việc đang running thuộc worker này.
      releaseReservation(db, job.id, clock(), leaseToken);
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
      releaseReservation(db, job.id, clock(), leaseToken);
      markDead(db, job, reservation.reason, clock());
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'budget_blocked',
          dedupeKey: `budget_blocked:${sourceId}:${reservation.reason}:${vnDay(clock(), cfg.timezone)}`,
          text:
            reservation.reason === 'budget_no_cap'
              ? `Nguồn ${sourceId} không chạy: actor Apify chưa đặt trần ngày/tháng`
              : `Nguồn ${sourceId} không chạy: hết ngân sách`,
        },
        clock(),
      );
      runs.push({
        sourceId,
        status: 'budget',
        records: 0,
        costMicroUsd: null,
        reasons: [reservation.reason],
      });
      continue;
    }

    // Mất hạn thuê giữa lúc chạy: vẫn chốt tiền (đã chi là thật) và ghi sức khoẻ,
    // nhưng KHÔNG complete việc (worker khác đã thu hồi) và báo người vận hành.
    let leaseLost = false;
    const timer = setInterval(() => {
      const at = clock();
      if (!heartbeat(db, job.id, leaseToken, at)) leaseLost = true;
      beat(db, workerId, at, ownerToken);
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
      settle(db, job.id, null, clock(), leaseToken);
      const health = recordRun(
        db,
        sourceId,
        { ok: false, records: 0, error: message },
        clock(),
        cfg,
      );
      if (health.pauseReason !== null) {
        notifyPause(db, cfg, deps, sourceId, health.pauseReason, clock());
      }
      if (leaseLost) {
        safeNotify(
          db,
          cfg,
          deps,
          {
            kind: 'lease_lost',
            dedupeKey: `lease_lost:${job.id}`,
            text: `Nguồn ${sourceId}: mất hạn thuê việc ${job.id} khi đang chạy lỗi`,
          },
          clock(),
        );
      } else {
        const failure = fail(db, job.id, leaseToken, error, clock());
        if (failure.status === 'dead') {
          safeNotify(
            db,
            cfg,
            deps,
            {
              kind: 'job_dead',
              dedupeKey: `job_dead:${job.id}`,
              text: `Nguồn ${sourceId}: việc ${job.id} thất bại sau ${job.attempts} lần, không thử lại`,
            },
            clock(),
          );
        } else {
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
        }
      }
      runs.push({ sourceId, status: 'error', records: 0, costMicroUsd: null });
      continue;
    }
    clearInterval(timer);

    const finishedAt = clock();
    const settled = settle(db, job.id, fetched.costMicroUsd, finishedAt, leaseToken);
    if (settled.status === 'settled' && settled.overAllowance) {
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'over_allowance',
          dedupeKey: `over_allowance:${sourceId}:${vnDay(finishedAt, cfg.timezone)}`,
          text:
            `Nguồn ${sourceId}: chi thật ${usd(settled.amountMicroUsd)} vượt khoản giữ chỗ ` +
            `đã cấp cho việc ${job.id}`,
        },
        finishedAt,
      );
    }
    const health = recordRun(
      db,
      sourceId,
      { ok: true, records: fetched.records, costMicroUsd: fetched.costMicroUsd },
      finishedAt,
      cfg,
    );
    if (health.pauseReason !== null) {
      notifyPause(db, cfg, deps, sourceId, health.pauseReason, finishedAt);
    }
    if (leaseLost) {
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'lease_lost',
          dedupeKey: `lease_lost:${job.id}`,
          text: `Nguồn ${sourceId}: mất hạn thuê việc ${job.id}, không đánh dấu xong`,
        },
        finishedAt,
      );
    } else {
      // TODO(S4): sau `fetch` đặt tiếp `records` trong CÙNG giao dịch với complete.
      complete(db, job.id, leaseToken, [], finishedAt);
    }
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
        `Tóm tắt ${day}: ${runs.length} lượt chạy, ${records} bản ghi; ` +
        `chi phí ngày đã chi ${usd(systemSpend.day.settledMicroUsd)}, ` +
        `đang giữ chỗ ${usd(systemSpend.day.heldMicroUsd)}; ` +
        `tháng đã chi ${usd(systemSpend.month.settledMicroUsd)}, ` +
        `đang giữ chỗ ${usd(systemSpend.month.heldMicroUsd)}`,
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
        text:
          `${label} đã dùng ${alert.pct.toFixed(0)}% trần ` +
          `${alert.period === 'day' ? 'ngày' : 'tháng'} (tính cả giữ chỗ: ` +
          `đã chi ${usd(alert.settledMicroUsd)}, đang giữ chỗ ${usd(alert.heldMicroUsd)})`,
      },
      at,
    );
  }

  return { runs, summarySent };
}
