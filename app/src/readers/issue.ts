import type { Db } from '../db/connect.ts';
import { vnDay } from '../worker/time.ts';
import { signReaderCode } from './signing.ts';

/**
 * Gửi một số bản tin (kien-truc/06 §5, §7 §6.4; B1a1 phần "in link ký").
 *
 * B1a1 KHÔNG gửi Telegram (đó là B1a2). Lệnh:
 *  - tạo dòng `issue_delivery` cho TỪNG người được mời, idempotent theo
 *    UNIQUE(issue_no, invitee_id);
 *  - đặt `issue.sent_at` đúng MỘT lần;
 *  - in link `/b/<số>?r=<mã>` cho người chưa `/start` (chưa có chat_id).
 *
 * Mã `r` ký theo (người, số) và KHÔNG đổi giữa các lần chạy: lấy lại mã đã lưu
 * nếu dòng đã có, chỉ ký mã mới cho dòng tạo lần này.
 */

export interface IssueDelivery {
  inviteeId: string;
  displayName: string;
  code: string;
  telegramChatId: string | null;
  status: string;
  deliveredAt: string | null;
}

export interface SendIssueOptions {
  now?: Date;
  timezone?: string;
  /** Tiền tố link in ra; bỏ trống thì in dạng tương đối `/b/…`. */
  baseUrl?: string;
}

export interface SendIssueResult {
  issueNo: number;
  sentAt: string;
  /** Lần đầu đặt sent_at (false = số đã gửi trước đó). */
  firstSend: boolean;
  invitees: number;
  /** Số dòng issue_delivery tạo trong lần gọi này. */
  created: number;
  deliveries: IssueDelivery[];
  /** Người chưa `/start` — CPO gửi tay link này. */
  manualLinks: { inviteeId: string; displayName: string; link: string }[];
  /** Người đã `/start` — B1a2 sẽ để bot nhắn. */
  botTargets: { inviteeId: string; displayName: string }[];
}

interface InviteeRow {
  id: string;
  display_name: string;
  telegram_chat_id: string | null;
}

interface DeliveryRow {
  invitee_id: string;
  code: string;
  status: string;
  delivered_at: string | null;
}

/** Link ký của một người cho một số. */
export function readerIssueLink(
  issueNo: number,
  code: string,
  baseUrl = '',
): string {
  const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return `${base}/b/${issueNo}?r=${encodeURIComponent(code)}`;
}

export function sendIssue(db: Db, issueNo: number, options: SendIssueOptions = {}): SendIssueResult {
  if (!Number.isInteger(issueNo) || issueNo <= 0) {
    throw new Error(`worker issue send cần số nguyên dương, nhận ${String(issueNo)}`);
  }
  const now = options.now ?? new Date();
  const timezone = options.timezone ?? 'Asia/Ho_Chi_Minh';
  const at = now.toISOString();
  const baseUrl = options.baseUrl ?? '';

  return db.transaction((): SendIssueResult => {
    // Số phải tồn tại để issue_delivery có khoá ngoại; B1a1 chưa có compose nên
    // tạo dòng tối thiểu nếu chưa có (ngày VN = hôm nay). Số đã có thì giữ nguyên.
    db.prepare(
      `INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at)
       VALUES (?, ?, NULL, NULL, ?)
       ON CONFLICT (issue_no) DO NOTHING`,
    ).run(issueNo, vnDay(now, timezone), at);

    const issue = db
      .prepare('SELECT sent_at FROM issue WHERE issue_no = ?')
      .get(issueNo) as { sent_at: string | null } | undefined;
    if (!issue) throw new Error(`Không tạo được số ${issueNo}`);

    const invitees = db
      .prepare('SELECT id, display_name, telegram_chat_id FROM invitee ORDER BY created_at, id')
      .all() as InviteeRow[];

    const existing = new Map<string, DeliveryRow>();
    for (const row of db
      .prepare('SELECT invitee_id, code, status, delivered_at FROM issue_delivery WHERE issue_no = ?')
      .all(issueNo) as DeliveryRow[]) {
      existing.set(row.invitee_id, row);
    }

    const insert = db.prepare(
      `INSERT INTO issue_delivery (issue_no, invitee_id, code, status, delivered_at, attempts,
                                   last_error, telegram_message_id, created_at)
       VALUES (?, ?, ?, 'pending', NULL, 0, NULL, NULL, ?)
       ON CONFLICT (issue_no, invitee_id) DO NOTHING`,
    );

    let created = 0;
    const deliveries: IssueDelivery[] = [];
    for (const invitee of invitees) {
      const previous = existing.get(invitee.id);
      let code = previous?.code;
      if (code === undefined) {
        code = signReaderCode(invitee.id, issueNo);
        const result = insert.run(issueNo, invitee.id, code, at);
        created += result.changes;
      }
      deliveries.push({
        inviteeId: invitee.id,
        displayName: invitee.display_name,
        code,
        telegramChatId: invitee.telegram_chat_id,
        status: previous?.status ?? 'pending',
        deliveredAt: previous?.delivered_at ?? null,
      });
    }

    let firstSend = false;
    if (issue.sent_at === null) {
      const result = db
        .prepare('UPDATE issue SET sent_at = ? WHERE issue_no = ? AND sent_at IS NULL')
        .run(at, issueNo);
      firstSend = result.changes > 0;
    }

    const manualLinks = deliveries
      .filter((delivery) => delivery.telegramChatId === null)
      .map((delivery) => ({
        inviteeId: delivery.inviteeId,
        displayName: delivery.displayName,
        link: readerIssueLink(issueNo, delivery.code, baseUrl),
      }));
    const botTargets = deliveries
      .filter((delivery) => delivery.telegramChatId !== null)
      .map((delivery) => ({ inviteeId: delivery.inviteeId, displayName: delivery.displayName }));

    return {
      issueNo,
      sentAt: issue.sent_at ?? at,
      firstSend,
      invitees: invitees.length,
      created,
      deliveries,
      manualLinks,
      botTargets,
    };
  }).immediate();
}
