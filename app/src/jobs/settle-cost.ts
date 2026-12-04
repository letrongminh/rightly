import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import { settleHeldReservation } from '../worker/budget.ts';

/**
 * Việc `settle-cost` (kien-truc/05 §4.4, §4.7): đọc lại chi phí thật của những
 * lần chạy đã xong nhưng `cost_status = 'pending'` (script chưa kịp thấy Apify
 * ghi phí), rồi chốt ĐÚNG khoản giữ chỗ của lần chạy đó (job_id + run_id) và
 * ghi `cost_event`.
 *
 * Không gọi mạng trong test: `getRunCost` được tiêm vào.
 */

/** Lỗi đọc chi phí: `fatal` = chưa cấu hình token / 401 / HTTP khác OK. */
export class ProviderCostError extends Error {
  readonly code: string;
  readonly fatal: boolean;

  constructor(code: string, message: string, fatal = true) {
    super(message);
    this.name = 'ProviderCostError';
    this.code = code;
    this.fatal = fatal;
  }
}

/** Trả chi phí USD của MỘT lần gọi nhà cung cấp, hoặc null nếu chưa biết. */
export type ProviderRunCost = (providerRunId: string) => Promise<number | null>;

export interface SettleCostOptions {
  now?: Date;
  getRunCost: ProviderRunCost;
  /**
   * false = chưa cấu hình token/đường đọc chi phí: giữ `pending`, KHÔNG chốt
   * mù. `undefined` = coi như có (test tiêm hàm đọc).
   */
  providerAvailable?: boolean;
  /** Số dòng tối đa xử lý mỗi lần (mặc định 200). */
  limit?: number;
  /** Gửi thông báo; test tiêm hàm giả. */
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

function providerIdsOf(raw: string | null): string[] {
  if (!raw) return [];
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

/**
 * Đọc token Apify non-exiting: biến môi trường trước, rồi
 * `~/.config/rightly/apify.env` (AGENTS.md §7). Không bao giờ in token.
 */
export function loadApifyToken(env: NodeJS.ProcessEnv = process.env): string | null {
  const fromEnv = env.APIFY_TOKEN?.trim();
  if (fromEnv) return fromEnv;
  const file = env.RIGHTLY_APIFY_ENV?.trim()
    ? env.RIGHTLY_APIFY_ENV
    : join(homedir(), '.config', 'rightly', 'apify.env');
  try {
    if (!existsSync(file)) return null;
    const match = readFileSync(file, 'utf8').match(/^\s*APIFY_TOKEN\s*=\s*(\S+)/m);
    const value = match?.[1];
    if (!value) return null;
    return value.replace(/^["']|["']$/g, '');
  } catch {
    return null;
  }
}

export async function settlePendingCosts(
  db: Db,
  options: SettleCostOptions,
): Promise<SettleCostResult> {
  const now = options.now ?? new Date();
  const limit = options.limit ?? 200;
  const log = options.log ?? (() => undefined);
  const dayKey = now.toISOString().slice(0, 10);

  // Không còn cửa sổ 7 ngày cho dòng có mã nhà cung cấp: lần chạy cũ vẫn phải
  // được đọc lại, nếu không khoản giữ chỗ của nó treo vĩnh viễn.
  const rows = db
    .prepare(
      `SELECT id, source_id, job_id, provider_run_ids_json
         FROM source_run
        WHERE cost_status = 'pending'
          AND finished_at IS NOT NULL
          AND provider_run_ids_json <> '[]'
        ORDER BY started_at ASC
        LIMIT ?`,
    )
    .all(limit) as PendingRun[];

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
  let fatalReason: string | null =
    options.providerAvailable === false ? 'missing_token' : null;

  for (const row of rows) {
    if (fatalReason !== null) {
      result.stillPending += 1;
      result.skipped.push({ runId: row.id, reason: `không đọc được chi phí: ${fatalReason}` });
      continue;
    }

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
        if (error instanceof ProviderCostError && error.fatal) {
          fatalReason = error.code;
          pending = true;
          break;
        }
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
      result.skipped.push({
        runId: row.id,
        reason:
          fatalReason !== null
            ? `không đọc được chi phí: ${fatalReason}`
            : 'nhà cung cấp chưa chốt chi phí',
      });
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
      // Chốt ĐÚNG khoản của lần chạy này. Khoản đã mất/đã chốt thì vẫn ghi
      // cost_event một lần theo (source_id, run_id, kind), không báo "settled"
      // khi chưa có dòng chi phí.
      const settled = settleHeldReservation(db, {
        jobId: row.job_id as number,
        actualMicroUsd,
        runId: row.id,
        sourceId: row.source_id,
        now,
      });
      if (settled.status === 'recorded') {
        log(
          `[settle-cost] ${row.source_id} run ${row.id}: không còn khoản giữ chỗ khớp — ` +
            `đã ghi cost_event ${usd(actualMicroUsd)} (khoản của việc ${row.job_id})`,
        );
      } else if (settled.status === 'none') {
        log(
          `[settle-cost] ${row.source_id} run ${row.id}: LỖI — không ghi được cost_event ` +
            `cho ${usd(actualMicroUsd)}`,
        );
      }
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

  if (fatalReason !== null) {
    // Không chốt mù khi chưa đọc được chi phí thật. Báo người vận hành (gộp
    // theo ngày + lý do), để khoản giữ chỗ chờ token/sửa lỗi thay vì bị đốt.
    options.notify?.({
      kind: 'settle_cost_failed',
      dedupeKey: `settle_cost_failed:${fatalReason}:${dayKey}`,
      text:
        `Không đọc được chi phí Apify (${fatalReason}); giữ ${result.stillPending} lần chạy ` +
        'ở trạng thái chờ, không chốt mù. Kiểm token ~/.config/rightly/apify.env hoặc APIFY_TOKEN.',
    });
    log(`[settle-cost] bỏ qua chốt mù: ${fatalReason}`);
  }

  // Khoản giữ chỗ quá 24 giờ mà KHÔNG có mã lần gọi nhà cung cấp (runner chết
  // trước khi kịp ghi, hoặc script không trả mã): chốt bằng đúng hạn mức đã giữ
  // — không đoán thấp hơn số tiền có thể đã mất, và không giữ `held` mãi.
  // Có mã nhà cung cấp thì KHÔNG chốt mù, kể cả khi chưa đọc được token.
  const staleCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const stale = db
    .prepare(
      `SELECT br.id, br.job_id, br.source_id, br.estimate_micro_usd, br.created_at,
              br.run_id, br.provider_run_ids_json
         FROM budget_reservation br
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
    provider_run_ids_json: string;
  }[];

  for (const row of stale) {
    const providerIds = providerIdsOf(row.provider_run_ids_json);
    if (providerIds.length > 0) continue;
    const actualMicroUsd = row.estimate_micro_usd;
    db.transaction(() => {
      settleHeldReservation(db, {
        jobId: row.job_id,
        actualMicroUsd,
        runId: row.run_id,
        sourceId: row.source_id,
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
 * Đọc chi phí thật từ Apify. Token do `loadApifyToken` cung cấp; không in token
 * ra log. Thiếu token, 401 hoặc HTTP khác OK → `ProviderCostError` (không đoán).
 */
export function apifyRunCost(
  fetchImpl: typeof fetch = fetch,
  token: string | undefined = loadApifyToken() ?? undefined,
): ProviderRunCost {
  return async (providerRunId) => {
    if (!token) {
      throw new ProviderCostError(
        'missing_token',
        'Chưa có token Apify (~/.config/rightly/apify.env hoặc APIFY_TOKEN)',
      );
    }
    const response = await fetchImpl(
      `https://api.apify.com/v2/actor-runs/${encodeURIComponent(providerRunId)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!response.ok) {
      throw new ProviderCostError(
        `http_${response.status}`,
        `Apify trả HTTP ${response.status} khi đọc run ${providerRunId}`,
      );
    }
    const body = (await response.json()) as { data?: { usageTotalUsd?: unknown } };
    const value = body.data?.usageTotalUsd;
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  };
}
