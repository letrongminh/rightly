import type { Db } from '../db/connect.ts';
import { verifyReaderCode } from '../readers/signing.ts';
import { SESSION_COOKIE, readerOfSession } from './session.ts';

/**
 * Beacon đo đọc (kien-truc/07 §6.4) và đếm người quay lại (012_gate_metrics).
 *
 * Trang công khai không ghi gì lúc dựng. Script nhỏ gửi POST sau khi trang
 * hiện thật ≥ 5 giây, tab đang xem. Máy chủ:
 *  - bỏ qua HEAD và User-Agent bot/prefetch (không ghi, không đếm);
 *  - chỉ ghi `anon_id` khi cookie đồng ý D8 = "yes" và có cookie `anon_id`;
 *  - kiểm mã `r` bằng `verifyReaderCode` → `invitee_id`;
 *  - kind `visit`: KHÔNG ghi `read_event`, ghi `visit_day` (người đã đồng ý
 *    hoặc đã đăng nhập) và `visit_count_day` (mọi lượt xem, không định danh);
 *  - DB bận/lỗi thì bỏ qua và đếm, không bao giờ làm hỏng phản hồi.
 */

/** Các kind ghi `read_event`; `visit` đi đường riêng (hai bảng của 012). */
export const READ_KINDS = ['issue_open', 'card_open', 'card_click_out'] as const;
export const BEACON_KINDS = [...READ_KINDS, 'visit'] as const;
export type BeaconKind = (typeof BEACON_KINDS)[number];

/** Mã `ref` của link chia sẻ: 4–32 ký tự chữ, số, gạch dưới/gạch ngang. */
export const REF_PATTERN = /^[A-Za-z0-9_-]{4,32}$/;

const BOT_USER_AGENT =
  /bot|crawl|spider|slurp|facebookexternalhit|embedly|quora link preview|pinterest|slack|telegram|whatsapp|discord|twitter|linkedin|preview|headless|phantom|selenium|lighthouse|pingdom|uptime|monitor|feedfetcher|google-inspectiontool|applebot/i;

let skippedWrites = 0;
let recordedWrites = 0;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (typeof userAgent !== 'string' || userAgent.trim().length === 0) return false;
  return BOT_USER_AGENT.test(userAgent);
}

/** Số lần ghi bị bỏ (DB bận/lỗi) và số dòng đã ghi — cho test và vận hành. */
export function beaconStats(): { recorded: number; skipped: number } {
  return { recorded: recordedWrites, skipped: skippedWrites };
}

export function resetBeaconStats(): void {
  skippedWrites = 0;
  recordedWrites = 0;
}

function cookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      const raw = trimmed.slice(name.length + 1);
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
}

/**
 * `anon_id` chỉ có giá trị khi người đọc đã bấm "Đồng ý" (D8). Chưa đồng ý thì
 * dòng `read_event` vẫn được ghi nhưng `anon_id` NULL (chỉ đếm gộp).
 */
export function anonIdFromCookies(cookieHeader: string | null): string | null {
  if (cookieValue(cookieHeader, 'rightly_consent') !== 'yes') return null;
  const anon = cookieValue(cookieHeader, 'anon_id');
  if (!anon || !/^[A-Za-z0-9_-]{16,64}$/.test(anon)) return null;
  return anon;
}

export interface BeaconInput {
  kind: string;
  issueNo: number | null;
  cardId: number | null;
  readerCode: string | null;
  anonId: string | null;
  /** Mã giới thiệu trên URL `?ref=…`, chỉ giữ khi đúng dạng. */
  ref: string | null;
}

export function parseBeaconBody(raw: string): BeaconInput | null {
  if (raw.length === 0 || raw.length > 4096) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const body = parsed as Record<string, unknown>;
  const kind = typeof body.kind === 'string' ? body.kind : '';
  if (!(BEACON_KINDS as readonly string[]).includes(kind)) return null;
  const toInt = (value: unknown): number | null => {
    const number = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
    return Number.isInteger(number) && number > 0 ? number : null;
  };
  return {
    kind,
    issueNo: toInt(body.issueNo),
    cardId: toInt(body.cardId),
    readerCode: typeof body.r === 'string' && body.r.length > 0 && body.r.length <= 512 ? body.r : null,
    anonId: null,
    ref: typeof body.ref === 'string' && REF_PATTERN.test(body.ref) ? body.ref : null,
  };
}

