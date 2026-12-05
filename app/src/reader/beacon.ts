import type { Db } from '../db/connect.ts';
import { verifyReaderCode } from '../readers/signing.ts';

/**
 * Beacon đo đọc (kien-truc/07 §6.4).
 *
 * Trang công khai không ghi gì lúc dựng. Script nhỏ gửi POST sau khi trang
 * hiện thật ≥ 5 giây, tab đang xem. Máy chủ:
 *  - bỏ qua HEAD và User-Agent bot/prefetch (không ghi, không đếm);
 *  - chỉ ghi `anon_id` khi cookie đồng ý D8 = "yes" và có cookie `anon_id`;
 *  - kiểm mã `r` bằng `verifyReaderCode` → `invitee_id`;
 *  - DB bận/lỗi thì bỏ qua và đếm, không bao giờ làm hỏng phản hồi.
 */

export const BEACON_KINDS = ['issue_open', 'card_open', 'card_click_out'] as const;
export type BeaconKind = (typeof BEACON_KINDS)[number];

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
  body.anonId = anonIdFromCookies(request.headers.get('cookie'));
  const inserted = recordReadEvent(db, body);
  return new Response(null, {
    status: 204,
    headers: {
      'cache-control': 'no-store',
      'x-rightly-recorded': inserted ? '1' : '0',
    },
  });
}

export { isBusyError };
