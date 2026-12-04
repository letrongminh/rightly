import type { Db } from '../db/connect.ts';
import type { WorkerConfig } from './config.ts';

export interface NotifyInput {
  kind: string;
  dedupeKey: string;
  text: string;
}

export interface NotifyResult {
  sent: boolean;
  mode: 'dry' | 'live';
  id?: number;
  reason?: 'dedupe';
}

/**
 * Số giống điện thoại: từ 9 chữ số trở lên, cho phép khoảng trắng, dấu chấm,
 * gạch ngang, ngoặc đơn giữa các chữ số và dấu "+" ở đầu (ví dụ +84 90 123 4567).
 */
const PHONE_LIKE = /\+?\d(?:[\s.\-()]*\d){8,}/;

/** Email: token dạng a@b.c (đủ để chặn trong thông báo). */
const EMAIL_LIKE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

/** Chỉ số đếm và tên nguồn: không email, không số điện thoại. */
export function assertSafeNotifyText(text: string): string {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new Error('notify: text rỗng');
  }
  if (text.includes('@') || EMAIL_LIKE.test(text)) {
    throw new Error('notify: không gửi text có "@" (có thể là email)');
  }
  if (PHONE_LIKE.test(text)) {
    throw new Error('notify: không gửi text có dãy 9+ chữ số (có thể là số điện thoại/mã)');
  }
  return text;
}

/**
 * Ghi `notify_log` và in Telegram chế độ khô. Cùng `dedupeKey` trong
 * `dedupeMinutes` → bỏ qua. Chế độ `live` chưa làm ở S2 → throw.
 */
export function notify(db: Db, cfg: WorkerConfig, input: NotifyInput, now: Date): NotifyResult {
  const text = assertSafeNotifyText(input.text);
  const mode = cfg.notify.mode;

  if (mode === 'live') {
    throw new Error('telegram live not implemented in S2');
  }

  const since = new Date(now.getTime() - cfg.notify.dedupeMinutes * 60_000).toISOString();
  const duplicate = db
    .prepare('SELECT 1 AS found FROM notify_log WHERE dedupe_key = ? AND ts >= ? LIMIT 1')
    .get(input.dedupeKey, since) as { found: number } | undefined;
  if (duplicate) return { sent: false, mode, reason: 'dedupe' };

  console.log(`[telegram:dry] ${text}`);

  const info = db
    .prepare(
      `INSERT INTO notify_log (ts, dedupe_key, kind, text, mode)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(now.toISOString(), input.dedupeKey, input.kind, text, mode);

  return { sent: true, mode, id: Number(info.lastInsertRowid) };
}
