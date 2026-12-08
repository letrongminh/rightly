import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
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
  /**
   * DSAR theo người: xoá cả định danh tác giả trong `attrs_json` và
   * `lookup_hint` để yêu cầu lần hai không tìm lại được. Chỉ giữ số liệu
   * tổng hợp không định danh.
   */
  nullAuthorFields?: boolean;
}

/** Khoá `attrs_json` mang định danh tác giả/chủ sở hữu. */
export const AUTHOR_ATTR_KEYS = ['author', 'author_name', 'handle', 'owner', 'username'] as const;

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
  attrs_json: string | null;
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
      `SELECT record_id, source_id, quote, attrs_json, envelope_id, run_id
         FROM source_record WHERE record_id = ?`,
    )
    .get(recordId) as RecordRow | undefined;
  if (!row) return null;

  const at = options.now.toISOString();
  let attrsJson = row.attrs_json;
  if (options.nullAuthorFields && attrsJson) {
    try {
      const parsed = JSON.parse(attrsJson) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const attrs = { ...(parsed as Record<string, unknown>) };
        for (const key of AUTHOR_ATTR_KEYS) delete attrs[key];
        attrsJson = JSON.stringify(attrs);
      }
    } catch {
      // attrs_json hỏng: xoá hẳn để không còn định danh kẹt lại.
      attrsJson = '{}';
    }
  }
  db.prepare(
    `UPDATE source_record
        SET text = NULL,
            title = NULL,
            quote = ?,
            attrs_json = ?,
            lookup_hint = CASE WHEN ? = 1 THEN NULL ELSE lookup_hint END,
            purged_at = COALESCE(purged_at, ?)
      WHERE record_id = ?`,
  ).run(
    options.keepQuote ? truncateQuote(row.quote) : null,
    attrsJson,
    options.nullAuthorFields ? 1 : 0,
    at,
    recordId,
  );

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
  // Mọi bảng trỏ tới `card` phải được dọn trước, nếu không khoá ngoại chặn DSAR (E2-S1):
  //  - dữ liệu người đọc gắn với thẻ: xoá (phản hồi, lưu, link chia sẻ, câu nối cá nhân);
  //  - vị trí trong số và đính chính: xoá (thẻ không còn tồn tại để hiện);
  //  - lượt đọc, đề xuất chọn, lượt viết: giữ dòng (số liệu, truy vết) nhưng bỏ mã thẻ.
  // `agent_action.card_id` không có khoá ngoại và bảng chỉ thêm: không đụng.
  const steps = [
    'DELETE FROM card_feedback WHERE card_id = ?',
    'DELETE FROM saved_card WHERE card_id = ?',
    'DELETE FROM share_link WHERE card_id = ?',
    'DELETE FROM personal_clause WHERE card_id = ?',
    'DELETE FROM issue_correction WHERE card_id = ?',
    'DELETE FROM issue_card WHERE card_id = ?',
    'DELETE FROM entity_card_product WHERE card_id = ?',
    'UPDATE read_event SET card_id = NULL WHERE card_id = ?',
    'UPDATE selection_proposal SET card_id = NULL WHERE card_id = ?',
    'UPDATE compose_batch SET card_id = NULL WHERE card_id = ?',
    'DELETE FROM card WHERE id = ?',
  ].map((sql) => db.prepare(sql));
  for (const id of cardIds) {
    for (const step of steps) step.run(id);
  }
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

  // Sự kiện trích bản ghi ở BẤT KỲ vị trí evidence[] (bảng event_evidence do
  // lúc nhập ghi), hoặc cột record_id cũ. Xoá dòng chứng cứ trước cho chắc,
  // kể cả khi bảng chưa khai ON DELETE CASCADE.
  const eventIds = new Set<string>();
  const byColumn = db
    .prepare(`SELECT event_id FROM event WHERE record_id IN (${marks})`)
    .all(...recordIds) as { event_id: string }[];
  for (const row of byColumn) eventIds.add(row.event_id);
  const byEvidence = db
    .prepare(
      `SELECT DISTINCT event_id FROM event_evidence WHERE record_id IN (${marks})`,
    )
    .all(...recordIds) as { event_id: string }[];
  for (const row of byEvidence) eventIds.add(row.event_id);

  let deleted = 0;
  const deleteEvidence = db.prepare('DELETE FROM event_evidence WHERE event_id = ?');
  const deleteEvent = db.prepare('DELETE FROM event WHERE event_id = ?');
  for (const eventId of eventIds) {
    deleteEvidence.run(eventId);
    deleted += deleteEvent.run(eventId).changes;
  }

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

