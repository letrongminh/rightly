import type { Db } from '../db/connect.ts';
import { purgeExpired } from '../jobs/purge.ts';
import type { PurgeOptions, PurgeResult } from '../jobs/purge.ts';
import { closeIssue } from '../publish/issue.ts';
import type { CloseResult } from '../publish/issue.ts';
import { purgeReaderData } from '../readers/retention.ts';
import type { WorkerConfig } from './config.ts';
import { vnDay } from './time.ts';

/**
 * Việc theo giờ của Publisher, chạy ở bước đặt lịch mỗi tick (không phải việc
 * trong hàng đợi, vì không gọi nguồn ngoài):
 *  - chốt số của ngày khi tới `issue.closeAt` (07:45 giờ VN);
 *  - xoá dữ liệu người đọc quá hạn lưu, một lần mỗi ngày VN;
 *  - xoá văn bản bản ghi nguồn Xám quá `cfg.purge.days`, một lần mỗi ngày VN.
 * Lỗi purge nguồn bị nuốt (log + thử lại ngày mai) để không dừng worker.
 * Chỉ ghi log khi trạng thái đổi để log không lặp mỗi phút.
 */
export interface DailyState {
  lastCloseKey?: string;
  lastPurgeDay?: string;
}

export interface DailyOptions {
  /** Gốc `data/` để xoá tệp thô khi `cfg.purge.deleteFiles`; null = không xoá tệp. */
  dataDir?: string | null;
  /** Chỉ test: thay hàm purge nguồn (mặc định `purgeExpired`). */
  purge?: (db: Db, options: PurgeOptions) => PurgeResult;
}

export interface DailyResult {
  close: CloseResult;
  purged: Record<string, number> | null;
  purgedSource: PurgeResult | null;
}

export function runDailyTasks(
  db: Db,
  cfg: WorkerConfig,
  at: Date,
  state: DailyState,
  log: (message: string) => void = () => undefined,
  options: DailyOptions = {},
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
  let purgedSource: PurgeResult | null = null;
  const day = vnDay(at, cfg.timezone);
  if (state.lastPurgeDay !== day) {
    state.lastPurgeDay = day;
    purged = purgeReaderData(db, at).rows;
    const total = Object.values(purged).reduce((sum, n) => sum + n, 0);
    if (total > 0) log(`[retention] xoá ${total} dòng dữ liệu người đọc quá hạn lưu`);

    // Văn bản thô nguồn Xám quá hạn: một lần mỗi ngày. Lỗi ở đây KHÔNG được
    // làm dừng worker — log rồi thử lại ngày mai.
    try {
      const runPurge = options.purge ?? purgeExpired;
      purgedSource = runPurge(db, {
        now: at,
        days: cfg.purge.days,
        deleteFiles: cfg.purge.deleteFiles,
        dataDir: options.dataDir ?? null,
        log,
      });
      if (purgedSource.records > 0) {
        log(
          `[purge] xoá văn bản ${purgedSource.records} bản ghi nguồn Xám quá ${cfg.purge.days} ngày`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log(`[purge] lỗi: ${message}; thử lại ngày mai`);
    }
  }
  return { close, purged, purgedSource };
}
