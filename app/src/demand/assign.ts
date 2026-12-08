import type { Db } from '../db/connect.ts';
import { insertCostEvent } from '../db/repo.ts';
import type { Llm } from '../select/select.ts';
import { slugify } from '../select/resolve.ts';
import { vnDayRange } from '../compose/budget.ts';
import { DEFAULT_DEMAND_CONFIG } from '../worker/config.ts';
import type { DemandConfig } from '../worker/config.ts';
import { vnDay } from '../worker/time.ts';
import { checkLabel, checkQuote, isDemandKind } from './checks.ts';
import type { ClustersByKind, DemandRecordInput } from './prompt.ts';
import { buildAssignPrompt, extractJson, MAX_CLUSTERS_PER_KIND } from './prompt.ts';
import type { DemandKind } from './types.ts';
import { DEMAND_EVENT_TYPES, kindForEventTypes } from './types.ts';

/**
 * Việc 1: gán tín hiệu nhu cầu vào cụm bằng LLM + bộ kiểm tất định.
 *
 * Luồng: lấy bản ghi nhu cầu chưa xét → gửi LLM theo lô ~10 bản ghi (kèm cụm
 * đang có của đúng loại) → máy kiểm từng đề xuất (câu trích nguyên văn, nhãn
 * hợp lệ, cụm cùng loại) → ghi `demand_signal` hoặc `demand_skip` kèm lý do.
 * Bản ghi đã có dòng ở một trong hai bảng thì không bao giờ hỏi LLM lại.
 */

export interface DemandAssignOptions {
  llm: Llm;
  now?: Date;
  /** Chỉ xét bản ghi của một nguồn (worker gọi sau bước `records`). */
  sourceId?: string | null;
  /** Trần bản ghi mỗi lượt; mặc định `demand.maxRecordsPerRun`. */
  limit?: number;
  config?: Partial<DemandConfig>;
  /** Tên model ghi vào dòng tín hiệu; mặc định `demand`. */
  model?: string;
  dryRun?: boolean;
  log?: (message: string) => void;
}

export interface DemandAssignResult {
  recordsConsidered: number;
  batches: number;
  signals: number;
  skipped: number;
  /** Bản ghi LLM bỏ sót (không có mục trả về): KHÔNG ghi skip, lượt sau hỏi lại. */
  missing: number;
  /** Bản ghi đã có tín hiệu từ lượt khác (đua): không ghi skip, không tính hai lần. */
  duplicate: number;
  byReason: Record<string, number>;
  clustersCreated: number;
  tokensIn: number;
  tokensOut: number;
  stoppedReason: 'max_tokens_per_day' | 'llm_error' | null;
  firstPrompt?: string;
}

export function resolveDemandConfig(partial: Partial<DemandConfig> | undefined): DemandConfig {
  return {
    batch: partial?.batch ?? DEFAULT_DEMAND_CONFIG.batch,
    maxRecordsPerRun: partial?.maxRecordsPerRun ?? DEFAULT_DEMAND_CONFIG.maxRecordsPerRun,
    maxTokensPerDay: partial?.maxTokensPerDay ?? DEFAULT_DEMAND_CONFIG.maxTokensPerDay,
    trendMinSignals: partial?.trendMinSignals ?? DEFAULT_DEMAND_CONFIG.trendMinSignals,
    trendRatio: partial?.trendRatio ?? DEFAULT_DEMAND_CONFIG.trendRatio,
  };
}

function assertPositiveInt(value: number, name: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`demand.${name} phải là số nguyên > 0, nhận ${String(value)}`);
  }
}

// ============ ĐỌC BẢN GHI CHƯA XÉT ============

interface PendingRow {
  record_id: string;
  source_id: string;
  title: string | null;
  text: string | null;
  org_name: string | null;
  url: string | null;
  occurred_at: string;
}

