import { existsSync, unlinkSync } from 'node:fs';
import { isAbsolute, resolve, sep } from 'node:path';
import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import {
  cardsReferencing,
  deleteCardIndexes,
  markCardsRemoved,
  scrubEvidence,
  scrubRecordText,
} from './lifecycle.ts';

/**
 * Việc `purge` (kien-truc/05 §4.7, prd/04 §5): nguồn Xám quá `days` ngày thì
 * xoá văn bản bản ghi (giữ câu trích ≤ 300 ký tự, link, nhãn), đánh dấu phong
 * bì, gỡ thẻ liên quan khỏi feed (bia mộ) và xoá vector + FTS của thẻ.
 *
 * Tệp thô dưới `data/` chỉ bị xoá khi `deleteFiles = true` (mặc định tắt cho
 * tới khi chạy trên máy chủ có `data/` thật); test dùng thư mục tạm. Chỉ xoá
 * tệp của một lần chạy khi MỌI bản ghi của lần chạy đó đã quá hạn.
 */

export interface PurgeOptions {
  now?: Date;
  days: number;
  deleteFiles: boolean;
  /** gốc `data/`; chỉ dùng khi `deleteFiles`. */
  dataDir?: string | null;
  dry?: boolean;
  /** Số bản ghi tối đa mỗi lần (mặc định 5000). */
  limit?: number;
  log?: (message: string) => void;
}

export interface PurgeResult {
  /** Số bản ghi đã xoá văn bản. */
  records: number;
  /** Số phong bì đã đánh dấu (bản ghi + quá hạn lưu). */
  envelopes: number;
  /** Số sự kiện bị xoá vì chỉ dựa vào bản ghi đã xoá. */
  events: number;
  /** Số thẻ bị gỡ khỏi feed. */
  cards: number;
  /** Tệp thô quá hạn: đã xoá khi deleteFiles, hoặc liệt kê để xử lý tay. */
  files: string[];
  cutoff: string;
}

interface ExpiredRecord {
  record_id: string;
  source_id: string;
  run_id: string | null;
  envelope_id: string | null;
}

interface ExpiredEnvelope {
  envelope_id: string;
  source_id: string;
  storage_path: string | null;
  provider_run_id: string | null;
}

/** Tệp của một lần chạy có thể chứa văn bản thô/normalized. */
function runFiles(sourceId: string, runId: string): string[] {
  return ['raw', 'records', 'normalized', 'envelopes', 'quarantine', 'curated'].map(
    (kind) => `${sourceId}/${kind}-${runId}.json`,
  );
}

