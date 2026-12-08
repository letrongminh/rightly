import { createHash, randomBytes } from 'node:crypto';
import { REF_PATTERN } from '../reader/beacon.ts';

/**
 * Mã giới thiệu của link chia sẻ (planning/mo-radar-va-do-cong.md việc 7).
 *
 * - Người đã đăng nhập: mã CỐ ĐỊNH theo người, suy ra từ `reader.id` (băm một
 *   chiều + rút ngắn). Chọn mã theo người thay vì bảng `share_link` theo cặp
 *   người–tin vì `byRef` của computeGate đếm "người xem khác nhau đến từ mã đó":
 *   một mã theo người giữ phép đếm ổn định qua mọi tin họ chia sẻ, không phải
 *   gộp nhiều mã của cùng một người.
 * - Khách chưa đăng nhập: mã ngẫu nhiên 8 ký tự [A-Za-z0-9], lưu ở
 *   localStorage `rightly-ref-v1` (xem public/rightly-ui.js).
 *
 * Mã khớp `REF_PATTERN = [A-Za-z0-9_-]{4,32}` để beacon `visit` nhận.
 */

export const GUEST_REF_KEY = 'rightly-ref-v1';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const GUEST_REF_LENGTH = 8;

/** Mã khách: 8 ký tự chữ/số; nhận bytes để test tất định. */
export function newGuestRef(bytes: Uint8Array = randomBytes(GUEST_REF_LENGTH)): string {
  if (bytes.length < GUEST_REF_LENGTH) {
    throw new Error(`newGuestRef cần ít nhất ${GUEST_REF_LENGTH} byte, nhận ${bytes.length}`);
  }
  let out = '';
  for (let index = 0; index < GUEST_REF_LENGTH; index += 1) {
    out += ALPHABET[(bytes[index] as number) % ALPHABET.length];
  }
  return out;
}

/** Mã có đúng dạng beacon nhận không. */
export function isShareRef(code: unknown): code is string {
  return typeof code === 'string' && REF_PATTERN.test(code);
}

/** Mã cố định theo người đăng nhập; cùng người luôn cùng mã. */
export function shareRefForReader(readerId: string): string {
  const digest = createHash('sha256').update(`rightly-share:${readerId}`).digest('base64url');
  return digest.slice(0, 10);
}