function pendingRecords(
  db: Db,
  options: { sourceId?: string | null; limit: number },
): PendingRow[] {
  const eventTypes = DEMAND_EVENT_TYPES.map((type) => `'${type}'`).join(', ');
  const sourceFilter = options.sourceId ? 'AND sr.source_id = @sourceId' : '';
  const rows = db
    .prepare(
      `SELECT sr.record_id, sr.source_id, sr.title, sr.text, sr.org_name, sr.url,
              COALESCE(
                (SELECT MIN(e.occurred_at) FROM event e
                  WHERE e.record_id = sr.record_id AND e.event_type IN (${eventTypes})),
                sr.published_at, sr.observed_at
              ) AS occurred_at
         FROM source_record sr
        WHERE sr.is_latest = 1
          AND EXISTS (
            SELECT 1 FROM event e
             WHERE e.record_id = sr.record_id AND e.event_type IN (${eventTypes})
          )
          AND NOT EXISTS (SELECT 1 FROM demand_signal ds WHERE ds.record_id = sr.record_id)
          AND NOT EXISTS (SELECT 1 FROM demand_skip sk WHERE sk.record_id = sr.record_id)
          ${sourceFilter}
        ORDER BY occurred_at DESC, sr.record_id
        LIMIT @limit`,
    )
    .all({
      ...(options.sourceId ? { sourceId: options.sourceId } : {}),
      limit: options.limit,
    }) as PendingRow[];
  return rows;
}

function eventTypesOf(db: Db, recordId: string): string[] {
  const rows = db
    .prepare('SELECT DISTINCT event_type FROM event WHERE record_id = ?')
    .all(recordId) as { event_type: string }[];
  return rows.map((row) => row.event_type);
}

export function toRecordInput(db: Db, row: PendingRow): DemandRecordInput | null {
  const eventTypes = eventTypesOf(db, row.record_id);
  const hintKind = kindForEventTypes(eventTypes);
  if (hintKind === null) return null;
  return {
    recordId: row.record_id,
    sourceId: row.source_id,
    title: row.title,
    text: row.text,
    orgName: row.org_name,
    url: row.url,
    occurredAt: row.occurred_at,
    eventTypes,
    hintKind,
  };
}

// ============ CỤM ============

interface LiveCluster {
  id: string;
  kind: DemandKind;
  label: string;
  slug: string;
}

function liveClusters(db: Db): LiveCluster[] {
  return db
    .prepare(
      `SELECT id, kind, label, slug FROM demand_cluster
        WHERE merged_into IS NULL
        ORDER BY updated_at DESC, id`,
    )
    .all() as LiveCluster[];
}

function clustersByKind(rows: readonly LiveCluster[]): ClustersByKind {
  const out: ClustersByKind = { ask: [], buy: [], hire: [] };
  for (const row of rows) {
    const list = out[row.kind];
    if (list.length < MAX_CLUSTERS_PER_KIND) list.push({ id: row.id, label: row.label });
  }
  return out;
}

/** Tên thực thể để loại nhãn chứa tên công ty/sản phẩm (bảng `entity`). */
export function loadEntityNames(db: Db): string[] {
  const rows = db
    .prepare(
      `SELECT name FROM entity
        WHERE name IS NOT NULL AND kind IN ('company', 'product')`,
    )
    .all() as { name: string }[];
  return rows.map((row) => row.name).filter((name) => name.trim().length > 0);
}

function ensureCluster(
  db: Db,
  kind: DemandKind,
  label: string,
  nowIso: string,
): { id: string; created: boolean } {
  const slug = slugify(label);
  const existing = db
    .prepare('SELECT id FROM demand_cluster WHERE kind = ? AND slug = ? AND merged_into IS NULL')
    .get(kind, slug) as { id: string } | undefined;
  if (existing) return { id: existing.id, created: false };

  let id = `${kind}-${slug}`;
  let attempt = 1;
  while (db.prepare('SELECT 1 FROM demand_cluster WHERE id = ?').get(id) !== undefined) {
    attempt += 1;
    id = `${kind}-${slug}-${attempt}`;
  }
  db.prepare(
    `INSERT INTO demand_cluster (id, kind, label, slug, created_at, updated_at, merged_into)
     VALUES (?, ?, ?, ?, ?, ?, NULL)`,
  ).run(id, kind, label, slug, nowIso, nowIso);
  return { id, created: true };
}

