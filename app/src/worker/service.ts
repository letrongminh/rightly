/**
 * Vòng chạy nền của worker, tách khỏi `main.ts` để kiểm được hành vi dừng:
 *  - mỗi tick đồng bộ lại `config/sources/` (sửa pháp lý có hiệu lực ngay),
 *    đặt lịch, rồi nhận việc;
 *  - nhịp sống lỗi (SQLITE_BUSY…) chỉ ghi log, vòng lặp chạy tiếp;
 *  - khi có tín hiệu dừng: KHÔNG nhận việc mới, chờ `runOnce` đang chạy xong
 *    rồi vòng lặp trả về để nơi gọi nhả khoá + đóng DB. Quá hạn chờ vẫn KHÔNG
 *    bỏ việc đang chạy: tiếp tục chờ và ghi log mỗi phút, không đóng DB dưới
 *    chân việc `running`.
 */

import type { RejectedSource } from './common.ts';

export const DEFAULT_TICK_MS = 60_000;
export const DEFAULT_SHUTDOWN_GRACE_MS = 10 * 60 * 1000;

export interface StopFlag {
  requested: boolean;
}

/**
 * Gắn SIGINT/SIGTERM để chỉ đặt cờ dừng; trả hàm gỡ. Dùng chung cho `--once`
 * và vòng lặp để cả hai không bỏ rơi việc `running`.
 */
export function attachStopSignals(stop: StopFlag): () => void {
  const requestStop = (): void => {
    stop.requested = true;
  };
  process.once('SIGINT', requestStop);
  process.once('SIGTERM', requestStop);
  return () => {
    process.removeListener('SIGINT', requestStop);
    process.removeListener('SIGTERM', requestStop);
  };
}

export interface ServiceLoopDeps {
  beat: (at: Date) => void;
  /**
   * Đồng bộ bản khai; ném lỗi thì ghi log và chạy tiếp tick sau. Trả về danh
   * sách bản khai bị từ chối (nếu có) để vòng lặp thông báo đường dẫn khoá.
   */
  sync: () => RejectedSource[] | void;
  schedule: (at: Date) => void;
  run: (at: Date) => Promise<void>;
  /** Thông báo bản khai bị từ chối; chỉ được lộ `keyPath`, không lộ giá trị. */
  notifyRejected?: (rejected: RejectedSource[], at: Date) => void;
  tickMs?: number;
  shutdownGraceMs?: number;
  log?: (message: string) => void;
}

// KHÔNG unref: timer ngủ giữa hai tick là thứ giữ tiến trình sống. Có unref thì
// trên máy không có gì khác mở (không sidecar, không socket), Node cạn vòng sự
// kiện và worker thoát im lặng (mã 0) sau tick đầu — gặp trên linux-box 05/12/2026.
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Ngủ `ms` nhưng tỉnh sớm khi có yêu cầu dừng (kiểm mỗi 250ms). */
async function sleepInterruptible(ms: number, stop: StopFlag): Promise<void> {
  const end = Date.now() + ms;
  while (!stop.requested && Date.now() < end) {
    await delay(Math.min(250, end - Date.now()));
  }
}

/**
 * Chờ việc đang chạy xong. Quá `graceMs` thì ghi log rồi TIẾP TỤC chờ (mỗi
 * phút một dòng), không trả về khi việc còn chạy: nơi gọi chỉ được nhả khoá và
 * đóng DB sau khi `run` thực sự xong.
 */
async function waitForRun(
  running: Promise<void>,
  graceMs: number,
  log: (message: string) => void,
): Promise<void> {
  let finished = false;
  const done = running.then(() => {
    finished = true;
  });

  let timer: ReturnType<typeof setTimeout> | null = null;
  const wait = (ms: number): Promise<void> =>
    new Promise((resolve) => {
      timer = setTimeout(resolve, ms);
    });
  const clear = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  try {
    await Promise.race([done, wait(graceMs)]);
  } finally {
    clear();
  }

  if (!finished) {
    log(
      `[worker] việc đang chạy quá ${Math.round(graceMs / 60_000) || 10} phút; ` +
        'vẫn chờ việc xong rồi mới nhả khoá và đóng DB',
    );
    while (!finished) {
      try {
        await Promise.race([done, wait(60_000)]);
      } finally {
        clear();
      }
      if (!finished) log('[worker] vẫn đang chờ việc đang chạy xong…');
    }
  }

  await done;
}

export async function runServiceLoop(
  deps: ServiceLoopDeps,
  stop: StopFlag,
): Promise<void> {
  const tickMs = deps.tickMs ?? DEFAULT_TICK_MS;
  const graceMs = deps.shutdownGraceMs ?? DEFAULT_SHUTDOWN_GRACE_MS;
  const log = deps.log ?? ((message: string) => console.error(message));

  while (!stop.requested) {
    const at = new Date();
    try {
      deps.beat(at);
    } catch (error) {
      // Nhịp sống lỗi (ví dụ SQLITE_BUSY) không được làm chết vòng lặp.
      log(`[worker] lỗi nhịp sống: ${error instanceof Error ? error.message : String(error)}`);
    }
    try {
      const rejected = deps.sync();
      if (rejected && rejected.length > 0) deps.notifyRejected?.(rejected, at);
      deps.schedule(at);
    } catch (error) {
      log(`[worker] lỗi đồng bộ/đặt lịch: ${error instanceof Error ? error.message : String(error)}`);
    }

    const running = deps.run(at).catch((error: unknown) => {
      log(`[worker] lỗi vòng chạy: ${error instanceof Error ? error.message : String(error)}`);
    });
    await waitForRun(running, graceMs, log);

    if (stop.requested) break;
    await sleepInterruptible(tickMs, stop);
  }
}
