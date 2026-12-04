import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestContext } from 'node:test';
import { openDb } from '../src/db/connect.ts';
import type { Db } from '../src/db/connect.ts';
import { migrate } from '../src/db/migrate.ts';
import { upsertSource } from '../src/db/repo.ts';

export interface TempDb {
  dir: string;
  path: string;
  db: Db;
}

/** Mỗi test một file DB trong os.tmpdir; đóng và xoá sau khi test xong. */
export function createTempDb(t: TestContext, options: { migrate?: boolean } = {}): TempDb {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-a0-'));
  const path = join(dir, 'test.db');
  const db = openDb(path, { busyTimeoutMs: 500 });

  t.after(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });

  if (options.migrate !== false) migrate(db);
  return { dir, path, db };
}

/** Nguồn tối thiểu để thoả khoá ngoại. */
export function seedSource(db: Db, id = 'test', tier: 'green' | 'grey' | 'capture' = 'green'): void {
  upsertSource(db, { id, name: `Nguồn ${id}`, tier, kind: 'http_json' });
}

/** Băm giả 64 ký tự hex cho content_hash / payload_hash trong test. */
export function fakeHash(seed: string): string {
  return createHash('sha256').update(seed).digest('hex');
}
