import type { Db } from '../db/connect.ts';
import { closeIssue } from '../publish/issue.ts';
import type { CloseResult } from '../publish/issue.ts';
import { purgeReaderData } from '../readers/retention.ts';
import type { WorkerConfig } from './config.ts';
import { vnDay } from './time.ts';

/**
 * Việc theo giờ của Publisher, chạy ở bước đặt lịch mỗi tick (không phải việc
 * trong hàng đợi, vì không gọi nguồn ngoài):
 *  - chốt số của ngày khi tới `issue.closeAt` (07:45 giờ VN);
 *  - xoá dữ liệu người đọc quá hạn lưu, một lần mỗi ngày VN.
 * Chỉ ghi log khi trạng thái đổi để log không lặp mỗi phút.
 */
export interface DailyState {
  lastCloseKey?: string;
  lastPurgeDay?: string;
}

export interface DailyResult {
  close: CloseResult;
  purged: Record<string, number> | null;
}

export function runDailyTasks(
  db: Db,
  cfg: WorkerConfig,
  at: Date,
  state: DailyState,
  log: (message: string) => void = () => undefined,
): DailyResult {
  const close = closeIssue(db, cfg, at);
  const key = `${close.day}:${close.status}:${close.issueNo ?? ''}`;
  if (close.status !== 'early' && state.lastCloseKey !== key) {
    state.lastCloseKey = key;
    if (close.status === 'closed') {
      log(`[issue] chốt số #${close.issueNo} ngày ${close.day}: ${close.cardIds.length} tin`);
    } else if (close.status === 'wait') {
      log(`[issue] ${close.day}: ${close.reason ?? 'chờ'}`);
    } else if (close.status === 'skipped') {
      log(`[issue] ${close.day}: không chốt số (${close.reason ?? '—'})`);
    }
  }

  let purged: Record<string, number> | null = null;
  const day = vnDay(at, cfg.timezone);
  if (state.lastPurgeDay !== day) {
    state.lastPurgeDay = day;
    purged = purgeReaderData(db, at).rows;
    const total = Object.values(purged).reduce((sum, n) => sum + n, 0);
    if (total > 0) log(`[retention] xoá ${total} dòng dữ liệu người đọc quá hạn lưu`);
  }
  return { close, purged };
}
