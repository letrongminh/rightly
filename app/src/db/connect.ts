import Database from 'better-sqlite3';
import * as sqliteVec from 'sqlite-vec';

/** SQLite tối thiểu: JSONB + RETURNING (kien-truc/01 §8.2). */
export const MIN_SQLITE_VERSION = '3.45.0';

export interface OpenDbOptions {
  /** Thời gian chờ khoá ghi, tính bằng ms. Đặt ở MỌI kết nối (01 §8.2). */
  busyTimeoutMs?: number;
  /** Tắt kiểm phiên bản (chỉ dùng khi cần mở file cũ để đọc). */
  skipVersionCheck?: boolean;
  /** Nạp extension sqlite-vec (vec0). Mặc định bật — migration 002 cần vec0. */
  loadVec?: boolean;
}

export type Db = Database.Database;

function versionAtLeast(actual: string, minimum: string): boolean {
  const a = actual.split('.').map((part) => Number.parseInt(part, 10));
  const b = minimum.split('.').map((part) => Number.parseInt(part, 10));
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return true;
}

/** Nạp extension `vec0` (sqlite-vec) vào kết nối. Nạp lại nhiều lần là no-op. */
export function loadVecExtension(db: Db): void {
  sqliteVec.load(db);
}

/**
 * Mở một file SQLite với cấu hình chạy chung của RIGHTLY.
 * WAL + synchronous=NORMAL + foreign_keys=ON + busy_timeout, và chặn bản SQLite cũ.
 */
export function openDb(path: string, options: OpenDbOptions = {}): Db {
  const db = new Database(path);

  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');

  const busyTimeoutMs = Math.trunc(options.busyTimeoutMs ?? 3000);
  if (!Number.isFinite(busyTimeoutMs) || busyTimeoutMs < 0) {
    throw new Error(`busyTimeoutMs không hợp lệ: ${String(options.busyTimeoutMs)}`);
  }
  db.pragma(`busy_timeout = ${busyTimeoutMs}`);

  if (options.loadVec ?? true) loadVecExtension(db);

  if (!options.skipVersionCheck) {
    const row = db.prepare('SELECT sqlite_version() AS version').get() as { version: string };
    if (!versionAtLeast(row.version, MIN_SQLITE_VERSION)) {
      db.close();
      throw new Error(
        `SQLite ${row.version} quá cũ, cần >= ${MIN_SQLITE_VERSION} (kien-truc/01 §8.2)`,
      );
    }
  }

  return db;
}
