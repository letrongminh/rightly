import assert from 'node:assert/strict';
import test from 'node:test';
import * as sqliteVec from 'sqlite-vec';
import { createTempDb } from './helpers.ts';

test('SQLite >= 3.45', (t) => {
  const { db } = createTempDb(t);
  const { version } = db.prepare('SELECT sqlite_version() AS version').get() as {
    version: string;
  };

  const [major = 0, minor = 0] = version.split('.').map((part) => Number.parseInt(part, 10));
  assert.ok(
    major > 3 || (major === 3 && minor >= 45),
    `cần >= 3.45 để có JSONB, nhận ${version}`,
  );
});

test('sqlite-vec nạp được vào kết nối, vec_version() trả chuỗi', (t) => {
  const { db } = createTempDb(t);

  sqliteVec.load(db);

  const { v } = db.prepare('SELECT vec_version() AS v').get() as { v: unknown };
  assert.equal(typeof v, 'string');
  assert.ok((v as string).length > 0);
});
