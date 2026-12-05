import type { Db } from '../db/connect.ts';

/**
 * Tính §5 kien-truc/06 ("Phép đo và mốc 25/12") từ DB. Hàm THUẦN với DB: không
 * ghi gì, cùng dữ liệu cho cùng kết quả. CLI `worker metrics` chỉ in kết quả.
 *
 * Mẫu số là MỌI người được mời (D9), không phải người đã mở. Các tỷ lệ báo kèm
 * (trên người đã trả lời, trên người đã nhận) KHÔNG đổi ngưỡng/mẫu số của cổng.
 */

/** Cửa sổ đọc: tính tới 23:59 ngày 25/12/2026 giờ VN (UTC+7). */
export const READ_CUTOFF_ISO = new Date('2026-12-25T23:59:59.999+07:00').toISOString();
/** Tuần thứ hai: sent_at từ 18/12 tới hết 24/12/2026 giờ VN. */
export const WEEK_TWO_START_ISO = new Date('2026-12-18T00:00:00.000+07:00').toISOString();
export const WEEK_TWO_END_ISO = new Date('2026-12-24T23:59:59.999+07:00').toISOString();

export const READ_MIN_ISSUES = 3;
export const SURVEY_SORRY_THRESHOLD = 0.4;
export const READ_RATE_THRESHOLD = 0.5;
export const SURVEY_SORRY_ANSWER = 'rất tiếc';

export interface MetricsOptions {
  /** Mốc "bây giờ" để in; việc tính dùng cửa sổ cố định §5. */
  now?: Date;
  /** Ghi đè cửa sổ đọc (test/đo lại); mặc định 25/12 23:59 VN. */
  readCutoff?: string;
  weekTwoStart?: string;
  weekTwoEnd?: string;
}

export interface MetricsResult {
  invitees: number;
  inviteesWithoutChat: number;

  /** Số bản tin của tuần thứ hai (sent_at 18–24/12). */
  weekTwoIssues: number[];
  /** Số số tối thiểu phải đọc: min(3, số số tuần hai); 0 khi tuần hai chưa có số. */
  requiredReads: number;

  /** Người đạt tiêu chí đọc (≥ requiredReads số tuần hai). */
  readMet: number;
  /** Tỷ lệ đọc trên MỌI người được mời (mẫu số cổng). */
  readRateOnInvitees: number;

  /** Người đã nhận ≥ 1 số tuần hai (issue_delivery.delivered_at NOT NULL). */
  deliveredInvitees: number;
  readMetDelivered: number;
  /** Tỷ lệ đọc trên người đã nhận (báo kèm). */
  readRateOnDelivered: number;

  surveyRespondents: number;
  surveySorry: number;
  /** Tỷ lệ "Rất tiếc" trên người được mời (mẫu số cổng). */
  sorryRateOnInvitees: number;
  /** Tỷ lệ "Rất tiếc" trên người đã trả lời (báo kèm). */
  sorryRateOnRespondents: number;
  surveyResponseRate: number;

  continueBySurvey: boolean;
  continueByRead: boolean;
  /** PENDING: cửa sổ đọc chưa đóng (trước 25/12 23:59 VN) — chưa được kết luận (§5). */
  verdict: 'CONTINUE' | 'KILL' | 'PENDING';
}

interface InviteeRow {
  id: string;
  reader_id: string | null;
  telegram_chat_id: string | null;
}

interface ReadEventRow {
  invitee_id: string | null;
  reader_id: string | null;
  kind: string;
  issue_no: number | null;
  card_id: number | null;
}

function ratio(numerator: number, denominator: number): number {
  return denominator > 0 ? numerator / denominator : 0;
}

