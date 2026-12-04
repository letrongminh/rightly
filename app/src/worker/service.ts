/**
 * Vòng chạy nền của worker, tách khỏi `main.ts` để kiểm được hành vi dừng:
 *  - mỗi tick đồng bộ lại `config/sources/` (sửa pháp lý có hiệu lực ngay),
 *    đặt lịch, rồi nhận việc;
 *  - khi có tín hiệu dừng: KHÔNG nhận việc mới, chờ `runOnce` đang chạy xong
 *    (tối đa 10 phút), rồi vòng lặp trả về để nơi gọi nhả khoá + đóng DB.
 */

export const DEFAULT_TICK_MS = 60_000;
export const DEFAULT_SHUTDOWN_GRACE_MS = 10 * 60 * 1000;

export interface StopFlag {
  requested: boolean;
}

export interface ServiceLoopDeps {
  beat: (at: Date) => void;
  /** Đồng bộ bản khai; ném lỗi thì ghi log và chạy tiếp tick sau. */
  sync: () => void;
  schedule: (at: Date) => void;
  run: (at: Date) => Promise<void>;
  tickMs?: number;
  shutdownGraceMs?: number;
  log?: (message: string) => void;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref?.();
  });
}

/** Ngủ `ms` nhưng tỉnh sớm khi có yêu cầu dừng (kiểm mỗi 250ms). */
async function sleepInterruptible(ms: number, stop: StopFlag): Promise<void> {
  const end = Date.now() + ms;
  while (!stop.requested && Date.now() < end) {
    await delay(Math.min(250, end - Date.now()));
  }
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
    deps.beat(at);
    try {
      deps.sync();
      deps.schedule(at);
    } catch (error) {
      log(`[worker] lỗi đồng bộ/đặt lịch: ${error instanceof Error ? error.message : String(error)}`);
    }

    const running = deps.run(at).catch((error: unknown) => {
      log(`[worker] lỗi vòng chạy: ${error instanceof Error ? error.message : String(error)}`);
    });
    let timedOut = false;
    let graceTimer: ReturnType<typeof setTimeout> | null = null;
    const timeout = new Promise<void>((resolve) => {
      graceTimer = setTimeout(() => {
        timedOut = true;
        resolve();
      }, graceMs);
    });
    await Promise.race([running, timeout]);
    if (graceTimer !== null) clearTimeout(graceTimer);
    if (timedOut) {
      log('[worker] việc đang chạy quá 10 phút; dừng chờ và nhả khoá');
      break;
    }

    if (stop.requested) break;
    await sleepInterruptible(tickMs, stop);
  }
}
