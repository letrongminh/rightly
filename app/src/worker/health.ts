import { randomUUID } from 'node:crypto';
import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import type { WorkerConfig } from './config.ts';

export interface RunResult {
  ok: boolean;
  records: number;
  error?: string | null;
  /** Chi phí thật của lần chạy (micro-USD), nếu đã biết. */
  costMicroUsd?: number | null;
}

export interface HealthState {
  source_id: string;
  paused: number;
  paused_at: string | null;
  pause_reason: string | null;
  consecutive_errors: number;
  consecutive_zero: number;
  updated_at: string;
}

export interface RecordRunResult {
  paused: boolean;
  pauseReason: string | null;
  consecutiveErrors: number;
  consecutiveZero: number;
}

interface PriorRun {
  fetched_count: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Ghi một lần chạy vào `source_run`, cập nhật bộ đếm `source_health`, và tự
 * tạm dừng theo `cfg.autoPause`: 3 lỗi liền, 2 lần 0 bản ghi liền, hoặc sụt
 * > 50% so với trung bình 7 ngày (chỉ khi đã có ≥ 3 lần chạy thành công trước).
 */
export function recordRun(
  db: Db,
  sourceId: string,
  result: RunResult,
  now: Date,
  cfg: WorkerConfig,
): RecordRunResult {
  if (!Number.isInteger(result.records) || result.records < 0) {
    throw new Error(`recordRun: records phải là số nguyên >= 0, nhận ${String(result.records)}`);
  }

  const at = now.toISOString();
  const transaction = db.transaction((): RecordRunResult => {
    const since = new Date(now.getTime() - 7 * DAY_MS).toISOString();
    const prior = db
      .prepare(
        `SELECT fetched_count
           FROM source_run
          WHERE source_id = ?
            AND error IS NULL
            AND started_at >= ?
          ORDER BY started_at DESC`,
      )
      .all(sourceId, since) as PriorRun[];

    const error = result.error ? String(result.error) : null;
    db.prepare(
      `INSERT INTO source_run
         (id, source_id, owner_tenant_id, started_at, finished_at, fetched_count, valid_count,
          duplicate_count, cost_micro_usd, cost_status, actor_id, actor_build, error)
       VALUES (?, ?, NULL, ?, ?, ?, ?, 0, ?, ?, 'worker', NULL, ?)`,
    ).run(
      `run-${sourceId}-${randomUUID()}`,
      sourceId,
      at,
      at,
      result.records,
      result.ok ? result.records : 0,
      result.costMicroUsd === undefined ? null : result.costMicroUsd,
      result.costMicroUsd === undefined || result.costMicroUsd === null ? 'pending' : 'settled',
      error,
    );

    const previous = db
      .prepare('SELECT * FROM source_health WHERE source_id = ?')
      .get(sourceId) as HealthState | undefined;

    const consecutiveErrors = result.ok ? 0 : (previous?.consecutive_errors ?? 0) + 1;
    const consecutiveZero = !result.ok
      ? 0
      : result.records === 0
        ? (previous?.consecutive_zero ?? 0) + 1
        : 0;

    let pauseReason: string | null = null;
    if (consecutiveErrors >= cfg.autoPause.consecutiveErrors) {
      pauseReason = `error_streak: lỗi liên tiếp ${consecutiveErrors} lần`;
    } else if (consecutiveZero >= cfg.autoPause.consecutiveZero) {
      pauseReason = `zero_streak: 0 bản ghi ${consecutiveZero} lần liền`;
    } else if (result.ok && prior.length >= 3) {
      const mean = prior.reduce((sum, run) => sum + run.fetched_count, 0) / prior.length;
      const threshold = mean * (1 - cfg.autoPause.dropVs7dPct / 100);
      if (result.records < threshold) {
        pauseReason = `drop_7d: giảm hơn ${cfg.autoPause.dropVs7dPct}% so với trung bình 7 ngày`;
      }
    }

    const wasPaused = previous?.paused === 1;
    const paused = wasPaused || pauseReason !== null;
    const pausedAt = pauseReason !== null ? at : (previous?.paused_at ?? null);
    const storedReason = pauseReason ?? previous?.pause_reason ?? null;

    db.prepare(
      `INSERT INTO source_health
         (source_id, paused, paused_at, pause_reason, consecutive_errors, consecutive_zero, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (source_id) DO UPDATE SET
         paused = excluded.paused,
         paused_at = excluded.paused_at,
         pause_reason = excluded.pause_reason,
         consecutive_errors = excluded.consecutive_errors,
         consecutive_zero = excluded.consecutive_zero,
         updated_at = excluded.updated_at`,
    ).run(
      sourceId,
      paused ? 1 : 0,
      pausedAt,
      storedReason,
      consecutiveErrors,
      consecutiveZero,
      at,
    );

    if (pauseReason !== null) {
      insertAudit(db, {
        ts: at,
        actor: 'system',
        action: 'source_pause',
        objectType: 'source',
        objectId: sourceId,
        detail: { reason: pauseReason, consecutiveErrors, consecutiveZero },
      });
    }

    return { paused, pauseReason, consecutiveErrors, consecutiveZero };
  });

  return transaction.immediate();
}
