import type { Db } from '../db/connect.ts';
import { SESSION_COOKIE, readerOfSession } from '../reader/session.ts';
import type { SessionReader } from '../reader/session.ts';
import { cookieOf } from '../reader/session-http.ts';
import { CPO_ACTOR, assertHumanActor } from '../worker/admin.ts';
import type { WorkerConfig } from '../worker/config.ts';

/**
 * Cửa vào /admin và /api/admin/*: chỉ người đọc đăng nhập có `is_cpo = 1`.
 * Người khác nhận 404 như trang không tồn tại (không lộ chữ "quản trị").
 */
export function adminReaderOf(db: Db, request: Request, now = new Date()): SessionReader | null {
  return adminReaderOfToken(db, cookieOf(request, SESSION_COOKIE), now);
}

/** Như `adminReaderOf` nhưng nhận thẳng mã phiên (trang React đọc cookie qua `cookies()`). */
export function adminReaderOfToken(
  db: Db,
  token: string | null | undefined,
  now = new Date(),
): SessionReader | null {
  const reader = readerOfSession(db, token, now);
  return reader && reader.isCpo ? reader : null;
}

/** Người thao tác ghi nhật ký cho mọi việc từ /admin: hằng số CPO_ACTOR, kiểm điều #8. */
export function adminActor(cfg: WorkerConfig): string {
  return assertHumanActor(CPO_ACTOR, cfg.humans);
}

/** Phản hồi 404 chung, không tiết lộ sự tồn tại của trang/API. */
export function notFoundResponse(): Response {
  return new Response('Không tìm thấy trang.', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}