function skipRecord(db: Db, recordId: string, reason: string, nowIso: string): void {
  db.prepare(
    `INSERT INTO demand_skip (record_id, reason, checked_at) VALUES (?, ?, ?)
     ON CONFLICT (record_id) DO NOTHING`,
  ).run(recordId, reason, nowIso);
}

function insertSignal(
  db: Db,
  input: {
    recordId: string;
    clusterId: string;
    kind: DemandKind;
    quote: string;
    quoteField: 'title' | 'text';
    occurredAt: string;
    sourceId: string;
    model: string;
    nowIso: string;
  },
): boolean {
  const result = db
    .prepare(
      `INSERT INTO demand_signal
         (record_id, cluster_id, kind, quote, quote_field, occurred_at, source_id,
          merged_from, model, assigned_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
       ON CONFLICT (record_id) DO NOTHING`,
    )
    .run(
      input.recordId,
      input.clusterId,
      input.kind,
      input.quote,
      input.quoteField,
      input.occurredAt,
      input.sourceId,
      input.model,
      input.nowIso,
    );
  if (result.changes > 0) {
    db.prepare('UPDATE demand_cluster SET updated_at = ? WHERE id = ?').run(input.nowIso, input.clusterId);
    return true;
  }
  return false;
}

// ============ ĐẾM TOKEN ============

export function demandTokensSpentToday(db: Db, day: string): number {
  const range = vnDayRange(day);
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(tokens_in + tokens_out), 0) AS total
         FROM demand_batch WHERE created_at >= ? AND created_at < ?`,
    )
    .get(range.start, range.end) as { total: number } | undefined;
  return Number(row?.total ?? 0);
}

export function recordDemandBatch(
  db: Db,
  input: {
    operation: 'assign' | 'merge';
    model: string;
    nRecords: number;
    tokensIn: number;
    tokensOut: number;
    status: 'ok' | 'error';
    error?: string | null;
    now: Date;
  },
): void {
  db.prepare(
    `INSERT INTO demand_batch
       (operation, model, n_records, tokens_in, tokens_out, status, error, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.operation,
    input.model,
    input.nRecords,
    Math.max(0, Math.trunc(input.tokensIn)),
    Math.max(0, Math.trunc(input.tokensOut)),
    input.status,
    input.error ? input.error.slice(0, 2000) : null,
    input.now.toISOString(),
  );
}

// ============ KIỂM MỘT ĐỀ XUẤT ============

interface RawSignal {
  id?: unknown;
  is_demand?: unknown;
  kind?: unknown;
  cluster_id?: unknown;
  new_label?: unknown;
  quote?: unknown;
  quote_field?: unknown;
}

type Resolution =
  | { ok: true; clusterId: string; created: boolean }
  | { ok: false; reason: string };

function resolveCluster(
  db: Db,
  entry: RawSignal,
  kind: DemandKind,
  record: DemandRecordInput,
  live: readonly LiveCluster[],
  entityNames: readonly string[],
  nowIso: string,
): Resolution {
  const clusterId = typeof entry.cluster_id === 'string' ? entry.cluster_id.trim() : '';
  if (clusterId.length > 0) {
    const row = live.find((cluster) => cluster.id === clusterId);
    if (row) {
      if (row.kind !== kind) return { ok: false, reason: 'cluster_kind_mismatch' };
      return { ok: true, clusterId: row.id, created: false };
    }
    const any = db
      .prepare('SELECT kind, merged_into FROM demand_cluster WHERE id = ?')
      .get(clusterId) as { kind: string; merged_into: string | null } | undefined;
    if (!any) return { ok: false, reason: 'cluster_not_found' };
    if (any.merged_into !== null) return { ok: false, reason: 'cluster_merged' };
    return { ok: false, reason: any.kind === kind ? 'cluster_not_found' : 'cluster_kind_mismatch' };
  }

  if (entry.new_label !== undefined && entry.new_label !== null) {
    const label = checkLabel({ label: entry.new_label, orgName: record.orgName, entityNames });
    if (!label.ok) return { ok: false, reason: label.reason };
    const ensured = ensureCluster(db, kind, label.value, nowIso);
    return { ok: true, clusterId: ensured.id, created: ensured.created };
  }

  return { ok: false, reason: 'cluster_missing' };
}

