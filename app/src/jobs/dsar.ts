import { createHash } from 'node:crypto';
import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import {
  cardsReferencing,
  deleteCards,
  findRecordIdsByAuthor,
  findRecordIdsByLink,
  scrubEvidence,
  scrubRecordText,
} from './lifecycle.ts';

/**
 * Việc `dsar` (kien-truc/05 §4.7, prd/06 điều #4): yêu cầu xoá theo người hay
 * link → xoá văn bản, câu trích, thẻ liên quan, vector, FTS trong ≤ 72 giờ;
 * ghi `audit_log` và đặt bia mộ (tombstone_hash).
 *
 * Nguồn xác định bản ghi nằm trong `deletion_request.downstream_json`:
 *   { "recordIds": ["..."] }  hoặc  { "link": "https://..." } / { "url": "..." }
 * Không xác định được bản ghi nào thì đánh dấu `rejected` kèm lý do — không
 * đánh dấu xong khi chưa xoá gì.
 */

export interface DsarOptions {
  now?: Date;
  dry?: boolean;
  log?: (message: string) => void;
}

export interface DsarResult {
  requestId: string;
  status: 'done' | 'rejected' | 'skipped';
  records: number;
  /** Phong bì có `request_json` bị xoá. */
  envelopes: number;
  /** Sự kiện bị xoá vì chỉ dựa vào bản ghi đã xoá. */
  events: number;
  cards: number;
  reason?: string;
  /** Hoàn tất sau hạn 72 giờ (vẫn ghi để người vận hành thấy). */
  late?: boolean;
}

interface DeletionRow {
  id: string;
  subject_ref_hash: string;
  received_at: string;
  due_at: string;
  status: string;
  downstream_json: string;
}

interface Downstream {
  recordIds?: unknown;
  link?: unknown;
  url?: unknown;
  author?: unknown;
}

function recordIdsFromRow(db: Db, row: DeletionRow): string[] {
  let payload: Downstream = {};
  try {
    const parsed = JSON.parse(row.downstream_json) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      payload = parsed as Downstream;
    }
  } catch {
    payload = {};
  }

  const ids = Array.isArray(payload.recordIds)
    ? payload.recordIds.filter((value): value is string => typeof value === 'string' && value !== '')
    : [];
  if (ids.length > 0) return ids;

  const link =
    typeof payload.link === 'string' && payload.link !== ''
      ? payload.link
      : typeof payload.url === 'string' && payload.url !== ''
        ? payload.url
        : null;
  if (link !== null) return findRecordIdsByLink(db, link);
  if (typeof payload.author === 'string' && payload.author !== '') {
    return findRecordIdsByAuthor(db, payload.author);
  }
  return [];
}

function finish(
  db: Db,
  row: DeletionRow,
  now: Date,
  status: 'done' | 'rejected',
  detail: Record<string, unknown>,
): void {
  const at = now.toISOString();
  const tombstone =
    status === 'done'
      ? createHash('sha256').update(`${row.subject_ref_hash}\n${at}`).digest('hex')
      : null;
  const merged = (() => {
    let parsed: Record<string, unknown> = {};
    try {
      const value = JSON.parse(row.downstream_json) as unknown;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        parsed = { ...(value as Record<string, unknown>) };
      }
    } catch {
      parsed = {};
    }
    // Không giữ chính tham chiếu (link/tác giả) sau khi đã xử lý: chỉ cần băm.
    delete parsed.link;
    delete parsed.url;
    delete parsed.author;
    parsed.result = detail;
    return parsed;
  })();

  db.prepare(
    `UPDATE deletion_request
        SET status = ?, completed_at = ?, tombstone_hash = ?, downstream_json = ?
      WHERE id = ?`,
  ).run(status, at, tombstone, JSON.stringify(merged), row.id);

  insertAudit(db, {
    ts: at,
    actor: 'system',
    action: status === 'done' ? 'dsar_done' : 'dsar_rejected',
    objectType: 'deletion_request',
    objectId: row.id,
    detail: { ...detail, dueAt: row.due_at, late: now.getTime() > Date.parse(row.due_at) },
  });
}

