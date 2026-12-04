import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from './connect.ts';
import { loadVecExtension } from './connect.ts';

/**
 * Thư mục migration mặc định: app/migrations.
 * Tính bằng `dirname(import.meta.url)` (không dùng URL tĩnh) để Turbopack không
 * cố đóng gói cả thư mục lúc build; server truyền thư mục tường minh (server.ts).
 */
export const DEFAULT_MIGRATIONS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'migrations',
);

export interface MigrationResult {
  /** Tên các file vừa áp dụng; rỗng khi chạy lại. */
  applied: string[];
}

/**
 * Áp các file `.sql` trong thư mục migration theo thứ tự tên.
 * Mỗi file nằm trong một giao dịch riêng và được ghi vào `schema_migrations`.
 * Chạy hai lần liên tiếp là no-op. Nội dung file đã áp mà đổi thì báo lỗi
 * (không sửa migration đã chạy, thêm file mới).
 */
export function migrate(db: Db, migrationsDir: string = DEFAULT_MIGRATIONS_DIR): MigrationResult {
  // vec0 (bảng ảo của vec_card_eg2_768) chỉ tồn tại khi extension đã nạp.
  // openDb() đã nạp mặc định; nạp lại là no-op, giữ đây để migrate() tự đứng một mình.
  loadVecExtension(db);

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      applied_at TEXT NOT NULL
    )
  `);

  const files = readdirSync(/* turbopackIgnore: true */ migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  const applied: string[] = [];
  const appliedStmt = db.prepare('SELECT checksum FROM schema_migrations WHERE name = ?');
  const recordStmt = db.prepare(
    'INSERT INTO schema_migrations (name, checksum, applied_at) VALUES (?, ?, ?)',
  );

  for (const file of files) {
    const sql = readFileSync(/* turbopackIgnore: true */ join(migrationsDir, file), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');

    const existing = appliedStmt.get(file) as { checksum: string } | undefined;
    if (existing) {
      if (existing.checksum !== checksum) {
        throw new Error(
          `Migration ${file} đã áp nhưng nội dung đã đổi (checksum khác). ` +
            'Không sửa migration đã chạy — thêm file mới.',
        );
      }
      continue;
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(sql);
      recordStmt.run(file, checksum, new Date().toISOString());
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    applied.push(file);
  }

  return { applied };
}