// ============ CHẠY ============

export async function demandAssign(db: Db, options: DemandAssignOptions): Promise<DemandAssignResult> {
  const config = resolveDemandConfig(options.config);
  assertPositiveInt(config.batch, 'batch');
  assertPositiveInt(config.maxRecordsPerRun, 'maxRecordsPerRun');
  assertPositiveInt(config.maxTokensPerDay, 'maxTokensPerDay');

  const now = options.now ?? new Date();
  if (Number.isNaN(now.getTime())) throw new Error('demand assign: mốc now không hợp lệ');
  const nowIso = now.toISOString();
  const day = vnDay(now);
  const model = options.model ?? 'demand';
  const limit = options.limit ?? config.maxRecordsPerRun;
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new Error(`demand assign: --limit phải là số nguyên > 0, nhận ${String(limit)}`);
  }

  const pending = pendingRecords(db, { sourceId: options.sourceId ?? null, limit });
  const records: DemandRecordInput[] = [];
  for (const row of pending) {
    const input = toRecordInput(db, row);
    if (input !== null) records.push(input);
  }

  const batches: DemandRecordInput[][] = [];
  for (let index = 0; index < records.length; index += config.batch) {
    batches.push(records.slice(index, index + config.batch));
  }

  const result: DemandAssignResult = {
    recordsConsidered: records.length,
    batches: batches.length,
    signals: 0,
    skipped: 0,
    missing: 0,
    duplicate: 0,
    byReason: {},
    clustersCreated: 0,
    tokensIn: 0,
    tokensOut: 0,
    stoppedReason: null,
  };

  if (options.dryRun) {
    result.firstPrompt = buildAssignPrompt(records.slice(0, config.batch), clustersByKind(liveClusters(db)));
    return result;
  }

  const entityNames = loadEntityNames(db);
  let tokensToday = demandTokensSpentToday(db, day);

  for (let index = 0; index < batches.length; index += 1) {
    if (tokensToday >= config.maxTokensPerDay) {
      result.stoppedReason = 'max_tokens_per_day';
      break;
    }
    const batch = batches[index] as DemandRecordInput[];
    const prompt = buildAssignPrompt(batch, clustersByKind(liveClusters(db)));

    let text: string;
    let tokensIn: number;
    let tokensOut: number;
    try {
      const llmResult = await options.llm(prompt);
      text = llmResult.text;
      tokensIn = Number.isFinite(llmResult.tokensIn) ? Math.max(0, Math.trunc(llmResult.tokensIn)) : 0;
      tokensOut = Number.isFinite(llmResult.tokensOut) ? Math.max(0, Math.trunc(llmResult.tokensOut)) : 0;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      recordDemandBatch(db, {
        operation: 'assign',
        model,
        nRecords: batch.length,
        tokensIn: 0,
        tokensOut: 0,
        status: 'error',
        error: message,
        now,
      });
      options.log?.(`[demand assign] LLM lỗi — ${message}`);
      result.stoppedReason = 'llm_error';
      break;
    }

    result.tokensIn += tokensIn;
    result.tokensOut += tokensOut;
    tokensToday += tokensIn + tokensOut;
    recordDemandBatch(db, {
      operation: 'assign',
      model,
      nRecords: batch.length,
      tokensIn,
      tokensOut,
      status: 'ok',
      now,
    });

    let parsed: unknown;
    try {
      parsed = extractJson(text);
    } catch {
      // Cả lô hỏng thì chưa kết luận được gì: để lần chạy sau hỏi lại (không ghi skip).
      options.log?.(`[demand assign] lô ${index + 1}: JSON hỏng, giữ bản ghi cho lượt sau`);
      continue;
    }
    if (parsed === null || typeof parsed !== 'object' || !Array.isArray((parsed as { signals?: unknown }).signals)) {
      options.log?.(`[demand assign] lô ${index + 1}: sai khuôn, giữ bản ghi cho lượt sau`);
      continue;
    }
    const entries = (parsed as { signals: unknown[] }).signals;
    const byId = new Map<string, RawSignal>();
    for (const entry of entries) {
      if (entry === null || typeof entry !== 'object') continue;
      const item = entry as RawSignal;
      if (typeof item.id !== 'string' || byId.has(item.id)) continue;
      byId.set(item.id, item);
    }

    const live = liveClusters(db);
    db.transaction(() => {
      batch.forEach((record, position) => {
        const entry = byId.get(`r${position + 1}`);
        if (!entry) {
          // LLM bỏ sót mục này — chưa kết luận được gì, KHÔNG ghi skip để lượt
          // sau hỏi lại (khác với bị loại có lý do).
          result.missing += 1;
          return;
        }
        if (entry.is_demand !== true) {
          skipRecord(db, record.recordId, 'not_demand', nowIso);
          result.skipped += 1;
          result.byReason.not_demand = (result.byReason.not_demand ?? 0) + 1;
          return;
        }
        if (!isDemandKind(entry.kind) || entry.kind !== record.hintKind) {
          skipRecord(db, record.recordId, 'kind_mismatch', nowIso);
          result.skipped += 1;
          result.byReason.kind_mismatch = (result.byReason.kind_mismatch ?? 0) + 1;
          return;
        }
        const quote = checkQuote({
          quote: entry.quote,
          quoteField: entry.quote_field,
          title: record.title,
          text: record.text,
        });
        if (!quote.ok) {
          skipRecord(db, record.recordId, quote.reason, nowIso);
          result.skipped += 1;
          result.byReason[quote.reason] = (result.byReason[quote.reason] ?? 0) + 1;
          return;
        }
        const cluster = resolveCluster(db, entry, entry.kind, record, live, entityNames, nowIso);
        if (!cluster.ok) {
          skipRecord(db, record.recordId, cluster.reason, nowIso);
          result.skipped += 1;
          result.byReason[cluster.reason] = (result.byReason[cluster.reason] ?? 0) + 1;
          return;
        }
        if (cluster.created) result.clustersCreated += 1;
        const inserted = insertSignal(db, {
          recordId: record.recordId,
          clusterId: cluster.clusterId,
          kind: entry.kind,
          quote: quote.value.quote,
          quoteField: quote.value.quoteField,
          occurredAt: record.occurredAt,
          sourceId: record.sourceId,
          model,
          nowIso,
        });
        if (inserted) result.signals += 1;
        // Đã có tín hiệu từ lượt khác: bản ghi KHÔNG bị loại, không ghi skip.
        else result.duplicate += 1;
      });
    })();
  }

  const totalTokens = result.tokensIn + result.tokensOut;
  if (totalTokens > 0) {
    // Giá LLM chưa khai: giữ số token (quantity), tiền = 0 micro-USD như `select`.
    insertCostEvent(db, {
      ts: nowIso,
      origin: 'demand-assign',
      actorId: model,
      kind: 'llm',
      quantity: totalTokens,
      unit: 'token',
      unitPriceMicroUsd: 0,
      amountMicroUsd: 0,
    });
  }

  options.log?.(
    `[demand assign] xét ${result.recordsConsidered} bản ghi, ${result.signals} tín hiệu, ` +
      `${result.skipped} bị loại, ${result.missing} bỏ sót (hỏi lại sau), ` +
      `${result.duplicate} trùng, ` +
      `${result.clustersCreated} cụm mới, ${totalTokens} token` +
      (result.stoppedReason ? `, dừng: ${result.stoppedReason}` : ''),
  );

  return result;
}
