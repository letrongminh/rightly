import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import { settleHeldReservation } from '../worker/budget.ts';

/**
 * Việc `settle-cost` (kien-truc/05 §4.4, §4.7): đọc lại chi phí thật của những
 * lần chạy đã xong nhưng `cost_status = 'pending'` (script chưa kịp thấy Apify
 * ghi phí), rồi chốt khoản giữ chỗ và ghi `cost_event`.
 *
 * Không gọi mạng trong test: `getRunCost` được tiêm vào. Không có token Apify
 * thì `apifyRunCost` trả `null` cho mọi mã → lần chạy vẫn `pending`, vòng sau
 * thử lại; không đoán chi phí.
 */

/** Trả chi phí USD của MỘT lần gọi nhà cung cấp, hoặc null nếu chưa biết. */
export type ProviderRunCost = (providerRunId: string) => Promise<number | null>;

export interface SettleCostOptions {
  now?: Date;
  getRunCost: ProviderRunCost;
  /** Chỉ xét lần chạy xong trong chừng này ngày (mặc định 7). */
  lookbackDays?: number;
  /** Số dòng tối đa xử lý mỗi lần (mặc định 200). */
  limit?: number;
  /** Gửi thông báo `cost_unknown_settled`; test tiêm hàm giả. */
  notify?: (input: { kind: string; dedupeKey: string; text: string }) => void;
  log?: (message: string) => void;
}

export interface SettleCostResult {
  checked: number;
  settled: number;
  stillPending: number;
  totalMicroUsd: number;
  /** Khoản giữ chỗ quá 24 giờ không có mã nhà cung cấp, chốt bằng hạn mức đã giữ. */
  unknownSettled: number;
  unknownMicroUsd: number;
  /** Mã lần chạy không chốt được, kèm lý do ngắn. */
  skipped: { runId: string; reason: string }[];
}

interface PendingRun {
  id: string;
  source_id: string;
  job_id: number | null;
  provider_run_ids_json: string;
}

function providerIdsOf(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === 'string' && value !== '');
  } catch {
    return [];
  }
}

function usd(micro: number): string {
  return `$${(micro / 1_000_000).toFixed(4)}`;
}

