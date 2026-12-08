import { createHash } from 'node:crypto';
import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';

/**
 * Dữ liệu người đọc (prd/06 điều #4, kien-truc/06 B1c, migration 007):
 *  - `deleteReader`: DSAR người đọc, xoá CỨNG ngay (≤ 72 giờ là hạn trên):
 *    session, reader_profile, card_feedback, share_link, read_event, rồi các
 *    dòng gắn với `invitee` của người đó (issue_delivery, survey_answer,
 *    read_event theo invitee, invitee), cuối cùng là `reader`. Nhật ký kiểm
 *    toán chỉ giữ hash của mã người đọc.
 *  - `purgeReaderData`: xoá theo thời hạn lưu: read_event 90 ngày,
 *    issue_delivery 90 ngày, telegram_update 90 ngày, personal_clause 90 ngày
 *    (hay khi thẻ đã Gỡ), survey_answer 12 tháng, session đã hết hạn/thu hồi.
 */

const DAY_MS = 86_400_000;

export interface ReaderDeletion {
  readerId: string;
  found: boolean;
  rows: Record<string, number>;
}

function hashId(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 16);
}

export function deleteReader(
  db: Db,
  readerId: string,
  options: { now?: Date; actor?: string } = {},
): ReaderDeletion {
  const now = options.now ?? new Date();
  const rows: Record<string, number> = {};
  const exists = db.prepare('SELECT id FROM reader WHERE id = ?').get(readerId) !== undefined;
  if (!exists) return { readerId, found: false, rows };
  const run = (label: string, sql: string, ...params: unknown[]): void => {
    rows[label] = (rows[label] ?? 0) + db.prepare(sql).run(...params).changes;
  };
  db.transaction(() => {
    const invitees = (
      db.prepare('SELECT id FROM invitee WHERE reader_id = ?').all(readerId) as { id: string }[]
    ).map((row) => row.id);
    run('session', 'DELETE FROM session WHERE reader_id = ?', readerId);
    run('reader_profile', 'DELETE FROM reader_profile WHERE reader_id = ?', readerId);
    run('card_feedback', 'DELETE FROM card_feedback WHERE reader_id = ?', readerId);
    run('saved_card', 'DELETE FROM saved_card WHERE reader_id = ?', readerId);
    run('watch_item', 'DELETE FROM watch_item WHERE reader_id = ?', readerId);
    run('watch_seen', 'DELETE FROM watch_seen WHERE reader_id = ?', readerId);
    run('share_link', 'DELETE FROM share_link WHERE reader_id = ?', readerId);
    run('read_event', 'DELETE FROM read_event WHERE reader_id = ?', readerId);
    run('visit_day', 'DELETE FROM visit_day WHERE visitor_key = ?', `r:${readerId}`);
    for (const inviteeId of invitees) {
      run('read_event', 'DELETE FROM read_event WHERE invitee_id = ?', inviteeId);
      run('issue_delivery', 'DELETE FROM issue_delivery WHERE invitee_id = ?', inviteeId);
      run('survey_answer', 'DELETE FROM survey_answer WHERE invitee_id = ?', inviteeId);
      run('invitee', 'DELETE FROM invitee WHERE id = ?', inviteeId);
    }
    run('reader', 'DELETE FROM reader WHERE id = ?', readerId);
    insertAudit(db, {
      ts: now.toISOString(),
      actor: options.actor ?? 'reader',
      action: 'reader_delete',
      objectType: 'reader',
      objectId: hashId(readerId),
      detail: { rows },
    });
  }).immediate();
  return { readerId, found: true, rows };
}

export interface ReaderPurgeResult {
  rows: Record<string, number>;
}

export function purgeReaderData(db: Db, now: Date = new Date()): ReaderPurgeResult {
  const days = (n: number): string => new Date(now.getTime() - n * DAY_MS).toISOString();
  const rows: Record<string, number> = {};
  const run = (label: string, sql: string, ...params: unknown[]): void => {
    rows[label] = db.prepare(sql).run(...params).changes;
  };
  db.transaction(() => {
    run('read_event', 'DELETE FROM read_event WHERE created_at < ?', days(90));
    // visit_day.day là ngày VN YYYY-MM-DD; so với 10 ký tự đầu của mốc 90 ngày (lệch ≤ 1 ngày là chấp nhận được).
    run('visit_day', 'DELETE FROM visit_day WHERE day < ?', days(90).slice(0, 10));
    run('issue_delivery', 'DELETE FROM issue_delivery WHERE created_at < ?', days(90));
    run('telegram_update', 'DELETE FROM telegram_update WHERE processed_at < ?', days(90));
    run(
      'personal_clause',
      `DELETE FROM personal_clause
        WHERE written_at < ?
           OR card_id IN (SELECT id FROM card WHERE status = 'removed' OR removed_at IS NOT NULL)`,
      days(90),
    );
    run('survey_answer', 'DELETE FROM survey_answer WHERE created_at < ?', days(365));
    run('session', 'DELETE FROM session WHERE expires_at < ? OR revoked_at IS NOT NULL', now.toISOString());
  }).immediate();
  return { rows };
}
