import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import type { Db } from './connect.ts';
import { openDb } from './connect.ts';
import { migrate } from './migrate.ts';

/**
 * Một kết nối dùng chung cho tiến trình Next.js, giữ qua HMR bằng globalThis.
 * Chỉ được import từ route/server component chạy Node — KHÔNG import trong
 * middleware, Edge runtime hay lúc build (kien-truc/05 §3).
 */
const GLOBAL_KEY = '__rightlyDb';

type WithDb = typeof globalThis & { [GLOBAL_KEY]?: Db };

export function resolveDbPath(): string {
  const configured = process.env.RIGHTLY_DB;
  const path = configured && configured.length > 0 ? configured : join('.data', 'rightly.db');
  return isAbsolute(path) ? path : resolve(/* turbopackIgnore: true */ process.cwd(), path);
}

/** Thư mục migration lúc chạy: RIGHTLY_MIGRATIONS, mặc định <cwd>/migrations. */
export function resolveMigrationsDir(): string {
  const configured = process.env.RIGHTLY_MIGRATIONS;
  return configured && configured.length > 0
    ? configured
    : join(process.cwd(), 'migrations');
}

export function getDb(): Db {
  const globalRef = globalThis as WithDb;
  const existing = globalRef[GLOBAL_KEY];
  if (existing && existing.open) return existing;

  const path = resolveDbPath();
  mkdirSync(dirname(path), { recursive: true });

  const db = openDb(path, { busyTimeoutMs: 3000 });
  migrate(db, resolveMigrationsDir());
  globalRef[GLOBAL_KEY] = db;
  return db;
}
