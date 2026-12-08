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
    [
      '001_core.sql',
      '002_queue_search.sql',
      '003_worker.sql',
      '004_s4.sql',
      '005_s4_fix.sql',
      '006_select.sql',
      '007_ban_tin.sql',
      '008_agentic.sql',
      '009_publish.sql',
      '010_issue_intro.sql',
      '011_luu_theo_doi.sql',
      '012_gate_metrics.sql',
      '013_admin.sql',
      '014_issue_brief.sql',
      '015_pipeline_retry.sql',
      '016_key_points.sql',
      '018_company_profile.sql',
      '019_entity_parent.sql',
      '020_demand.sql',
      '022_personal_clause.sql',
    ],
  );
});

test('kết nối đúng cấu hình chạy chung', (t) => {
  const { db } = createTempDb(t);

  assert.equal(db.pragma('journal_mode', { simple: true }), 'wal');
  assert.equal(db.pragma('synchronous', { simple: true }), 1, 'NORMAL = 1');
  assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
  assert.equal(db.pragma('busy_timeout', { simple: true }), 500);
});

test('lược đồ có đủ bảng lõi + bảng vec/FTS của S1b', (t) => {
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
    'source_health',
    'worker_heartbeat',
    'notify_log',
    'gate_decision',
  ]) {
    assert.ok(names.includes(table), `thiếu bảng ${table}`);
  }

  const vecVersion = db.prepare('SELECT vec_version() AS version').get() as { version: string };
  assert.ok(vecVersion.version.length > 0, 'sqlite-vec phải nạp được');

  for (const table of ['vec_card_eg2_768', 'fts_card_vi', 'fts_card_en']) {
    assert.ok(names.includes(table), `thiếu bảng ${table}`);
  }

  const jobColumns = (
    db.prepare('PRAGMA table_info(job)').all() as { name: string }[]
  ).map((row) => row.name);
  assert.ok(jobColumns.includes('lease_token'), 'job.lease_token thuộc S1b');
});