export function purgeExpired(db: Db, options: PurgeOptions): PurgeResult {
  const now = options.now ?? new Date();
  const log = options.log ?? (() => undefined);
  const limit = options.limit ?? 5000;
  const cutoff = new Date(now.getTime() - options.days * 86_400_000).toISOString();

  const rows = db
    .prepare(
      `SELECT r.record_id, r.source_id, r.run_id, r.envelope_id
         FROM source_record r
         JOIN source s ON s.id = r.source_id
        WHERE s.tier = 'grey'
          AND r.observed_at < ?
          AND r.purged_at IS NULL
        ORDER BY r.observed_at ASC
        LIMIT ?`,
    )
    .all(cutoff, limit) as ExpiredRecord[];

  const expiredEnvelopes = db
    .prepare(
      `SELECT e.envelope_id, e.source_id, e.storage_path, e.provider_run_id
         FROM raw_envelope e
         JOIN source s ON s.id = e.source_id
        WHERE s.tier = 'grey'
          AND e.expires_at < ?
        ORDER BY e.expires_at ASC
        LIMIT ?`,
    )
    .all(now.toISOString(), limit) as ExpiredEnvelope[];

  const dataDir = options.dataDir ? resolve(options.dataDir) : null;
  const runKeys = new Map<string, { sourceId: string; runId: string }>();
  for (const row of rows) {
    if (!row.run_id) continue;
    runKeys.set(`${row.source_id}\n${row.run_id}`, {
      sourceId: row.source_id,
      runId: row.run_id,
    });
  }

  const candidates: { path: string; runKey: string | null }[] = [];
  const pushInsideDataDir = (path: string, runKey: string | null): void => {
    if (dataDir === null) return;
    const candidate = isAbsolute(path) ? resolve(path) : resolve(dataDir, path);
    if (candidate !== dataDir && !candidate.startsWith(dataDir + sep)) {
      log(`[purge] bỏ qua đường dẫn ngoài data/: ${path}`);
      return;
    }
    candidates.push({ path: candidate, runKey });
  };
  for (const { sourceId, runId } of runKeys.values()) {
    const runKey = `${sourceId}/${runId}`;
    for (const name of runFiles(sourceId, runId)) pushInsideDataDir(name, runKey);
  }
  for (const envelope of expiredEnvelopes) {
    if (!envelope.storage_path) continue;
    // Tệp theo đường dẫn phong bì cũng phải chịu luật "mọi bản ghi của lần chạy
    // đã quá hạn" — không xoá tệp còn dữ liệu của bản ghi chưa hết hạn.
    const runKey = envelope.provider_run_id
      ? `${envelope.source_id}/${envelope.provider_run_id}`
      : null;
    pushInsideDataDir(envelope.storage_path, runKey);
  }
  const filePaths = candidates.map((entry) => entry.path);

  // Chỉ xoá tệp khi mọi bản ghi của lần chạy đều quá hạn (kể cả khi chạy thử):
  // tránh mất dữ liệu còn hạn.
  const fullyPurged = new Set<string>();
  for (const { sourceId, runId } of runKeys.values()) {
    const remaining = db
      .prepare(
        `SELECT COUNT(*) AS n FROM source_record
          WHERE source_id = ? AND run_id = ?
            AND purged_at IS NULL AND observed_at >= ?`,
      )
      .get(sourceId, runId, cutoff) as { n: number };
    if (remaining.n === 0) fullyPurged.add(`${sourceId}/${runId}`);
  }
  const deletable = candidates.filter(
    (entry) => entry.runKey === null || fullyPurged.has(entry.runKey),
  );

  if (options.dry) {
    return {
      records: rows.length,
      envelopes: expiredEnvelopes.length,
      events: 0,
      cards: 0,
      files: deletable.map((entry) => entry.path),
      cutoff,
    };
  }

  const recordIds = rows.map((row) => row.record_id);
  let cards = 0;
  let envelopes = 0;
  let events = 0;
  const touchedEnvelopes = new Set<string>();

  db.transaction(() => {
    for (const row of rows) {
      const scrubbed = scrubRecordText(db, row.record_id, { now, keepQuote: true });
      if (scrubbed?.envelopeId) touchedEnvelopes.add(scrubbed.envelopeId);
    }
    const evidence = scrubEvidence(db, recordIds, now);
    events = evidence.events;
    const markEnvelope = db.prepare(
      `UPDATE raw_envelope SET purged_at = COALESCE(purged_at, ?) WHERE envelope_id = ?`,
    );
    for (const envelope of expiredEnvelopes) {
      markEnvelope.run(now.toISOString(), envelope.envelope_id);
      touchedEnvelopes.add(envelope.envelope_id);
    }
    envelopes = touchedEnvelopes.size;
    const cardIds = cardsReferencing(db, recordIds);
    if (cardIds.length > 0) {
      deleteCardIndexes(db, cardIds);
      markCardsRemoved(db, cardIds, now, 'purge');
      cards = cardIds.length;
    }
    insertAudit(db, {
      ts: now.toISOString(),
      actor: 'system',
      action: 'purge',
      objectType: 'source_record',
      objectId: null,
      detail: {
        days: options.days,
        cutoff,
        records: rows.length,
        envelopes,
        events,
        cards,
        files: filePaths.length,
        deleteFiles: options.deleteFiles,
      },
    });
  }).immediate();

  // Chỉ xoá tệp khi mọi bản ghi của lần chạy đã bị xoá: tránh mất dữ liệu còn hạn.
  const files: string[] = [];
  for (const entry of deletable) {
    files.push(entry.path);
    if (!options.deleteFiles) continue;
    if (!existsSync(entry.path)) continue;
    try {
      unlinkSync(entry.path);
    } catch (error) {
      log(
        `[purge] không xoá được ${entry.path}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  log(
    `[purge] quá ${options.days} ngày (trước ${cutoff}): ${rows.length} bản ghi, ` +
      `${envelopes} phong bì, ${events} sự kiện, ${cards} thẻ, ${files.length} tệp ` +
      `${options.deleteFiles ? 'đã xoá' : 'liệt kê'}`,
  );
  return { records: rows.length, envelopes, events, cards, files, cutoff };
}
