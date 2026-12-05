import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';

/**
 * Thử lại các lô bị cách ly vì LỖI HỆ THỐNG (kien-truc/06 §3, B1a).
 *
 * S5a ghi `selection_proposal.status = 'quarantined'` với `quarantine_reason`:
 * - `bad_json` / `bad_shape`: LLM trả JSON hỏng/sai khuôn — lỗi hệ thống, chọn lại được;
 * - `entity_not_in_text`, `foreign_id:…`, `lane_not_allowed`…: lý do NỘI DUNG — trạng thái cuối.
 * LLM lỗi mạng không tạo đề xuất, chỉ ghi `select_batch.status = 'error'`; chạy lại
 * `select` là đủ, không có dòng nào bị khoá.
 *
 * Phải XOÁ dòng cách ly hệ thống thì UNIQUE (source_id, prompt_version,
 * record_ids_json) mới cho phép chèn lại cùng bản ghi với cùng prompt.
 */
export const SYSTEM_QUARANTINE_REASONS = ['bad_json', 'bad_shape'] as const;

export type SystemQuarantineReason = (typeof SYSTEM_QUARANTINE_REASONS)[number];

export function isSystemQuarantineReason(reason: string | null | undefined): boolean {
  return (
    typeof reason === 'string' &&
    (SYSTEM_QUARANTINE_REASONS as readonly string[]).includes(reason)
  );
}

export interface RetryQuarantinedInput {
  sourceId: string;
  /** Chỉ xoá cách ly của đúng lần chạy; bỏ trống = mọi lần chạy của nguồn. */
  runId?: string | null;
}

export interface RetryQuarantinedResult {
  /** Số dòng cách ly hệ thống đã xoá để chọn lại. */
  deleted: number;
  /** Lý do hệ thống gặp phải (để CLI in). */
  reasons: string[];
  /** Số dòng cách ly vì nội dung được giữ nguyên (không đụng). */
  keptContent: number;
}

export function retryQuarantined(db: Db, input: RetryQuarantinedInput): RetryQuarantinedResult {
  const params: unknown[] = [input.sourceId];
  let where = `source_id = ? AND status = 'quarantined'`;
  if (input.runId !== undefined && input.runId !== null) {
    where += ' AND run_id = ?';
    params.push(input.runId);
  }

  const rows = db
    .prepare(`SELECT id, quarantine_reason FROM selection_proposal WHERE ${where}`)
    .all(...params) as { id: number; quarantine_reason: string | null }[];

  const deletable = rows.filter((row) => isSystemQuarantineReason(row.quarantine_reason));
  const reasons = [...new Set(deletable.map((row) => row.quarantine_reason as string))].sort();

  if (deletable.length > 0) {
    const del = db.prepare('DELETE FROM selection_proposal WHERE id = ?');
    db.transaction(() => {
      for (const row of deletable) del.run(row.id);
      insertAudit(db, {
        actor: 'worker',
        action: 'select.retry_quarantined',
        objectType: 'source',
        objectId: input.sourceId,
        detail: { run_id: input.runId ?? null, deleted_ids: deletable.map((row) => row.id), reasons },
      });
    }).immediate();
  }

  return {
    deleted: deletable.length,
    reasons,
    keptContent: rows.length - deletable.length,
  };
}
