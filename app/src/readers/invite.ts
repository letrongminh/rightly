import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Db } from '../db/connect.ts';

/**
 * Mời chuyên gia đo (D9, kien-truc/06 §5).
 *
 * DB chỉ giữ tên hiển thị; tên thật nằm ở danh sách riêng của CPO. Mỗi người
 * có một `signing_code` dùng cho `/start <mã mời>` (B1a2) — tách khỏi mã `r`
 * ký theo (người, số) ở `signing.ts`. `telegram_chat_id` để NULL tới khi người
 * đó bấm `/start`; `reader_id` để NULL tới khi họ đăng nhập và bấm "đây là tôi".
 */

export interface InviteInput {
  displayName: string;
  now?: Date;
}

export interface InvitedReader {
  id: string;
  displayName: string;
  signingCode: string;
  createdAt: string;
}

function randomSigningCode(): string {
  // 18 byte = 144 bit; base64url không có ký tự phải mã hoá trong URL/Telegram.
  return randomBytes(18).toString('base64url');
}

/** Tạo một người được mời; tên hiển thị khác rỗng là bắt buộc. */
export function inviteReader(db: Db, input: InviteInput): InvitedReader {
  const displayName = typeof input.displayName === 'string' ? input.displayName.trim() : '';
  if (displayName.length === 0) {
    throw new Error('worker reader invite cần tên hiển thị (khác rỗng)');
  }
  const at = (input.now ?? new Date()).toISOString();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const id = randomUUID();
    const signingCode = randomSigningCode();
    try {
      db.prepare(
        `INSERT INTO invitee (id, display_name, signing_code, telegram_chat_id, reader_id, created_at)
         VALUES (?, ?, ?, NULL, NULL, ?)`,
      ).run(id, displayName, signingCode, at);
      return { id, displayName, signingCode, createdAt: at };
    } catch (error) {
      // Trùng khoá (UUID/mã) cực hiếm: thử mã khác. Lỗi khác thì ném lại.
      if (!(error instanceof Error) || !/UNIQUE/i.test(error.message)) throw error;
    }
  }
  throw new Error('inviteReader: không sinh được mã mời duy nhất sau 5 lần');
}

/** Mời nhiều người, giữ thứ tự dòng trong tệp. */
export function inviteReaders(db: Db, names: string[], now?: Date): InvitedReader[] {
  return db
    .transaction(() => names.map((name) => inviteReader(db, { displayName: name, now })))
    .immediate();
}

/**
 * Đọc danh sách tên hiển thị, mỗi dòng một người. Bỏ dòng trống và dòng bắt
 * đầu bằng `#`. Tệp nằm NGOÀI repo (tên thật của CPO) — hàm chỉ đọc, không ghi.
 */
export function readInviteNamesFile(path: string): string[] {
  const text = readFileSync(path, 'utf8');
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
}