/** Tệp JSON của một lần chạy mà DSAR phải viết lại. */
export const DSAR_FILE_KINDS = [
  'raw',
  'normalized',
  'records',
  'events',
  'envelopes',
  'quarantine',
  'curated',
] as const;

/** Một bản ghi trong tệp tham chiếu tới định danh nào đó (đệ quy). */
function referencesIdentity(value: unknown, identities: Set<string>): boolean {
  if (typeof value === 'string') return identities.has(value);
  if (typeof value === 'number' || typeof value === 'bigint') {
    return identities.has(String(value));
  }
  if (Array.isArray(value)) {
    return value.some((item) => referencesIdentity(item, identities));
  }
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some((item) =>
      referencesIdentity(item, identities),
    );
  }
  return false;
}

export interface SourceFileScrub {
  sourceId: string;
  /** `null` = mọi lần chạy của nguồn (bản ghi không có run_id). */
  runIds: (string | null)[];
  /** Mã bản ghi, external_id và url của đối tượng cần xoá. */
  identities: string[];
}

/**
 * DSAR: viết lại tệp JSON của các lần chạy bị ảnh hưởng, bỏ mọi mục tham chiếu
 * tới đối tượng — độc lập `purge.deleteFiles` (yêu cầu xoá phải xong trong 72
 * giờ, không chờ 30 ngày). Chỉ đụng trong `dataDir` cấu hình; ghi tệp tạm rồi
 * đổi tên để không để lại tệp nửa vời.
 */
export function scrubSourceFiles(
  dataDir: string | null,
  entries: SourceFileScrub[],
): { files: number; removed: number } {
  if (dataDir === null) return { files: 0, removed: 0 };
  const root = resolve(dataDir);
  const insideRoot = (path: string): boolean => path === root || path.startsWith(root + sep);

  // Gộp theo nguồn: nhiều bản ghi cùng nguồn, có thể khác lần chạy.
  const perSource = new Map<
    string,
    { runIds: Set<string>; allRuns: boolean; identities: Set<string> }
  >();
  for (const entry of entries) {
    let bucket = perSource.get(entry.sourceId);
    if (!bucket) {
      bucket = { runIds: new Set(), allRuns: false, identities: new Set() };
      perSource.set(entry.sourceId, bucket);
    }
    for (const runId of entry.runIds) {
      if (runId === null) bucket.allRuns = true;
      else bucket.runIds.add(runId);
    }
    for (const value of entry.identities) {
      if (typeof value === 'string' && value !== '') bucket.identities.add(value);
    }
  }

  let files = 0;
  let removed = 0;
  for (const [sourceId, bucket] of perSource) {
    if (bucket.identities.size === 0) continue;
    const dir = resolve(root, sourceId);
    if (!insideRoot(dir) || !existsSync(dir)) continue;

    const targets: string[] = [];
    if (bucket.allRuns) {
      for (const name of readdirSync(dir)) {
        if (
          DSAR_FILE_KINDS.some((kind) => name.startsWith(`${kind}-`)) &&
          name.endsWith('.json')
        ) {
          targets.push(name);
        }
      }
    } else {
      for (const runId of bucket.runIds) {
        for (const kind of DSAR_FILE_KINDS) targets.push(`${kind}-${runId}.json`);
      }
    }

    for (const name of targets) {
      const file = resolve(dir, name);
      if (!insideRoot(file) || !existsSync(file)) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown;
      } catch {
        continue;
      }
      if (!Array.isArray(parsed)) continue;
      const kept = parsed.filter((item) => !referencesIdentity(item, bucket.identities));
      if (kept.length === parsed.length) continue;
      const temp = `${file}.tmp-${process.pid}-${Date.now()}`;
      writeFileSync(temp, JSON.stringify(kept), 'utf8');
      renameSync(temp, file);
      files += 1;
      removed += parsed.length - kept.length;
    }
  }
  return { files, removed };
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
