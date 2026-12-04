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
  scrubSourceFiles,
} from './lifecycle.ts';
import type { SourceFileScrub } from './lifecycle.ts';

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
  /** Gốc `data/` cấu hình; DSAR viết lại tệp của các lần chạy bị ảnh hưởng. */
  dataDir?: string | null;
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
  /** Số tệp JSON dưới `data/` đã viết lại (bỏ mục của đối tượng). */
  files: number;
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

/** Dựng danh tính tệp cho từng bản ghi vừa xoá, rồi viết lại tệp của lần chạy. */
function scrubDataFiles(
  db: Db,
  dataDir: string | null,
  recordIds: string[],
  log: (message: string) => void,
): { files: number; removed: number } {
  if (dataDir === null || recordIds.length === 0) return { files: 0, removed: 0 };
  const marks = recordIds.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT record_id, source_id, external_id, url, lookup_hint, envelope_id, run_id
         FROM source_record WHERE record_id IN (${marks})`,
    )
    .all(...recordIds) as {
    record_id: string;
    source_id: string;
    external_id: string | null;
    url: string | null;
    lookup_hint: string | null;
    envelope_id: string | null;
    run_id: string | null;
  }[];

  const entries: SourceFileScrub[] = rows.map((row) => {
    const identities = new Set<string>();
    const add = (value: string | null): void => {
      if (typeof value === 'string' && value !== '') identities.add(value);
    };
    add(row.record_id);
    add(row.external_id);
    add(row.url);
    add(row.lookup_hint);
    add(row.envelope_id);
    // record_id dạng `<nguồn>:<external>:<phiên bản>:<ánh xạ>`; external có thể
    // kèm tiền tố chủ sở hữu. Thêm cả phần sau dấu ':' để khớp id thô.
    const parts = row.record_id.split(':');
    const external = parts.length > 1 ? parts[1] : undefined;
    if (external) {
      add(external);
      const slash = external.lastIndexOf('/');
      if (slash >= 0) add(external.slice(slash + 1));
    }
    return {
      sourceId: row.source_id,
      runIds: [row.run_id],
      identities: [...identities],
    };
  });

  const result = scrubSourceFiles(dataDir, entries);
  log(`[dsar] viết lại ${result.files} tệp, bỏ ${result.removed} mục`);
  return result;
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
      files: 0,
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
        files: 0,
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
      files: 0,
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
      files: 0,
      reason: 'dry',
    };
  }

  let cards = 0;
  let envelopes = 0;
  let events = 0;
  let files = 0;
  let scrubbed: string[] = [];
  db.transaction(() => {
    for (const recordId of recordIds) {
      // DSAR theo người: xoá cả định danh tác giả trong attrs_json/lookup_hint.
      const done = scrubRecordText(db, recordId, {
        now,
        keepQuote: false,
        nullAuthorFields: true,
      });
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
    // Viết lại tệp JSON NGAY trong giao dịch: tệp lỗi thì cả yêu cầu chưa
    // được đánh dấu xong, vòng sau xử lý lại (vẫn trong hạn 72 giờ).
    files = scrubDataFiles(db, options.dataDir ?? null, scrubbed, log).files;
    const late = now.getTime() > Date.parse(row.due_at);
    // Audit chỉ giữ số đếm + số tệp, không giữ mã bản ghi/đường dẫn.
    finish(db, row, now, 'done', {
      records: scrubbed.length,
      envelopes,
      events,
      cards,
      files,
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
      files: 0,
      reason: 'no_matching_records',
    };
  }

  const late = now.getTime() > Date.parse(row.due_at);
  log(
    `[dsar] ${requestId}: xoá ${scrubbed.length} bản ghi, ${envelopes} phong bì, ` +
      `${events} sự kiện, ${cards} thẻ, ${files} tệp` +
      (late ? ' (quá hạn 72 giờ)' : ''),
  );
  return {
    requestId,
    status: 'done',
    records: scrubbed.length,
    envelopes,
    events,
    cards,
    files,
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
