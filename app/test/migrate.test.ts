import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { migrate } from '../src/db/migrate.ts';
import { createTempDb } from './helpers.ts';

interface SchemaRow {
  type: string;
  name: string;
  sql: string | null;
}

function schemaSignature(db: Db): SchemaRow[] {
  return db
    .prepare(
      `SELECT type, name, sql FROM sqlite_master
       WHERE name NOT LIKE 'sqlite_%'
       ORDER BY type, name`,
    )
    .all() as SchemaRow[];
}

test('migration chạy hai lần: không lỗi, lược đồ không đổi', (t) => {
  const { db } = createTempDb(t);
  const before = schemaSignature(db);

  const second = migrate(db);
  assert.deepEqual(second.applied, [], 'lần chạy thứ hai không áp file nào');
  assert.deepEqual(schemaSignature(db), before, 'lược đồ giữ nguyên');

  const rows = db
    .prepare('SELECT name FROM schema_migrations ORDER BY name')
    .all() as { name: string }[];
  assert.deepEqual(
    rows.map((row) => row.name),
    ['001_core.sql'],
  );
});

test('kết nối đúng cấu hình chạy chung', (t) => {
  const { db } = createTempDb(t);

  assert.equal(db.pragma('journal_mode', { simple: true }), 'wal');
  assert.equal(db.pragma('synchronous', { simple: true }), 1, 'NORMAL = 1');
  assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
  assert.equal(db.pragma('busy_timeout', { simple: true }), 500);
});

test('lược đồ 001 có đủ bảng lõi, không có vec/FTS (S1b)', (t) => {
  const { db } = createTempDb(t);
  const names = (
    db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
      name: string;
    }[]
  ).map((row) => row.name);

  for (const table of [
    'source',
    'source_approval',
    'source_switch',
    'source_run',
    'raw_envelope',
    'source_record',
    'event',
    'entity',
    'entity_alias',
    'story',
    'card',
    'card_eval',
    'job',
    'budget_reservation',
    'cost_event',
    'deletion_request',
    'audit_log',
  ]) {
    assert.ok(names.includes(table), `thiếu bảng ${table}`);
  }

  assert.ok(!names.some((name) => name.startsWith('vec_card')), 'vec_card_* thuộc S1b');
  assert.ok(!names.some((name) => name.startsWith('fts_card')), 'fts_card_* thuộc S1b');
});