export function processDeletionRequest(
  db: Db,
  requestId: string,
  options: DsarOptions = {},
): DsarResult {
  const now = options.now ?? new Date();
  const log = options.log ?? (() => undefined);
  const row = db
    .prepare(
      `SELECT id, subject_ref_hash, received_at, due_at, status, downstream_json
         FROM deletion_request WHERE id = ?`,
    )
    .get(requestId) as DeletionRow | undefined;
  if (!row) throw new Error(`Không có yêu cầu xoá ${requestId}`);
  if (row.status !== 'open' && row.status !== 'in_progress') {
    return {
      requestId,
      status: 'skipped',
      records: 0,
      envelopes: 0,
      events: 0,
      cards: 0,
      reason: row.status,
    };
  }

  const recordIds = recordIdsFromRow(db, row);
  if (recordIds.length === 0) {
    if (options.dry) {
      return {
        requestId,
        status: 'skipped',
        records: 0,
        envelopes: 0,
        events: 0,
        cards: 0,
        reason: 'dry',
      };
    }
    db.transaction(() => {
      finish(db, row, now, 'rejected', { reason: 'no_matching_records' });
    }).immediate();
    log(`[dsar] ${requestId}: không xác định được bản ghi — đánh dấu rejected`);
    return {
      requestId,
      status: 'rejected',
      records: 0,
      envelopes: 0,
      events: 0,
      cards: 0,
      reason: 'no_matching_records',
    };
  }

  if (options.dry) {
    return {
      requestId,
      status: 'skipped',
      records: recordIds.length,
      envelopes: 0,
      events: 0,
      cards: 0,
      reason: 'dry',
    };
  }

  let cards = 0;
  let envelopes = 0;
  let events = 0;
  let scrubbed: string[] = [];
  db.transaction(() => {
    for (const recordId of recordIds) {
      const done = scrubRecordText(db, recordId, { now, keepQuote: false });
      if (done) scrubbed.push(done.recordId);
    }
    if (scrubbed.length === 0) {
      finish(db, row, now, 'rejected', { reason: 'no_matching_records' });
      return;
    }
    const evidence = scrubEvidence(db, scrubbed, now);
    envelopes = evidence.envelopes;
    events = evidence.events;
    const cardIds = cardsReferencing(db, scrubbed);
    if (cardIds.length > 0) {
      deleteCards(db, cardIds);
      cards = cardIds.length;
    }
    const late = now.getTime() > Date.parse(row.due_at);
    finish(db, row, now, 'done', {
      records: scrubbed.length,
      envelopes,
      events,
      cards,
      recordIds: scrubbed,
      late,
    });
  }).immediate();

  if (scrubbed.length === 0) {
    log(`[dsar] ${requestId}: không có bản ghi nào thực sự bị xoá — đánh dấu rejected`);
    return {
      requestId,
      status: 'rejected',
      records: 0,
      envelopes: 0,
      events: 0,
      cards: 0,
      reason: 'no_matching_records',
    };
  }

  const late = now.getTime() > Date.parse(row.due_at);
  log(
    `[dsar] ${requestId}: xoá ${scrubbed.length} bản ghi, ${envelopes} phong bì, ` +
      `${events} sự kiện, ${cards} thẻ` +
      (late ? ' (quá hạn 72 giờ)' : ''),
  );
  return {
    requestId,
    status: 'done',
    records: scrubbed.length,
    envelopes,
    events,
    cards,
    late,
  };
}

/** Chạy mọi yêu cầu đang mở, sớm nhất trước. */
export function processOpenDeletionRequests(
  db: Db,
  options: DsarOptions & { limit?: number } = {},
): DsarResult[] {
  const rows = db
    .prepare(
      `SELECT id FROM deletion_request
        WHERE status IN ('open', 'in_progress')
        ORDER BY due_at ASC
        LIMIT ?`,
    )
    .all(options.limit ?? 50) as { id: string }[];
  return rows.map((row) => processDeletionRequest(db, row.id, options));
}
