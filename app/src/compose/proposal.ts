import type { Db } from '../db/connect.ts';
import { eventTypesByRecord } from '../select/records.ts';
import type { ComposeIssue, ComposeProposal, ComposeRecord } from './types.ts';

interface ProposalRow {
  id: number;
  source_id: string;
  run_id: string;
  record_ids_json: string;
  entity_id: string | null;
  product_entity_id: string | null;
  entity_name: string;
  lane: string | null;
  tags_json: string;
  reason: string | null;
  status: string;
  defer_count: number;
}

function parseIds(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function parseTags(value: string): string[] {
  return parseIds(value);
}

export function proposalFromRow(row: ProposalRow): ComposeProposal {
  return {
    id: row.id,
    sourceId: row.source_id,
    runId: row.run_id,
    recordIds: parseIds(row.record_ids_json),
    entityId: row.entity_id,
    productEntityId: row.product_entity_id,
    entityName: row.entity_name,
    lane: row.lane,
    tags: parseTags(row.tags_json),
    reason: row.reason,
  };
}

export function loadProposal(db: Db, id: number): ComposeProposal | null {
  const row = db
    .prepare(
      `SELECT id, source_id, run_id, record_ids_json, entity_id, product_entity_id,
              entity_name, lane, tags_json, reason, status, defer_count
         FROM selection_proposal
        WHERE id = ?`,
    )
    .get(id) as ProposalRow | undefined;
  return row ? proposalFromRow(row) : null;
}

/** Đề xuất đang chờ viết: `proposed` (chưa viết) và `compose_deferred` đã tới hạn thử lại. */
export function listComposeCandidates(
  db: Db,
  options: { sourceId?: string; limit?: number; now?: Date } = {},
): ComposeProposal[] {
  const limit = options.limit ?? 20;
  const nowIso = (options.now ?? new Date()).toISOString();
  const rows = db
    .prepare(
      `SELECT id, source_id, run_id, record_ids_json, entity_id, product_entity_id,
              entity_name, lane, tags_json, reason, status, defer_count
         FROM selection_proposal
        WHERE status IN ('proposed', 'compose_deferred')
          AND publish = 1
          AND (status = 'proposed' OR next_retry_at IS NULL OR next_retry_at <= ?)
          AND (? IS NULL OR source_id = ?)
        ORDER BY
          CASE status WHEN 'compose_deferred' THEN 0 ELSE 1 END,
          COALESCE(next_retry_at, '') ASC,
          id ASC
        LIMIT ?`,
    )
    .all(nowIso, options.sourceId ?? null, options.sourceId ?? null, limit) as ProposalRow[];
  return rows.map(proposalFromRow);
}

/** Đọc bản ghi của đề xuất từ đúng lần chạy đã chọn tin. */
export function loadProposalRecords(db: Db, proposal: ComposeProposal): ComposeRecord[] {
  if (proposal.recordIds.length === 0) return [];
  const placeholders = proposal.recordIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT record_id, source_id, external_id, title, text, quote, org_name, url,
              published_at, observed_at, starts_at, expires_at, deadline_at,
              metrics_json, attrs_json
         FROM source_record
        WHERE record_id IN (${placeholders})
        ORDER BY record_id`,
    )
    .all(...proposal.recordIds) as {
    record_id: string;
    source_id: string;
    external_id: string | null;
    title: string | null;
    text: string | null;
    quote: string | null;
    org_name: string | null;
    url: string | null;
    published_at: string | null;
    observed_at: string;
    starts_at: string | null;
    expires_at: string | null;
    deadline_at: string | null;
    metrics_json: string;
    attrs_json: string;
  }[];
  const eventTypes = eventTypesByRecord(
    db,
    rows.map((row) => row.record_id),
  );
  return rows.map((row) => ({
    recordId: row.record_id,
    sourceId: row.source_id,
    externalId: row.external_id,
    title: row.title,
    text: row.text,
    quote: row.quote,
    orgName: row.org_name,
    url: row.url,
    publishedAt: row.published_at,
    observedAt: row.observed_at,
    eventTypes: eventTypes.get(row.record_id) ?? [],
    metrics: jsonObject(row.metrics_json),
    attrs: jsonObject(row.attrs_json),
    dates: {
      published_at: row.published_at,
      observed_at: row.observed_at,
      starts_at: row.starts_at,
      expires_at: row.expires_at,
      deadline_at: row.deadline_at,
    },
  }));
}

function jsonObject(value: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

const RETRY_DELAY_MINUTES = [30, 120, 360, 720];

/**
 * Lý do hoãn viết lại được: `worker pipeline` thử lại ĐÚNG MỘT lần ở lần chạy kế.
 * Lỗi dữ liệu (`event_age`) và lỗi kiểm nền (number/name/negation/time…) không
 * bao giờ nằm trong danh sách này.
 */
export const REPAIRABLE_DEFER_REASONS: ReadonlySet<string> = new Set([
  'length',
  'voice',
  'shape',
]);

interface DeferredRow extends ProposalRow {
  last_error_json: string | null;
  pipeline_retry_count: number;
}

function deferReasonOf(row: DeferredRow): string | null {
  if (!row.last_error_json) return null;
  try {
    const parsed = JSON.parse(row.last_error_json) as { reason?: unknown };
    return typeof parsed.reason === 'string' ? parsed.reason : null;
  } catch {
    return null;
  }
}

/**
 * Đề xuất hoãn vì lý do sửa được, chưa dùng lượt thử lại giữa các lần chạy.
 * `pipeline_retry_count` (migration 015) tách riêng lượt này khỏi `defer_count`
 * trong một lượt viết, nên mỗi đề xuất chỉ được thử lại một lần.
 */
export function listRepairableDeferrals(
  db: Db,
  options: { sourceId?: string; limit?: number } = {},
): ComposeProposal[] {
  const limit = options.limit ?? 20;
  const rows = db
    .prepare(
      `SELECT id, source_id, run_id, record_ids_json, entity_id, product_entity_id,
              entity_name, lane, tags_json, reason, status, defer_count, last_error_json, pipeline_retry_count
         FROM selection_proposal
        WHERE status = 'compose_deferred'
          AND publish = 1
          AND pipeline_retry_count = 0
          AND (? IS NULL OR source_id = ?)
        ORDER BY id ASC`,
    )
    .all(options.sourceId ?? null, options.sourceId ?? null) as DeferredRow[];
  const out: ComposeProposal[] = [];
  for (const row of rows) {
    const reason = deferReasonOf(row);
    if (reason === null || !REPAIRABLE_DEFER_REASONS.has(reason)) continue;
    out.push(proposalFromRow(row));
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Đề xuất hoãn vì HẾT NGÂN SÁCH token trong ngày (`budget`). Đây không phải lỗi
 * nội dung: viết lại mỗi khi còn ngân sách, không tốn lượt thử lại của
 * `pipeline_retry_count` (CPO 08/12/2026: 20 tin hoãn vì hết trần không được thử lại).
 */
export function listBudgetDeferrals(
  db: Db,
  options: { sourceId?: string; limit?: number } = {},
): ComposeProposal[] {
  const limit = options.limit ?? 20;
  if (limit <= 0) return [];
  const rows = db
    .prepare(
      `SELECT id, source_id, run_id, record_ids_json, entity_id, product_entity_id,
              entity_name, lane, tags_json, reason, status, defer_count, last_error_json, pipeline_retry_count
         FROM selection_proposal
        WHERE status = 'compose_deferred'
          AND publish = 1
          AND (? IS NULL OR source_id = ?)
        ORDER BY id ASC`,
    )
    .all(options.sourceId ?? null, options.sourceId ?? null) as DeferredRow[];
  const out: ComposeProposal[] = [];
  for (const row of rows) {
    if (deferReasonOf(row) !== 'budget') continue;
    out.push(proposalFromRow(row));
    if (out.length >= limit) break;
  }
  return out;
}

/** Đánh dấu đã dùng lượt thử lại duy nhất; gọi TRƯỚC khi viết lại. */
export function markPipelineRetry(db: Db, proposalId: number): boolean {
  const info = db
    .prepare(
      `UPDATE selection_proposal
          SET pipeline_retry_count = pipeline_retry_count + 1
        WHERE id = ? AND status = 'compose_deferred' AND pipeline_retry_count = 0`,
    )
    .run(proposalId);
  return info.changes === 1;
}

/** Ghi trạng thái hoãn thật: đếm lần, lý do JSON, hẹn thử lại có giãn cách. */
export function markComposeDeferred(
  db: Db,
  proposalId: number,
  reason: string,
  issues: ComposeIssue[],
  now: Date,
): { deferCount: number; nextRetryAt: string } {
  const row = db
    .prepare('SELECT defer_count FROM selection_proposal WHERE id = ?')
    .get(proposalId) as { defer_count: number } | undefined;
  const deferCount = (row?.defer_count ?? 0) + 1;
  const delay = RETRY_DELAY_MINUTES[Math.min(deferCount - 1, RETRY_DELAY_MINUTES.length - 1)] ?? 720;
  const nextRetryAt = new Date(now.getTime() + delay * 60_000).toISOString();
  const payload = JSON.stringify({
    reason,
    at: now.toISOString(),
    issues,
  });
  db.prepare(
    `UPDATE selection_proposal
        SET status = 'compose_deferred',
            defer_count = ?,
            next_retry_at = ?,
            last_error_json = ?
      WHERE id = ?`,
  ).run(deferCount, nextRetryAt, payload.slice(0, 20_000), proposalId);
  return { deferCount, nextRetryAt };
}
