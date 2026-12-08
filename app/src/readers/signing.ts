import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * Mã ký theo (người được mời, số bản tin) — D9, kien-truc/07 §6.4.
 *
 * Bí mật máy chủ lấy từ env `RIGHTLY_SIGNING_SECRET` hoặc tệp
 * `~/.config/rightly/signing.env` (dòng `RIGHTLY_SIGNING_SECRET=…`). Không bao
 * giờ ghi log hay commit. Mã `r` trên link `/issues/<số>?r=<mã>` ký đúng cặp
 * (invitee_id, issue_no) và KHÔNG dùng lại giữa các số.
 *
 * Định dạng mã tự đủ để kiểm mà không cần DB:
 *   `v1.<invitee_id>.<issue_no>.<hmac_base64url>`
 * Sửa bất kỳ phần nào (kể cả đổi số) làm HMAC không khớp → từ chối.
 */

const ENV_KEY = 'RIGHTLY_SIGNING_SECRET';
const FILE_PATH = join(homedir(), '.config', 'rightly', 'signing.env');
let cachedFileSecret: string | null | undefined;

function readFileSecret(): string | null {
  if (cachedFileSecret !== undefined) return cachedFileSecret;
  try {
    const text = readFileSync(FILE_PATH, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed.length === 0 || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      if (key !== ENV_KEY) continue;
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      cachedFileSecret = value.length > 0 ? value : null;
      return cachedFileSecret;
    }
  } catch {
    /* không có tệp là chuyện bình thường */
  }
  cachedFileSecret = null;
  return cachedFileSecret;
}

/**
 * Đọc bí mật ký. `override` chỉ dùng cho test; production đọc env rồi tới tệp.
 * Thiếu bí mật là lỗi rõ, không đoán và không tự sinh rồi lưu.
 */
export function loadSigningSecret(override?: string): string {
  if (override !== undefined && override.length > 0) return override;
  const fromEnv = process.env[ENV_KEY];
  if (typeof fromEnv === 'string' && fromEnv.length > 0) return fromEnv;
  const fromFile = readFileSecret();
  if (fromFile !== null) return fromFile;
  throw new Error(
    `Thiếu bí mật ký: đặt ${ENV_KEY} hoặc tệp ${FILE_PATH} (chmod 600, không commit)`,
  );
}

/** Chỉ dùng trong test: quên bí mật đọc từ tệp để env mới có hiệu lực. */
export function resetSigningSecretCache(): void {
  cachedFileSecret = undefined;
}

function hmac(secret: string, inviteeId: string, issueNo: number): Buffer {
  return createHmac('sha256', secret).update(`${inviteeId}\n${issueNo}`).digest();
}

function inviteeIdOf(invitee: string | { id: string }): string {
  const id = typeof invitee === 'string' ? invitee : invitee.id;
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('signReaderCode: thiếu id người được mời');
  }
  return id.trim();
}

export function signReaderCode(
  invitee: string | { id: string },
  issueNo: number,
  secret?: string,
): string {
  if (!Number.isInteger(issueNo) || issueNo <= 0) {
    throw new Error(`signReaderCode: số bản tin phải là số nguyên > 0, nhận ${String(issueNo)}`);
  }
  const key = loadSigningSecret(secret);
  const id = inviteeIdOf(invitee);
  const mac = hmac(key, id, issueNo).toString('base64url');
  return `v1.${id}.${issueNo}.${mac}`;
}

export interface ReaderCode {
  inviteeId: string;
  issueNo: number;
}

/** Kiểm mã; trả cặp đã ký hoặc null khi hỏng/sai chữ ký/bị sửa. */
export function verifyReaderCode(code: string, secret?: string): ReaderCode | null {
  if (typeof code !== 'string') return null;
  const parts = code.split('.');
  if (parts.length < 4 || parts[0] !== 'v1') return null;
  const mac = parts[parts.length - 1] as string;
  const issueText = parts[parts.length - 2] as string;
  const inviteeId = parts.slice(1, -2).join('.');
  if (inviteeId.length === 0 || !/^\d+$/.test(issueText)) return null;
  const issueNo = Number(issueText);
  if (!Number.isInteger(issueNo) || issueNo <= 0) return null;

  let key: string;
  try {
    key = loadSigningSecret(secret);
  } catch {
    return null;
  }

  const expected = hmac(key, inviteeId, issueNo);
  let given: Buffer;
  try {
    given = Buffer.from(mac, 'base64url');
  } catch {
    return null;
  }
  if (given.length !== expected.length) return null;
  if (!timingSafeEqual(given, expected)) return null;
  return { inviteeId, issueNo };
}
