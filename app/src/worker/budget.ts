import type { Db } from '../db/connect.ts';
import type { WorkerConfig } from './config.ts';
import {
  getSourceRow,
  hasZeroCaps,
  isFreeSource,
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
 * Mỗi kỳ tách hai phần: `settled` (cost_event đã chốt) và `held` (khoản giữ
 * chỗ đang chờ chốt). Cổng ngân sách dùng tổng hai phần; báo cáo và cảnh báo
 * hiển thị riêng để người vận hành thấy tiền thật và tiền đang giữ.
 */
export interface SpendAmounts {
  settledMicroUsd: number;
  heldMicroUsd: number;
}

export interface PeriodSpend {
  day: SpendAmounts;
  month: SpendAmounts;
}

/** Tổng dùng để chặn ngân sách: đã chốt + đang giữ chỗ. */
export function spendTotal(amounts: SpendAmounts): number {
  return amounts.settledMicroUsd + amounts.heldMicroUsd;
}

function sumCost(
  db: Db,
  expression: 'day = ?' | "substr(day, 1, 7) = ?",
  key: string,
  sourceId: string | null,
): SpendAmounts {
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
  return { settledMicroUsd: settled.total, heldMicroUsd: held.total };
}

/** Đã chi + đang giữ chỗ ngày/tháng của một nguồn, hoặc toàn hệ thống khi `sourceId` null. */
export function spent(
  db: Db,
  options: { sourceId?: string | null; now: Date; timeZone?: string },
): PeriodSpend {
  const timeZone = options.timeZone;
  const day = vnDay(options.now, timeZone);
  const month = vnMonth(options.now, timeZone);
  const sourceId = options.sourceId ?? null;
  return {
    day: sumCost(db, 'day = ?', day, sourceId),
    month: sumCost(db, "substr(day, 1, 7) = ?", month, sourceId),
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

/**
 * Ước tính lần chạy:
 *  - nguồn miễn phí → 0;
 *  - chỉ có trần tháng (capDay 0): `min(chi phí chốt gần nhất ?? capMonth, capMonth)`;
 *  - có trần ngày: `min(chi phí chốt gần nhất ?? capDay, capDay)`.
 * Không bao giờ vượt trần ngày/tháng của nguồn → hạ trần không khoá chết.
 */
export function estimateMicroUsd(db: Db, sourceId: string, config: SourceConfig): number {
  const caps = sourceCapsMicro(config);
  const last = lastSettledRunCostMicro(db, sourceId);
  if (isFreeSource(config)) return 0;
  if (caps.dayMicroUsd === 0) {
    return Math.min(last ?? caps.monthMicroUsd, caps.monthMicroUsd);
  }
  if (last === null) return caps.dayMicroUsd;
  return Math.min(last, caps.dayMicroUsd);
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

  // cap 0 nghĩa là "không đặt trần ở kỳ đó" (nguồn miễn phí có cả hai 0):
  // phần còn lại của kỳ đó là null và không tham gia phép min.
  const sourceDayRoom =
    caps.dayMicroUsd === 0
      ? null
      : Math.max(0, caps.dayMicroUsd - spendTotal(sourceSpend.day));
  const sourceMonthRoom =
    caps.monthMicroUsd === 0
      ? null
      : Math.max(0, caps.monthMicroUsd - spendTotal(sourceSpend.month));
  const systemDayRoom = Math.max(
    0,
    microFromUsd(cfg.systemCapDayUsd) - spendTotal(systemSpend.day),
  );
  const systemMonthRoom = Math.max(
    0,
    microFromUsd(cfg.systemCapMonthUsd) - spendTotal(systemSpend.month),
  );

  const rooms = [sourceDayRoom, sourceMonthRoom, systemDayRoom, systemMonthRoom].filter(
    (value): value is number => value !== null,
  );

  return {
    sourceDayMicroUsd: sourceDayRoom ?? systemDayRoom,
    sourceMonthMicroUsd: sourceMonthRoom ?? systemMonthRoom,
    systemDayMicroUsd: systemDayRoom,
    systemMonthMicroUsd: systemMonthRoom,
    minMicroUsd: rooms.length === 0 ? 0 : Math.min(...rooms),
  };
}

export type ReserveResult =
  | {
      ok: true;
      reservationId: number;
      estimateMicroUsd: number;
      allowanceMicroUsd: number;
      /** Trần gửi cho runner; null = nguồn miễn phí, không gửi tham số. */
      maxTotalChargeUsd: number | null;
      free: boolean;
    }
  | {
      ok: false;
      /** `budget_no_cap`: actor Apify không đặt trần → không bao giờ chạy không giới hạn. */
      reason: 'budget' | 'budget_no_cap';
      estimateMicroUsd: number;
      remainingMicroUsd: number;
    };

/**
 * Giữ chỗ ngân sách trong MỘT `BEGIN IMMEDIATE`: tính lại đã chi + held, so ước
 * tính với phần còn lại nhỏ nhất (nguồn ngày/tháng, hệ thống ngày/tháng).
 *
 * Khoản giữ chỗ = TOÀN BỘ hạn mức còn cấp được (mức Apify có thể thu tối đa),
 * không phải ước tính. Nguồn miễn phí (không phải `apify_actor` và capDay =
 * capMonth = 0) chạy với 0 giữ chỗ. Actor Apify không đặt trần bị chặn
 * `budget_no_cap`, không chạy trần mở.
 */
export function reserve(
  db: Db,
  job: { id: number; lease_token?: string | null } | number,
  sourceId: string,
  cfg: WorkerConfig,
  now: Date,
): ReserveResult {
  const jobId = typeof job === 'number' ? job : job.id;
  const leaseToken = typeof job === 'number' ? null : (job.lease_token ?? null);

  const transaction = db.transaction((): ReserveResult => {
    const source = getSourceRow(db, sourceId);
    if (!source) throw new Error(`Không có nguồn ${sourceId}`);
    const config = parseSourceConfig(source);
    const caps = sourceCapsMicro(config);
    const free = isFreeSource(config);
    const budget = remainingBudget(db, sourceId, cfg, now);

    // Actor Apify không có trần nào: có thể thu không giới hạn → chặn hẳn.
    if (config.spec.connector === 'apify_actor' && hasZeroCaps(config)) {
      return {
        ok: false,
        reason: 'budget_no_cap',
        estimateMicroUsd: 0,
        remainingMicroUsd: Math.max(0, budget.minMicroUsd),
      };
    }

    const estimate = estimateMicroUsd(db, sourceId, config);
    // Việc thử lại (cùng job_id) đã có dòng giữ chỗ (UNIQUE job_id): dùng lại dòng đó.
    // Nếu dòng cũ còn 'held' trong ngày thì phần đó đang bị tính là đã chi → cộng trả
    // vào phần còn lại, để lần thử lại dùng chính hạn mức đã giữ chứ không bị chặn bởi nó.
    const existing = db
      .prepare(
        "SELECT id, status, estimate_micro_usd, day FROM budget_reservation WHERE job_id = ? AND owner_key = ''",
      )
      .get(jobId) as { id: number; status: string; estimate_micro_usd: number; day: string } | undefined;
    const ownHeld =
      existing && existing.status === 'held' && existing.day === vnDay(now, cfg.timezone)
        ? existing.estimate_micro_usd
        : 0;
    const remaining = budget.minMicroUsd + ownHeld;

    if (!free && estimate > remaining) {
      return {
        ok: false,
        reason: 'budget',
        estimateMicroUsd: estimate,
        remainingMicroUsd: Math.max(0, remaining),
      };
    }

    let allowance = 0;
    if (!free) {
      const dayRoom =
        caps.dayMicroUsd > 0 ? Math.min(remaining, caps.dayMicroUsd) : remaining;
      allowance = Math.max(0, dayRoom);
      if (allowance <= 0) {
        return {
          ok: false,
          reason: 'budget',
          estimateMicroUsd: estimate,
          remainingMicroUsd: Math.max(0, remaining),
        };
      }
    }
    const maxTotalChargeUsd = free ? null : usdFromMicro(allowance);

    if (existing) {
      db.prepare(
        `UPDATE budget_reservation
            SET estimate_micro_usd = ?, status = 'held', day = ?, settled_at = NULL,
                actual_micro_usd = NULL, lease_token = ?
          WHERE id = ?`,
      ).run(allowance, vnDay(now, cfg.timezone), leaseToken, existing.id);
      return {
        ok: true,
        reservationId: existing.id,
        estimateMicroUsd: estimate,
        allowanceMicroUsd: allowance,
        maxTotalChargeUsd,
        free,
      };
    }
    const id = db
      .prepare(
        `INSERT INTO budget_reservation
           (job_id, source_id, owner_tenant_id, estimate_micro_usd, actual_micro_usd,
            status, day, created_at, settled_at, lease_token)
         VALUES (?, ?, NULL, ?, NULL, 'held', ?, ?, NULL, ?)`,
      )
      .run(jobId, sourceId, allowance, vnDay(now, cfg.timezone), now.toISOString(), leaseToken);

    return {
      ok: true,
      reservationId: Number(id.lastInsertRowid),
      estimateMicroUsd: estimate,
      allowanceMicroUsd: allowance,
      maxTotalChargeUsd,
      free,
    };
  });

  return transaction.immediate();
}

export type SettleResult =
  | {
      status: 'settled';
      amountMicroUsd: number;
      costEventId: number;
      /** Chi thật vượt khoản đã giữ chỗ: vẫn ghi đủ chi phí, chỉ báo thêm. */
      overAllowance: boolean;
    }
  | { status: 'held' }
  /** Token không khớp: khoản giữ chỗ đã bị lần nhận lại sau chiếm; không đụng. */
  | { status: 'stale' };

interface ReservationRow {
  id: number;
  job_id: number;
  source_id: string | null;
  estimate_micro_usd: number;
  day: string;
  lease_token: string | null;
}

/** Token khớp: cả hai null (dòng cũ/test) hoặc cùng chuỗi. */
function tokenMatches(stored: string | null, token: string | null): boolean {
  return stored === token;
}

/**
 * Chốt chi phí: biết số thật → reservation 'settled' + một dòng cost_event;
 * `null` → giữ 'held' (tính như đã tiêu hết hạn mức). Số thật lớn hơn khoản
 * giữ chỗ vẫn được ghi đủ, kèm cờ `overAllowance` để báo người vận hành.
 * Chỉ đụng dòng khi `lease_token` khớp: worker mất hạn thuê không chốt được
 * khoản đã bị worker khác nhận lại (trả `stale`).
 */
export function settle(
  db: Db,
  jobId: number,
  actualMicroUsd: number | null,
  now: Date,
  leaseToken: string | null = null,
): SettleResult {
  if (actualMicroUsd !== null && (!Number.isInteger(actualMicroUsd) || actualMicroUsd < 0)) {
    throw new Error(`settle: actualMicroUsd phải là số nguyên >= 0, nhận ${String(actualMicroUsd)}`);
  }

  const transaction = db.transaction((): SettleResult => {
    const reservation = db
      .prepare(
        `SELECT id, job_id, source_id, estimate_micro_usd, day, lease_token
           FROM budget_reservation
          WHERE job_id = ?
          ORDER BY id DESC
          LIMIT 1`,
      )
      .get(jobId) as ReservationRow | undefined;
    if (!reservation) throw new Error(`settle: không có reservation cho việc ${jobId}`);
    if (!tokenMatches(reservation.lease_token, leaseToken)) return { status: 'stale' };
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
      overAllowance: actualMicroUsd > reservation.estimate_micro_usd,
    };
  });

  return transaction.immediate();
}

/**
 * Chốt một khoản giữ chỗ còn `held` sau khi việc đã xong (chi phí để `null` lúc
 * chạy, `settle-cost` đọc lại sau). Không đòi mã thuê vì việc đã kết thúc; chỉ
 * đụng dòng đang `held` của đúng việc đó. Ghi `cost_event` như `settle`.
 */
export function settleHeldReservation(
  db: Db,
  input: { jobId: number; actualMicroUsd: number; runId?: string | null; now: Date },
): { status: 'settled' | 'none'; amountMicroUsd?: number } {
  const { jobId, actualMicroUsd, now } = input;
  if (!Number.isInteger(actualMicroUsd) || actualMicroUsd < 0) {
    throw new Error(
      `settleHeldReservation: actualMicroUsd phải là số nguyên >= 0, nhận ${String(actualMicroUsd)}`,
    );
  }

  return db.transaction((): { status: 'settled' | 'none'; amountMicroUsd?: number } => {
    const reservation = db
      .prepare(
        `SELECT id, source_id, day, estimate_micro_usd
           FROM budget_reservation
          WHERE job_id = ? AND status = 'held'
          ORDER BY id DESC
          LIMIT 1`,
      )
      .get(jobId) as
      | { id: number; source_id: string | null; day: string; estimate_micro_usd: number }
      | undefined;
    if (!reservation) return { status: 'none' };

    const at = now.toISOString();
    db.prepare(
      `UPDATE budget_reservation
          SET status = 'settled', actual_micro_usd = ?, settled_at = ?
        WHERE id = ? AND status = 'held'`,
    ).run(actualMicroUsd, at, reservation.id);

    db.prepare(
      `INSERT INTO cost_event
         (ts, day, run_id, source_id, owner_tenant_id, origin, actor_id, kind,
          quantity, unit, unit_price_micro_usd, amount_micro_usd, settled, created_at)
       VALUES (?, ?, ?, ?, NULL, 'worker', NULL, 'acquire', 1, 'run', NULL, ?, 1, ?)`,
    ).run(at, reservation.day, input.runId ?? null, reservation.source_id, actualMicroUsd, at);

    return { status: 'settled', amountMicroUsd: actualMicroUsd };
  }).immediate();
}

/**
 * Trả khoản giữ chỗ khi chắc chắn không thể phát sinh chi phí (việc bị cổng
 * chặn, hết ngân sách, hoặc mất nguồn). S4 `settle-cost` đối chiếu sau.
 *
 * Chỉ trả khi token khớp, HOẶC worker hiện vẫn đang giữ việc (nhận lại cùng
 * tiến trình với token mới). Worker mất hạn thuê không trả được khoản đã bị
 * worker khác nhận lại.
 */
export function releaseReservation(
  db: Db,
  jobId: number,
  now: Date,
  leaseToken: string | null = null,
): boolean {
  return db.transaction((): boolean => {
    const reservation = db
      .prepare(
        `SELECT id, lease_token FROM budget_reservation
          WHERE job_id = ? AND status = 'held'
          ORDER BY id DESC LIMIT 1`,
      )
      .get(jobId) as { id: number; lease_token: string | null } | undefined;
    if (!reservation) return false;

    if (!tokenMatches(reservation.lease_token, leaseToken)) {
      const job = db
        .prepare('SELECT lease_token, status FROM job WHERE id = ?')
        .get(jobId) as { lease_token: string | null; status: string } | undefined;
      const owns =
        leaseToken !== null &&
        job !== undefined &&
        job.status === 'running' &&
        job.lease_token === leaseToken;
      if (!owns) return false;
    }

    const info = db
      .prepare(
        `UPDATE budget_reservation
            SET status = 'released', settled_at = ?
          WHERE id = ? AND status = 'held'`,
      )
      .run(now.toISOString(), reservation.id);
    return info.changes > 0;
  }).immediate();
}

export interface BudgetAlert {
  scope: 'source' | 'system';
  sourceId: string | null;
  period: 'day' | 'month';
  settledMicroUsd: number;
  heldMicroUsd: number;
  totalMicroUsd: number;
  capMicroUsd: number;
  /** % tính trên đã chốt + đang giữ chỗ. */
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
  const check = (period: 'day' | 'month', amounts: SpendAmounts, capMicro: number): void => {
    if (capMicro <= 0) return;
    const total = spendTotal(amounts);
    const pct = (total / capMicro) * 100;
    if (pct >= alertAtPct) {
      alerts.push({
        scope,
        sourceId,
        period,
        settledMicroUsd: amounts.settledMicroUsd,
        heldMicroUsd: amounts.heldMicroUsd,
        totalMicroUsd: total,
        capMicroUsd: capMicro,
        pct,
      });
    }
  };
  check('day', spend.day, caps.dayMicroUsd);
  check('month', spend.month, caps.monthMicroUsd);
  return alerts;
}

/** Danh sách nguồn/hệ thống đã chạm ngưỡng cảnh báo (mặc định 80%, tính cả giữ chỗ). */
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
