import type { Db } from '../db/connect.ts';
import type { RejectedSource } from './common.ts';
import type { WorkerConfig } from './config.ts';
import { vnDay } from './time.ts';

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

/** Ngày ISO (YYYY-MM-DD) và giờ (HH:MM hoặc HH:MM:SS) không phải số điện thoại. */
const ISO_DATE = /\d{4}-\d{2}-\d{2}/g;
const ISO_TIME = /\d{1,2}:\d{2}(?::\d{2})?/g;

/**
 * Số giống điện thoại: bắt đầu bằng "0" hoặc "+", tổng 9–11 chữ số, mỗi chỗ
 * ngăn cách là MỘT dấu (khoảng trắng, chấm, gạch, ngoặc). "2026-12-04 06:00"
 * không khớp vì ngày/giờ đã bị bỏ trước khi kiểm.
 */
const PHONE_LIKE =
  /(?:\+\s*(?:[\s.\-()]?\d){9,11}|(?<!\d)0(?:[\s.\-()]?\d){8,10})(?![\s.\-()]*\d)/;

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
  const withoutDates = text.replace(ISO_DATE, ' ').replace(ISO_TIME, ' ');
  // Ngoặc đơn chỉ là nhóm số: bỏ đi để "(90)" thành "90", không thành hai dấu ngăn cách.
  const phoneCandidate = withoutDates.replace(/[()]/g, '');
  if (PHONE_LIKE.test(phoneCandidate)) {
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

/**
 * Thông báo bản khai bị từ chối: CHỈ đường dẫn khoá (không có giá trị), mỗi
 * nguồn mỗi ngày VN một lần. Dùng chế độ khô của `notify` nên cũng vào
 * `notify_log`.
 */
export function notifyConfigRejected(
  db: Db,
  cfg: WorkerConfig,
  rejected: RejectedSource[],
  now: Date,
): void {
  for (const item of rejected) {
    if (item.id === null) continue;
    const dedupeKey = `config_rejected:${item.id}:${vnDay(now, cfg.timezone)}`;
    const seen = db
      .prepare('SELECT 1 AS found FROM notify_log WHERE dedupe_key = ? LIMIT 1')
      .get(dedupeKey) as { found: number } | undefined;
    if (seen) continue;
    try {
      notify(
        db,
        cfg,
        {
          kind: 'config_rejected',
          dedupeKey,
          text: `Nguồn ${item.id}: bản khai mới bị từ chối vì khoá nhạy cảm ở ${item.keyPath}`,
        },
        now,
      );
    } catch (error) {
      console.error(
        `[worker] không gửi được thông báo config_rejected: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
