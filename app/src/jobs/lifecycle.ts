import { createHash } from 'node:crypto';
import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';

/**
 * Dùng chung cho `purge` và `dsar` (kien-truc/05 §4.7): xoá văn bản bản ghi,
 * câu trích, thẻ liên quan, vector và FTS — cùng một chỗ để hai đường không lệch.
 */

export const MAX_QUOTE_CHARS = 300;

export function truncateQuote(quote: string | null): string | null {
  if (quote === null) return null;
  return quote.length > MAX_QUOTE_CHARS ? quote.slice(0, MAX_QUOTE_CHARS) : quote;
}

export interface ScrubRecordOptions {
  now: Date;
  /** `purge` giữ câu trích ≤ 300 ký tự; `dsar` xoá cả câu trích. */
  keepQuote: boolean;
}

export interface ScrubbedRecord {
  recordId: string;
  sourceId: string;
  envelopeId: string | null;
  runId: string | null;
}

interface RecordRow {
  record_id: string;
  source_id: string;
  quote: string | null;
  envelope_id: string | null;
  run_id: string | null;
}

/** Xoá văn bản/tiêu đề của một bản ghi; trả thông tin để xoá phong bì/tệp thô. */
export function scrubRecordText(
  db: Db,
  recordId: string,
  options: ScrubRecordOptions,
): ScrubbedRecord | null {
  const row = db
    .prepare(
      `SELECT record_id, source_id, quote, envelope_id, run_id
         FROM source_record WHERE record_id = ?`,
    )
    .get(recordId) as RecordRow | undefined;
  if (!row) return null;

  const at = options.now.toISOString();
  db.prepare(
    `UPDATE source_record
        SET text = NULL,
            title = NULL,
            quote = ?,
            purged_at = COALESCE(purged_at, ?)
      WHERE record_id = ?`,
  ).run(options.keepQuote ? truncateQuote(row.quote) : null, at, recordId);

  if (row.envelope_id) {
    db.prepare(
      `UPDATE raw_envelope
          SET purged_at = COALESCE(purged_at, ?),
              storage_path = NULL
        WHERE envelope_id = ?`,
    ).run(at, row.envelope_id);
  }

  return {
    recordId: row.record_id,
    sourceId: row.source_id,
    envelopeId: row.envelope_id,
    runId: row.run_id,
  };
}

interface CardRow {
  id: number;
  record_ids_json: string;
}

/** Mã thẻ có `record_ids_json` chứa một trong các bản ghi. */
export function cardsReferencing(db: Db, recordIds: string[]): number[] {
  if (recordIds.length === 0) return [];
  const wanted = new Set(recordIds);
  const rows = db.prepare('SELECT id, record_ids_json FROM card').all() as CardRow[];
  const ids: number[] = [];
  for (const row of rows) {
    let refs: unknown;
    try {
      refs = JSON.parse(row.record_ids_json);
    } catch {
      continue;
    }
    if (!Array.isArray(refs)) continue;
    if (refs.some((ref) => typeof ref === 'string' && wanted.has(ref))) ids.push(row.id);
  }
  return ids;
}

/** Xoá dòng FTS (vi/en) và vector của thẻ. Phải gọi trước khi xoá dòng `card`. */
export function deleteCardIndexes(db: Db, cardIds: number[]): void {
  if (cardIds.length === 0) return;
  const delVi = db.prepare('DELETE FROM fts_card_vi WHERE rowid = ?');
  const delEn = db.prepare('DELETE FROM fts_card_en WHERE rowid = ?');
  const delVec = db.prepare('DELETE FROM vec_card_eg2_768 WHERE card_id = ?');
  for (const id of cardIds) {
    delVi.run(id);
    delEn.run(id);
    delVec.run(id);
  }
}

/** Bia mộ thẻ (purge): giữ dòng `card` nhưng không đăng lại, và xoá chữ của thẻ. */
export function markCardsRemoved(
  db: Db,
  cardIds: number[],
  now: Date,
  reason: string,
): void {
  if (cardIds.length === 0) return;
  const at = now.toISOString();
  const stmt = db.prepare(
    `UPDATE card
        SET status = 'removed', removed_reason = ?, removed_at = ?, updated_at = ?,
            headline_vi = NULL, body_vi = NULL, consequence_vi = NULL
      WHERE id = ?`,
  );
  for (const id of cardIds) stmt.run(reason, at, at, id);
}

