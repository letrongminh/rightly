import { createHash, randomBytes } from 'node:crypto';
import type { Db } from '../db/connect.ts';

/**
 * Phiên đăng nhập người đọc (bảng `reader`, `session` của migration 007).
 *
 * - Cookie `rightly_session` mang mã ngẫu nhiên 32 byte; DB chỉ giữ sha256 của mã
 *   (`session.id`), nên lộ DB không lộ phiên.
 * - Đăng nhập Google là B2b. Trước đó, bản demo có mật khẩu
 *   (`RIGHTLY_DEMO_PASSWORD`) cho vào bằng MỘT tài khoản demo (CPO 05/12/2026:
 *   "đăng nhập như một người dùng có tài khoản"). Không có mật khẩu demo thì
 *   đường đăng nhập demo tắt.
 */

export const SESSION_COOKIE = 'rightly_session';
export const SESSION_DAYS = 30;
export const DEMO_READER_ID = 'demo-reader';

export interface SessionReader {
  id: string;
  displayName: string;
  email: string;
  isCpo: boolean;
}

export type FeedbackValue = 'worth' | 'not_fit';

export function demoLoginEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.RIGHTLY_DEMO_PASSWORD ?? '').length > 0;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Tạo (hay giữ) tài khoản demo; tên hiển thị lấy từ `RIGHTLY_DEMO_READER_NAME`. */
export function ensureDemoReader(db: Db, now: Date, env: NodeJS.ProcessEnv = process.env): string {
  const name = (env.RIGHTLY_DEMO_READER_NAME ?? '').trim() || 'Tài khoản demo';
  db.prepare(
    `INSERT INTO reader (id, google_sub, email, display_name, is_cpo, created_at)
     VALUES (?, 'demo:reader', 'demo@rightly.invalid', ?, 1, ?)
     ON CONFLICT(id) DO UPDATE SET display_name = excluded.display_name, deleted_at = NULL`,
  ).run(DEMO_READER_ID, name, now.toISOString());
  return DEMO_READER_ID;
}

/** Mở phiên mới; trả mã để đặt vào cookie (chỉ trả một lần, DB giữ hash). */
export function createSession(db: Db, readerId: string, now: Date): { token: string; expiresAt: Date } {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  db.prepare(
    `INSERT INTO session (id, reader_id, created_at, expires_at) VALUES (?, ?, ?, ?)`,
  ).run(hashToken(token), readerId, now.toISOString(), expiresAt.toISOString());
  return { token, expiresAt };
}

/** Người đọc của phiên còn hạn, chưa thu hồi, tài khoản chưa xoá; không có thì null. */
export function readerOfSession(db: Db, token: string | undefined | null, now: Date): SessionReader | null {
  if (!token || token.length < 20 || token.length > 200) return null;
  const row = db
    .prepare(
      `SELECT r.id, r.display_name, r.email, r.is_cpo
         FROM session s JOIN reader r ON r.id = s.reader_id
        WHERE s.id = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND r.deleted_at IS NULL`,
    )
    .get(hashToken(token), now.toISOString()) as
    | { id: string; display_name: string | null; email: string; is_cpo: number }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    displayName: row.display_name ?? row.email,
    email: row.email,
    isCpo: row.is_cpo === 1,
  };
}

export function revokeSession(db: Db, token: string | undefined | null, now: Date): void {
  if (!token) return;
  db.prepare(`UPDATE session SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL`).run(
    now.toISOString(),
    hashToken(token),
  );
}

/** Ghi "Đáng đọc" / "Không hợp"; `null` là bỏ chọn. Thẻ không tồn tại thì false. */
export function setFeedback(
  db: Db,
  readerId: string,
  cardId: number,
  value: FeedbackValue | null,
  now: Date,
): boolean {
  const card = db.prepare(`SELECT id FROM card WHERE id = ?`).get(cardId);
  if (!card) return false;
  if (value === null) {
    db.prepare(`DELETE FROM card_feedback WHERE reader_id = ? AND card_id = ?`).run(readerId, cardId);
    return true;
  }
  db.prepare(
    `INSERT INTO card_feedback (reader_id, card_id, value, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(reader_id, card_id) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).run(readerId, cardId, value, now.toISOString());
  return true;
}

export function feedbackOf(db: Db, readerId: string): Record<string, FeedbackValue> {
  const rows = db
    .prepare(`SELECT card_id, value FROM card_feedback WHERE reader_id = ?`)
    .all(readerId) as { card_id: number; value: FeedbackValue }[];
  const map: Record<string, FeedbackValue> = {};
  for (const row of rows) map[String(row.card_id)] = row.value;
  return map;
}

/** Yêu cầu ghi chỉ nhận khi Origin (nếu có) cùng host: chặn gửi chéo trang. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Cookie chỉ gắn `Secure` khi người dùng vào bằng HTTPS (tunnel đặt x-forwarded-proto). */
export function isHttps(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0]?.trim() === 'https';
  return new URL(request.url).protocol === 'https:';
}