export async function settlePendingCosts(
  db: Db,
  options: SettleCostOptions,
): Promise<SettleCostResult> {
  const now = options.now ?? new Date();
  const lookbackDays = options.lookbackDays ?? 7;
  const limit = options.limit ?? 200;
  const log = options.log ?? (() => undefined);
  const since = new Date(now.getTime() - lookbackDays * 86_400_000).toISOString();

  const rows = db
    .prepare(
      `SELECT id, source_id, job_id, provider_run_ids_json
         FROM source_run
        WHERE cost_status = 'pending'
          AND finished_at IS NOT NULL
          AND finished_at >= ?
          AND provider_run_ids_json <> '[]'
        ORDER BY started_at ASC
        LIMIT ?`,
    )
    .all(since, limit) as PendingRun[];

  const result: SettleCostResult = {
    checked: rows.length,
    settled: 0,
    stillPending: 0,
    totalMicroUsd: 0,
    unknownSettled: 0,
    unknownMicroUsd: 0,
    skipped: [],
  };
  const pendingRunIds = new Set(rows.map((row) => row.id));

  for (const row of rows) {
    const providerIds = providerIdsOf(row.provider_run_ids_json);
    if (row.job_id === null || providerIds.length === 0) {
      result.stillPending += 1;
      result.skipped.push({
        runId: row.id,
        reason: row.job_id === null ? 'không có job_id' : 'không có mã lần gọi nhà cung cấp',
      });
      continue;
    }

    let totalUsd = 0;
    let pending = false;
    for (const providerId of providerIds) {
      let cost: number | null = null;
      try {
        cost = await options.getRunCost(providerId);
      } catch (error) {
        log(
          `[settle-cost] ${row.id}: đọc ${providerId} lỗi: ` +
            (error instanceof Error ? error.message : String(error)),
        );
        cost = null;
      }
      if (cost === null || !Number.isFinite(cost) || cost < 0) {
        pending = true;
        break;
      }
      totalUsd += cost;
    }

    if (pending) {
      result.stillPending += 1;
      result.skipped.push({ runId: row.id, reason: 'nhà cung cấp chưa chốt chi phí' });
      continue;
    }

    const actualMicroUsd = Math.round(totalUsd * 1_000_000);
    const at = now.toISOString();
    db.transaction(() => {
      db.prepare(
        `UPDATE source_run
            SET cost_micro_usd = ?, cost_status = 'settled'
          WHERE id = ? AND cost_status = 'pending'`,
      ).run(actualMicroUsd, row.id);
      settleHeldReservation(db, {
        jobId: row.job_id as number,
        actualMicroUsd,
        runId: row.id,
        now,
      });
      insertAudit(db, {
        ts: at,
        actor: 'system',
        action: 'cost_settled',
        objectType: 'source_run',
        objectId: row.id,
        detail: {
          sourceId: row.source_id,
          providerRunIds: providerIds,
          amountMicroUsd: actualMicroUsd,
        },
      });
    }).immediate();

    result.settled += 1;
    result.totalMicroUsd += actualMicroUsd;
    log(`[settle-cost] ${row.source_id} run ${row.id}: chốt ${usd(actualMicroUsd)}`);
  }

  // Khoản giữ chỗ quá 24 giờ mà không có mã lần gọi nhà cung cấp (runner chết
  // trước khi kịp ghi, hoặc script không trả mã): chốt bằng đúng hạn mức đã giữ
  // — không đoán thấp hơn số tiền có thể đã mất, và không giữ `held` mãi.
  const staleCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const stale = db
    .prepare(
      `SELECT br.id, br.job_id, br.source_id, br.estimate_micro_usd, br.created_at,
              sr.id AS run_id, sr.provider_run_ids_json
         FROM budget_reservation br
         LEFT JOIN source_run sr
           ON sr.job_id = br.job_id AND sr.cost_status = 'pending'
         LEFT JOIN job j ON j.id = br.job_id
        WHERE br.status = 'held' AND br.created_at < ?
          AND (j.id IS NULL OR j.status IN ('dead', 'done'))
        ORDER BY br.created_at ASC
        LIMIT ?`,
    )
    .all(staleCutoff, limit) as {
    id: number;
    job_id: number;
    source_id: string | null;
    estimate_micro_usd: number;
    created_at: string;
    run_id: string | null;
    provider_run_ids_json: string | null;
  }[];

  for (const row of stale) {
    const providerIds = row.provider_run_ids_json
      ? providerIdsOf(row.provider_run_ids_json)
      : [];
    if (providerIds.length > 0) continue;
    const actualMicroUsd = row.estimate_micro_usd;
    db.transaction(() => {
      settleHeldReservation(db, {
        jobId: row.job_id,
        actualMicroUsd,
        runId: row.run_id,
        now,
      });
      if (row.run_id) {
        db.prepare(
          `UPDATE source_run
              SET cost_micro_usd = ?, cost_status = 'settled'
            WHERE id = ? AND cost_status = 'pending'`,
        ).run(actualMicroUsd, row.run_id);
      }
      insertAudit(db, {
        ts: now.toISOString(),
        actor: 'system',
        action: 'cost_unknown_settled',
        objectType: 'budget_reservation',
        objectId: String(row.id),
        detail: {
          sourceId: row.source_id,
          jobId: row.job_id,
          amountMicroUsd: actualMicroUsd,
        },
      });
    }).immediate();
    result.unknownSettled += 1;
    result.unknownMicroUsd += actualMicroUsd;
    if (row.run_id && pendingRunIds.has(row.run_id)) {
      result.stillPending = Math.max(0, result.stillPending - 1);
      result.skipped = result.skipped.filter((item) => item.runId !== row.run_id);
    }
    options.notify?.({
      kind: 'cost_unknown_settled',
      dedupeKey: `cost_unknown_settled:${row.job_id}`,
      text:
        `Chi phí chưa rõ: nguồn ${row.source_id ?? '?'}, việc ${row.job_id}; ` +
        `chốt ${usd(actualMicroUsd)} sau 24 giờ`,
    });
    log(
      `[settle-cost] ${row.source_id ?? '?'} việc ${row.job_id}: ` +
        `không có mã nhà cung cấp — chốt ${usd(actualMicroUsd)}`,
    );
  }

  return result;
}

/**
 * Đọc chi phí thật từ Apify. Dùng `APIFY_TOKEN` trong môi trường; không đọc
 * file token và không in token ra log.
 */
export function apifyRunCost(
  fetchImpl: typeof fetch = fetch,
  token: string | undefined = process.env.APIFY_TOKEN,
): ProviderRunCost {
  return async (providerRunId) => {
    if (!token) return null;
    const response = await fetchImpl(
      `https://api.apify.com/v2/actor-runs/${encodeURIComponent(providerRunId)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: { usageTotalUsd?: unknown } };
    const value = body.data?.usageTotalUsd;
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  };
}
