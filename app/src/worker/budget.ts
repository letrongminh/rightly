import type { Db } from '../db/connect.ts';
import type { WorkerConfig } from './config.ts';
import {
  getSourceRow,
  microFromUsd,
  parseSourceConfig,
  sourceCapsMicro,
  usdFromMicro,
} from './common.ts';
import type { SourceConfig } from './common.ts';
import { vnDay, vnMonth } from './time.ts';

/**
 * Ngân sách theo micro-USD (kien-truc/05 §4.4).
 *
 * Đã chi = cost_event đã chốt + budget_reservation đang 'held' (khoản giữ chỗ,
 * `estimate_micro_usd` = toàn bộ hạn mức được cấp). Chi phí chưa chốt (`null`)
 * giữ 'held' nên vẫn tính như đã chạm trần.
 */
export interface PeriodSpend {
  dayMicroUsd: number;
  monthMicroUsd: number;
}

function sumCost(
  db: Db,
  expression: 'day = ?' | "substr(day, 1, 7) = ?",
  key: string,
  sourceId: string | null,
): number {
  const filter = sourceId === null ? '' : ' AND source_id = ?';
  const params = sourceId === null ? [key] : [key, sourceId];
  const settled = db
    .prepare(
      `SELECT COALESCE(SUM(amount_micro_usd), 0) AS total
         FROM cost_event
        WHERE settled = 1 AND ${expression}${filter}`,
    )
    .get(...params) as { total: number };
  const held = db
    .prepare(
      `SELECT COALESCE(SUM(estimate_micro_usd), 0) AS total
         FROM budget_reservation
        WHERE status = 'held' AND ${expression}${filter}`,
    )
    .get(...params) as { total: number };
  return settled.total + held.total;
}

/** Đã chi ngày/tháng của một nguồn, hoặc toàn hệ thống khi `sourceId` null. */
export function spent(
  db: Db,
  options: { sourceId?: string | null; now: Date; timeZone?: string },
): PeriodSpend {
  const timeZone = options.timeZone;
  const day = vnDay(options.now, timeZone);
  const month = vnMonth(options.now, timeZone);
  const sourceId = options.sourceId ?? null;
  return {
    dayMicroUsd: sumCost(db, 'day = ?', day, sourceId),
    monthMicroUsd: sumCost(db, "substr(day, 1, 7) = ?", month, sourceId),
  };
}

/** Chi phí thật của lần chạy đã chốt gần nhất, nếu có. */
export function lastSettledRunCostMicro(db: Db, sourceId: string): number | null {
  const row = db
    .prepare(
      `SELECT cost_micro_usd
         FROM source_run
        WHERE source_id = ?
          AND cost_status = 'settled'
          AND cost_micro_usd IS NOT NULL
        ORDER BY started_at DESC, rowid DESC
        LIMIT 1`,
    )
    .get(sourceId) as { cost_micro_usd: number } | undefined;
  return row ? row.cost_micro_usd : null;
}

/** Ước tính lần chạy: chi phí chốt gần nhất, không có thì capDay của nguồn. */
export function estimateMicroUsd(db: Db, sourceId: string, config: SourceConfig): number {
  const last = lastSettledRunCostMicro(db, sourceId);
  if (last !== null) return last;
  return sourceCapsMicro(config).dayMicroUsd;
}

export interface Remaining {
  sourceDayMicroUsd: number;
  sourceMonthMicroUsd: number;
  systemDayMicroUsd: number;
  systemMonthMicroUsd: number;
  minMicroUsd: number;
}

export function remainingBudget(
  db: Db,
  sourceId: string,
  cfg: WorkerConfig,
  now: Date,
): Remaining {
  const source = getSourceRow(db, sourceId);
  if (!source) throw new Error(`Không có nguồn ${sourceId}`);
  const caps = sourceCapsMicro(parseSourceConfig(source));
  const sourceSpend = spent(db, { sourceId, now, timeZone: cfg.timezone });
  const systemSpend = spent(db, { sourceId: null, now, timeZone: cfg.timezone });

  // Phần còn lại không âm: đã vượt trần thì còn 0. Nhờ vậy nguồn miễn phí
  // (ước tính 0) vẫn qua được khi hệ thống đã tiêu hết trần.
  const values = {
    sourceDayMicroUsd: Math.max(0, caps.dayMicroUsd - sourceSpend.dayMicroUsd),
    sourceMonthMicroUsd: Math.max(0, caps.monthMicroUsd - sourceSpend.monthMicroUsd),
    systemDayMicroUsd: Math.max(0, microFromUsd(cfg.systemCapDayUsd) - systemSpend.dayMicroUsd),
    systemMonthMicroUsd: Math.max(0, microFromUsd(cfg.systemCapMonthUsd) - systemSpend.monthMicroUsd),
  };
  return {
    ...values,
    minMicroUsd: Math.min(
      values.sourceDayMicroUsd,
      values.sourceMonthMicroUsd,
      values.systemDayMicroUsd,
      values.systemMonthMicroUsd,
    ),
  };
}