function isBusyError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as Error & { code?: string }).code ?? '';
  return code === 'SQLITE_BUSY' || code === 'SQLITE_LOCKED' || /busy|locked/i.test(error.message);
}

/** Ghi một dòng `read_event`; lỗi nào cũng bị nuốt và đếm. Trả true khi đã ghi. */
export function recordReadEvent(db: Db, input: BeaconInput): boolean {
  try {
    let inviteeId: string | null = null;
    let issueNo = input.issueNo;
    if (input.readerCode) {
      const verified = verifyReaderCode(input.readerCode);
      if (verified) {
        inviteeId = verified.inviteeId;
        // Mã ký đúng cặp (người, số): số lấy từ mã, không tin số trên URL/body.
        if (verified.issueNo > 0) issueNo = verified.issueNo;
      }
    }
    db.prepare(
      `INSERT INTO read_event (reader_id, invitee_id, anon_id, kind, issue_no, card_id, share_code, created_at)
       VALUES (NULL, ?, ?, ?, ?, ?, NULL, ?)`,
    ).run(inviteeId, input.anonId, input.kind, issueNo, input.cardId, new Date().toISOString());
    recordedWrites += 1;
    return true;
  } catch {
    skippedWrites += 1;
    return false;
  }
}

/** Ngày VN (UTC+7) dạng YYYY-MM-DD của một mốc thời gian. */
export function vnDayOf(date: Date): string {
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export interface VisitInput {
  /** `a:<anon_id>` khi đã đồng ý, `r:<reader_id>` khi đăng nhập, null khi chỉ đếm gộp. */
  visitorKey: string | null;
  refCode: string | null;
  now?: Date;
}

/**
 * Ghi một lượt xem: luôn +1 `visit_count_day` (không định danh), và ghi
 * `visit_day` khi có visitorKey. Cùng người cùng ngày chỉ một dòng. Lỗi bị nuốt
 * và đếm như `recordReadEvent`. Trả true khi đã ghi.
 */
export function recordVisit(db: Db, input: VisitInput): boolean {
  const now = input.now ?? new Date();
  const day = vnDayOf(now);
  try {
    db.transaction(() => {
      db.prepare(
        `INSERT INTO visit_count_day (day, views) VALUES (?, 1)
         ON CONFLICT(day) DO UPDATE SET views = views + 1`,
      ).run(day);
      if (input.visitorKey) {
        db.prepare(
          `INSERT INTO visit_day (visitor_key, day, first_seen_at, ref_code)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(visitor_key, day) DO NOTHING`,
        ).run(input.visitorKey, day, now.toISOString(), input.refCode);
      }
    })();
    recordedWrites += 1;
    return true;
  } catch {
    skippedWrites += 1;
    return false;
  }
}

/**
 * Mã người xem cho một yêu cầu: người đăng nhập dùng `r:<id>`, còn lại dùng
 * `a:<anon_id>` khi cookie đồng ý = yes. CPO không vào `visit_day` (null) nhưng
 * vẫn được đếm vào `visit_count_day`.
 */
export function visitorKeyOf(db: Db, request: Request, now = new Date()): string | null {
  const cookie = request.headers.get('cookie');
  const reader = readerOfSession(db, cookieValue(cookie, SESSION_COOKIE), now);
  if (reader) return reader.isCpo ? null : `r:${reader.id}`;
  const anon = anonIdFromCookies(cookie);
  return anon ? `a:${anon}` : null;
}

function noContent(): Response {
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

/** Xử lý POST /api/beacon. HEAD và bot trả 204, không ghi. */
export async function handleBeacon(db: Db, request: Request): Promise<Response> {
  if (request.method.toUpperCase() !== 'POST') return noContent();
  if (isBotUserAgent(request.headers.get('user-agent'))) return noContent();

  let raw = '';
  try {
    raw = await request.text();
  } catch {
    return noContent();
  }
  const body = parseBeaconBody(raw);
  if (!body) return noContent();
  const now = new Date();
  body.anonId = anonIdFromCookies(request.headers.get('cookie'));
  const inserted =
    body.kind === 'visit'
      ? recordVisit(db, {
          visitorKey: visitorKeyOf(db, request, now),
          refCode: body.ref,
          now,
        })
      : recordReadEvent(db, body);
  return new Response(null, {
    status: 204,
    headers: {
      'cache-control': 'no-store',
      'x-rightly-recorded': inserted ? '1' : '0',
    },
  });
}

export { isBusyError };
