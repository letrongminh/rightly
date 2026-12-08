import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadWorkerConfig } from '../worker/config.ts';
import type { WorkerConfig } from '../worker/config.ts';

/**
 * Cấu hình worker cho trang /admin (danh sách `humans` để kiểm điều #8).
 * `RIGHTLY_WORKER_CONFIG` nếu có; nếu không, thử `../config/worker.json`
 * (chạy trong app/) rồi `config/worker.json` (chạy từ gốc repo).
 */
export function adminWorkerConfig(): WorkerConfig {
  const configured = (process.env.RIGHTLY_WORKER_CONFIG ?? '').trim();
  const candidates = configured
    ? [configured]
    : [
        join(process.cwd(), '..', 'config', 'worker.json'),
        join(process.cwd(), 'config', 'worker.json'),
      ];
  const path = candidates.find((candidate) => existsSync(candidate));
  if (!path) {
    throw new Error(
      `Không tìm thấy config/worker.json (đã thử: ${candidates.join(', ')}); đặt RIGHTLY_WORKER_CONFIG`,
    );
  }
  return loadWorkerConfig(path);
}
