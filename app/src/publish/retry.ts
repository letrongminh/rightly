import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';

/**
 * `publish --retry-failed` (kien-truc/06 §3, OV 9): đưa đề xuất `publish_failed`
 * về `proposed` để lần đăng sau thử lại. Lỗi tạm thời (mạng, kiểm feed-check)
 * không khoá vĩnh viễn bản ghi. Mọi lần đổi ghi `audit_log`.
 *
 * Lưu ý: lần chạy sau đề xuất lại CÙNG bản ghi với CÙNG `prompt_version` vẫn bị
 * khoá chống trùng của S5a chặn — đây là lý do phải đổi trạng thái tại chỗ,
 * không chèn dòng mới.
 */
export interface RetryPublishFailedInput {
  actor: string;
  now?: Date;
  /** Chỉ thử lại đề xuất của một nguồn; bỏ trống = mọi nguồn. */
  sourceId?: string | null;
}

export interface RetryPublishFailedResult {
  moved: number;
}

interface FailedRow {
  id: number;
  source_id: string;
  run_id: string;
  publish_error: string | null;
}

export function retryPublishFailed(
  db: Db,
  input: RetryPublishFailedInput,
): RetryPublishFailedResult {
  const actor = input.actor.trim();
  if (actor.length === 0) throw new Error('Thử lại publish cần người thao tác');
  const at = (input.now ?? new Date()).toISOString();
  const params: unknown[] = [];
  let where = `status = 'publish_failed'`;
  if (input.sourceId !== undefined && input.sourceId !== null) {
    where += ' AND source_id = ?';
    params.push(input.sourceId);
  }

  return db.transaction((): RetryPublishFailedResult => {
    const rows = db
      .prepare(`SELECT id, source_id, run_id, publish_error FROM selection_proposal WHERE ${where}`)
      .all(...params) as FailedRow[];
    const update = db.prepare(
      `UPDATE selection_proposal
          SET status = 'proposed', publish_error = NULL
        WHERE id = ? AND status = 'publish_failed'`,
    );
    for (const row of rows) {
      update.run(row.id);
      insertAudit(db, {
        ts: at,
        actor,
        action: 'proposal_publish_retry',
        objectType: 'selection_proposal',
        objectId: String(row.id),
        detail: {
          sourceId: row.source_id,
          runId: row.run_id,
          from: 'publish_failed',
          to: 'proposed',
          publishError: row.publish_error,
        },
      });
    }
    return { moved: rows.length };
  }).immediate();
}