export type ReserveResult =
  | {
      ok: true;
      reservationId: number;
      estimateMicroUsd: number;
      allowanceMicroUsd: number;
      maxTotalChargeUsd: number;
    }
  | {
      ok: false;
      reason: 'budget';
      estimateMicroUsd: number;
      remainingMicroUsd: number;
    };

/**
 * Giữ chỗ ngân sách trong MỘT `BEGIN IMMEDIATE`: tính lại đã chi + held, so ước
 * tính với phần còn lại nhỏ nhất (nguồn ngày/tháng, hệ thống ngày/tháng).
 */
export function reserve(
  db: Db,
  job: { id: number } | number,
  sourceId: string,
  cfg: WorkerConfig,
  now: Date,
): ReserveResult {
  const jobId = typeof job === 'number' ? job : job.id;

  const transaction = db.transaction((): ReserveResult => {
    const source = getSourceRow(db, sourceId);
    if (!source) throw new Error(`Không có nguồn ${sourceId}`);
    const config = parseSourceConfig(source);
    const caps = sourceCapsMicro(config);
    const estimate = estimateMicroUsd(db, sourceId, config);
    const budget = remainingBudget(db, sourceId, cfg, now);
    // Việc thử lại (cùng job_id) đã có dòng giữ chỗ (UNIQUE job_id): dùng lại dòng đó.
    // Nếu dòng cũ còn 'held' thì phần đó đang bị tính là đã chi → cộng trả vào phần còn lại,
    // để lần thử lại dùng chính hạn mức đã giữ chứ không bị chặn bởi chính nó.
    const existing = db
      .prepare('SELECT id, status, estimate_micro_usd, day FROM budget_reservation WHERE job_id = ? AND owner_key = \'\'')
      .get(jobId) as { id: number; status: string; estimate_micro_usd: number; day: string } | undefined;
    const ownHeld = existing && existing.status === 'held' && existing.day === vnDay(now, cfg.timezone)
      ? existing.estimate_micro_usd : 0;
    const remaining = budget.minMicroUsd + ownHeld;

    if (estimate > remaining) {
      return {
        ok: false,
        reason: 'budget',
        estimateMicroUsd: estimate,
        remainingMicroUsd: Math.max(0, remaining),
      };
    }

    const allowance = Math.max(0, Math.min(remaining, caps.dayMicroUsd));
    if (existing) {
      db.prepare(
        `UPDATE budget_reservation
            SET estimate_micro_usd = ?, status = 'held', day = ?, settled_at = NULL
          WHERE id = ?`,
      ).run(allowance, vnDay(now, cfg.timezone), existing.id);
      return {
        ok: true,
        reservationId: existing.id,
        estimateMicroUsd: estimate,
        allowanceMicroUsd: allowance,
        maxTotalChargeUsd: usdFromMicro(allowance),
      };
    }
    const id = db
      .prepare(
        `INSERT INTO budget_reservation
           (job_id, source_id, owner_tenant_id, estimate_micro_usd, actual_micro_usd,
            status, day, created_at, settled_at)
         VALUES (?, ?, NULL, ?, NULL, 'held', ?, ?, NULL)`,
      )
      .run(jobId, sourceId, allowance, vnDay(now, cfg.timezone), now.toISOString());

    return {
      ok: true,
      reservationId: Number(id.lastInsertRowid),
      estimateMicroUsd: estimate,
      allowanceMicroUsd: allowance,
      maxTotalChargeUsd: usdFromMicro(allowance),
    };
  });

  return transaction.immediate();
}

export type SettleResult =
  | { status: 'settled'; amountMicroUsd: number; costEventId: number }
  | { status: 'held' };