export function computeMetrics(db: Db, options: MetricsOptions = {}): MetricsResult {
  const readCutoff = options.readCutoff ?? READ_CUTOFF_ISO;
  const weekTwoStart = options.weekTwoStart ?? WEEK_TWO_START_ISO;
  const weekTwoEnd = options.weekTwoEnd ?? WEEK_TWO_END_ISO;

  const invitees = db
    .prepare('SELECT id, reader_id, telegram_chat_id FROM invitee')
    .all() as InviteeRow[];
  const inviteeIds = new Set(invitees.map((row) => row.id));
  const inviteesWithoutChat = invitees.filter((row) => row.telegram_chat_id === null).length;

  const weekTwoIssues = (
    db
      .prepare(
        `SELECT issue_no FROM issue
          WHERE sent_at IS NOT NULL AND sent_at >= ? AND sent_at <= ?
          ORDER BY issue_no`,
      )
      .all(weekTwoStart, weekTwoEnd) as { issue_no: number }[]
  ).map((row) => row.issue_no);
  const weekTwoSet = new Set(weekTwoIssues);
  const requiredReads =
    weekTwoIssues.length === 0 ? 0 : Math.min(READ_MIN_ISSUES, weekTwoIssues.length);

  // card_open → các số chứa thẻ đó (một thẻ có thể nằm ở nhiều số kế tiếp).
  const cardToIssues = new Map<number, number[]>();
  for (const row of db.prepare('SELECT card_id, issue_no FROM issue_card').all() as {
    card_id: number;
    issue_no: number;
  }[]) {
    const list = cardToIssues.get(row.card_id) ?? [];
    list.push(row.issue_no);
    cardToIssues.set(row.card_id, list);
  }

  // Một người đăng nhập có thể nối với invitee qua reader_id; đọc của reader
  // tính cho invitee đó. Người chỉ có invitee_id (mở bằng link ký) cũng tính.
  const readerToInvitees = new Map<string, string[]>();
  for (const row of invitees) {
    if (row.reader_id === null) continue;
    const list = readerToInvitees.get(row.reader_id) ?? [];
    list.push(row.id);
    readerToInvitees.set(row.reader_id, list);
  }

  const readIssues = new Map<string, Set<number>>();
  for (const row of invitees) readIssues.set(row.id, new Set());

  const events = db
    .prepare(
      `SELECT invitee_id, reader_id, kind, issue_no, card_id FROM read_event
        WHERE kind IN ('issue_open', 'card_open') AND created_at <= ?`,
    )
    .all(readCutoff) as ReadEventRow[];

  const mark = (inviteeId: string, issueNo: number): void => {
    if (!inviteeIds.has(inviteeId) || !weekTwoSet.has(issueNo)) return;
    readIssues.get(inviteeId)?.add(issueNo);
  };

  for (const event of events) {
    const identities: string[] = [];
    if (event.invitee_id !== null) identities.push(event.invitee_id);
    if (event.reader_id !== null) {
      for (const id of readerToInvitees.get(event.reader_id) ?? []) identities.push(id);
    }
    if (identities.length === 0) continue;

    if (event.kind === 'issue_open' && event.issue_no !== null) {
      for (const identity of identities) mark(identity, event.issue_no);
    } else if (event.kind === 'card_open' && event.card_id !== null) {
      for (const issueNo of cardToIssues.get(event.card_id) ?? []) {
        for (const identity of identities) mark(identity, issueNo);
      }
    }
  }

  const metInvitees = new Set<string>();
  if (requiredReads > 0) {
    for (const [inviteeId, issues] of readIssues) {
      if (issues.size >= requiredReads) metInvitees.add(inviteeId);
    }
  }

  const deliveredRows = weekTwoIssues.length
    ? (db
        .prepare(
          `SELECT DISTINCT invitee_id FROM issue_delivery
            WHERE delivered_at IS NOT NULL AND issue_no IN (${weekTwoIssues.map(() => '?').join(', ')})`,
        )
        .all(...weekTwoIssues) as { invitee_id: string }[])
    : [];
  const deliveredInvitees = new Set(deliveredRows.map((row) => row.invitee_id));
  const readMetDelivered = [...deliveredInvitees].filter((id) => metInvitees.has(id)).length;

  const surveyRows = db.prepare('SELECT invitee_id, answer FROM survey_answer').all() as {
    invitee_id: string;
    answer: string;
  }[];
  const respondents = new Set<string>();
  const sorry = new Set<string>();
  for (const row of surveyRows) {
    respondents.add(row.invitee_id);
    if (row.answer.trim().toLowerCase() === SURVEY_SORRY_ANSWER) sorry.add(row.invitee_id);
  }

  const totals = invitees.length;
  const readRateOnInvitees = ratio(metInvitees.size, totals);
  const sorryRateOnInvitees = ratio(sorry.size, totals);
  const continueBySurvey = totals > 0 && sorryRateOnInvitees >= SURVEY_SORRY_THRESHOLD;
  const continueByRead = totals > 0 && readRateOnInvitees >= READ_RATE_THRESHOLD;

  return {
    invitees: totals,
    inviteesWithoutChat,
    weekTwoIssues,
    requiredReads,
    readMet: metInvitees.size,
    readRateOnInvitees,
    deliveredInvitees: deliveredInvitees.size,
    readMetDelivered,
    readRateOnDelivered: ratio(readMetDelivered, deliveredInvitees.size),
    surveyRespondents: respondents.size,
    surveySorry: sorry.size,
    sorryRateOnInvitees,
    sorryRateOnRespondents: ratio(sorry.size, respondents.size),
    surveyResponseRate: ratio(respondents.size, totals),
    continueBySurvey,
    continueByRead,
    verdict:
      continueBySurvey || continueByRead
        ? 'CONTINUE'
        : (options.now ?? new Date()).toISOString() <= readCutoff
          ? 'PENDING'
          : 'KILL',
  };
}
