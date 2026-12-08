import type { Db } from '../db/connect.ts';
import { DEFAULT_COMPOSE_CONFIG } from '../worker/config.ts';
import type { ComposeConfig } from '../worker/config.ts';

/**
 * Khoảng thời gian của một ngày VN dưới dạng ISO UTC, để truy vấn `created_at`
 * theo chỉ mục thay vì đọc cả bảng rồi lọc ngày trong JS (eng review §14.5).
 */
export function vnDayRange(day: string): { start: string; end: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`Ngày không hợp lệ: ${day}`);
  const start = new Date(`${day}T00:00:00+07:00`);
  if (Number.isNaN(start.getTime())) throw new Error(`Ngày không hợp lệ: ${day}`);
  const end = new Date(start.getTime() + 86_400_000);
  return { start: start.toISOString(), end: end.toISOString() };
}

function sumRange(
  db: Db,
  table: 'select_batch' | 'compose_batch',
  range: { start: string; end: string },
): number {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(tokens_in + tokens_out), 0) AS total
         FROM ${table}
        WHERE created_at >= ? AND created_at < ?`,
    )
    .get(range.start, range.end) as { total: number } | undefined;
  return Number(row?.total ?? 0);
}

/** Token đã dùng trong ngày VN trên CẢ `select_batch` và `compose_batch`. */
export function llmTokensSpentToday(db: Db, day: string): number {
  const range = vnDayRange(day);
  return sumRange(db, 'select_batch', range) + sumRange(db, 'compose_batch', range);
}

/**
 * Token chỉ của select trong ngày VN. Select so với `selectTokenCap` (tổng trừ
 * phần giữ chỗ compose); compose có trần riêng nên không được ăn vào phần này.
 */
export function selectTokensSpentToday(db: Db, day: string): number {
  return sumRange(db, 'select_batch', vnDayRange(day));
}

/** Token chỉ của compose trong ngày VN (phần giữ chỗ `compose.reserveTokens`). */
export function composeTokensSpentToday(db: Db, day: string): number {
  return sumRange(db, 'compose_batch', vnDayRange(day));
}

/** Trần select sau khi chừa phần giữ chỗ cho compose. */
export function selectTokenCap(config: {
  maxTokensPerDay: number;
  reserveTokens: number;
}): number {
  return Math.max(0, config.maxTokensPerDay - config.reserveTokens);
}

/** Trần compose trong ngày. */
export function composeTokenCap(config: Partial<ComposeConfig> | undefined): number {
  return resolveComposeConfig(config).reserveTokens;
}

export function resolveComposeConfig(partial: Partial<ComposeConfig> | undefined): ComposeConfig {
  return {
    reserveTokens: partial?.reserveTokens ?? DEFAULT_COMPOSE_CONFIG.reserveTokens,
    fallbackDeadline: partial?.fallbackDeadline ?? DEFAULT_COMPOSE_CONFIG.fallbackDeadline,
    maxEventAgeDays: partial?.maxEventAgeDays ?? DEFAULT_COMPOSE_CONFIG.maxEventAgeDays,
  };
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Giữ chỗ chi phí xấu nhất trước khi viết: 1 lượt viết + 2 lượt sửa, mỗi lượt
 * gửi lại prompt và sinh tối đa `maxOutTokens` (B1d2 cộng thêm lượt kiểm chéo).
 */
export function worstCaseTokens(prompt: string, maxOutTokens = 900, attempts = 3): number {
  return estimateTokens(prompt) * attempts + maxOutTokens * attempts;
}