interface ReservationRow {
  id: number;
  job_id: number;
  source_id: string | null;
  estimate_micro_usd: number;
  day: string;
}

/**
 * Chốt chi phí: biết số thật → reservation 'settled' + một dòng cost_event;
 * `null` → giữ 'held' (tính như đã tiêu hết hạn mức).
 */
export function settle(
  db: Db,
  jobId: number,
  actualMicroUsd: number | null,
  now: Date,
): SettleResult {
  if (actualMicroUsd !== null && (!Number.isInteger(actualMicroUsd) || actualMicroUsd < 0)) {
    throw new Error(`settle: actualMicroUsd phải là số nguyên >= 0, nhận ${String(actualMicroUsd)}`);
  }

  const transaction = db.transaction((): SettleResult => {
    const reservation = db
      .prepare(
        `SELECT id, job_id, source_id, estimate_micro_usd, day
           FROM budget_reservation
          WHERE job_id = ?
          ORDER BY id DESC
          LIMIT 1`,
      )
      .get(jobId) as ReservationRow | undefined;
    if (!reservation) throw new Error(`settle: không có reservation cho việc ${jobId}`);
    if (actualMicroUsd === null) return { status: 'held' };

    const at = now.toISOString();
    db.prepare(
      `UPDATE budget_reservation
          SET status = 'settled', actual_micro_usd = ?, settled_at = ?
        WHERE id = ?`,
    ).run(actualMicroUsd, at, reservation.id);

    const info = db
      .prepare(
        `INSERT INTO cost_event
           (ts, day, run_id, source_id, owner_tenant_id, origin, actor_id, kind,
            quantity, unit, unit_price_micro_usd, amount_micro_usd, settled, created_at)
         VALUES (?, ?, NULL, ?, NULL, 'worker', NULL, 'acquire', 1, 'run', NULL, ?, 1, ?)`,
      )
      .run(at, reservation.day, reservation.source_id, actualMicroUsd, at);

    return {
      status: 'settled',
      amountMicroUsd: actualMicroUsd,
      costEventId: Number(info.lastInsertRowid),
    };
  });

  return transaction.immediate();
}

export interface BudgetAlert {
  scope: 'source' | 'system';
  sourceId: string | null;
  period: 'day' | 'month';
  spentMicroUsd: number;
  capMicroUsd: number;
  pct: number;
}

function alertsFor(
  scope: 'source' | 'system',
  sourceId: string | null,
  spend: PeriodSpend,
  caps: { dayMicroUsd: number; monthMicroUsd: number },
  alertAtPct: number,
): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];
  const check = (period: 'day' | 'month', spentMicro: number, capMicro: number): void => {
    if (capMicro <= 0) return;
    const pct = (spentMicro / capMicro) * 100;
    if (pct >= alertAtPct) {
      alerts.push({ scope, sourceId, period, spentMicroUsd: spentMicro, capMicroUsd: capMicro, pct });
    }
  };
  check('day', spend.dayMicroUsd, caps.dayMicroUsd);
  check('month', spend.monthMicroUsd, caps.monthMicroUsd);
  return alerts;
}

/** Danh sách nguồn/hệ thống đã chạm ngưỡng cảnh báo (mặc định 80%). */
export function budgetAlerts(db: Db, cfg: WorkerConfig, now: Date): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];

  const systemSpend = spent(db, { sourceId: null, now, timeZone: cfg.timezone });
  alerts.push(
    ...alertsFor(
      'system',
      null,
      systemSpend,
      {
        dayMicroUsd: microFromUsd(cfg.systemCapDayUsd),
        monthMicroUsd: microFromUsd(cfg.systemCapMonthUsd),
      },
      cfg.alertAtPct,
    ),
  );

  const sources = db.prepare('SELECT id, config_json FROM source ORDER BY id').all() as {
    id: string;
    config_json: string;
  }[];
  for (const source of sources) {
    const caps = sourceCapsMicro(parseSourceConfig(source));
    if (caps.dayMicroUsd === 0 && caps.monthMicroUsd === 0) continue;
    const spend = spent(db, { sourceId: source.id, now, timeZone: cfg.timezone });
    alerts.push(...alertsFor('source', source.id, spend, caps, cfg.alertAtPct));
  }

  return alerts;
}