/** Xoá hẳn thẻ (dsar): mọi thứ liên quan tới người phải biến mất. */
export function deleteCards(db: Db, cardIds: number[]): void {
  if (cardIds.length === 0) return;
  deleteCardIndexes(db, cardIds);
  const stmt = db.prepare('DELETE FROM card WHERE id = ?');
  for (const id of cardIds) stmt.run(id);
}

/** Xoá dấu vết của bản ghi trong phong bì và sự kiện (dsar/purge). */
export function scrubEvidence(
  db: Db,
  recordIds: string[],
  now: Date,
): { envelopes: number; events: number } {
  if (recordIds.length === 0) return { envelopes: 0, events: 0 };
  const marks = recordIds.map(() => '?').join(',');
  const at = now.toISOString();

  const envelopeIds = (
    db
      .prepare(
        `SELECT DISTINCT envelope_id FROM source_record
          WHERE record_id IN (${marks}) AND envelope_id IS NOT NULL`,
      )
      .all(...recordIds) as { envelope_id: string }[]
  ).map((row) => row.envelope_id);

  const markEnvelope = db.prepare(
    `UPDATE raw_envelope
        SET request_json = NULL, purged_at = COALESCE(purged_at, ?)
      WHERE envelope_id = ?`,
  );
  for (const envelopeId of envelopeIds) markEnvelope.run(at, envelopeId);

  const deleted = db
    .prepare(`DELETE FROM event WHERE record_id IN (${marks})`)
    .run(...recordIds).changes;

  return { envelopes: envelopeIds.length, events: deleted };
}

/** Bản ghi khớp một link (dsar theo link). */
export function findRecordIdsByLink(db: Db, link: string): string[] {
  const rows = db
    .prepare(
      `SELECT record_id FROM source_record
        WHERE url = ? OR lookup_hint = ?
        ORDER BY record_id`,
    )
    .all(link, link) as { record_id: string }[];
  return rows.map((row) => row.record_id);
}

/** Bản ghi khớp một tác giả/handle trong `attrs_json` (dsar theo người). */
export function findRecordIdsByAuthor(db: Db, author: string): string[] {
  const rows = db
    .prepare(
      `SELECT record_id FROM source_record
        WHERE json_extract(attrs_json, '$.author') = ?
           OR json_extract(attrs_json, '$.author_name') = ?
           OR json_extract(attrs_json, '$.handle') = ?
           OR json_extract(attrs_json, '$.owner') = ?
        ORDER BY record_id`,
    )
    .all(author, author, author, author) as { record_id: string }[];
  return rows.map((row) => row.record_id);
}

export interface AddDeletionRequestInput {
  url?: string | null;
  author?: string | null;
  by: string;
  now?: Date;
}

/**
 * Ghi yêu cầu xoá: lưu sha256 của tham chiếu + loại; tham chiếu gốc (link/tác
 * giả) chỉ giữ tạm để tìm bản ghi lúc xử lý và bị xoá khi yêu cầu hoàn tất.
 * Hạn = +72 giờ. Người gửi phải nằm trong `humans` (kiểm ở CLI).
 */
export function addDeletionRequest(
  db: Db,
  input: AddDeletionRequestInput,
): { id: string; dueAt: string } {
  const now = input.now ?? new Date();
  const url = input.url && input.url.trim() !== '' ? input.url.trim() : null;
  const author = input.author && input.author.trim() !== '' ? input.author.trim() : null;
  if ((url === null) === (author === null)) {
    throw new Error('dsar: phải chọn đúng một trong --url hoặc --author');
  }
  const kind = url !== null ? 'url' : 'author';
  const value = (url ?? author) as string;
  const subjectHash = createHash('sha256').update(`${kind}\n${value}`).digest('hex');
  const dueAt = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();
  const id = `dsar-${createHash('sha256')
    .update(`${subjectHash}\n${now.toISOString()}`)
    .digest('hex')
    .slice(0, 16)}`;
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES (?, ?, ?, ?, 'open', ?, ?)`,
  ).run(
    id,
    subjectHash,
    now.toISOString(),
    dueAt,
    JSON.stringify(url !== null ? { link: url } : { author }),
    now.toISOString(),
  );
  insertAudit(db, {
    ts: now.toISOString(),
    actor: input.by,
    action: 'dsar_request',
    objectType: 'deletion_request',
    objectId: id,
    detail: { kind, dueAt },
  });
  return { id, dueAt };
}
