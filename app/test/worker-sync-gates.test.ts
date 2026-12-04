import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import {
  approveAll,
  approveSource,
  count,
  enableCollect,
  tempSourceDir,
  workerConfig,
  writeSource,
} from './worker-helpers.ts';
import { recordApproval } from '../src/worker/admin.ts';
import { checkGates } from '../src/worker/gates.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const T1 = new Date('2026-12-04T00:01:00.000Z');
const T2 = new Date('2026-12-04T00:02:00.000Z');
const T3 = new Date('2026-12-04T00:03:00.000Z');

test('sync: tạo source + công tắc mặc định, không tạo duyệt/sức khoẻ; audit chỉ khi đổi', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);

  const first = syncSources(db, dir, T0);
  assert.equal(first.sources.length, 5);
  assert.equal(first.sources.every((source) => source.changed), true);
  assert.equal(count(db, 'source'), 5);
  assert.equal(count(db, 'source_switch'), 5);
  assert.equal(count(db, 'source_approval'), 0);
  assert.equal(count(db, 'source_health'), 0);
  assert.equal(count(db, 'audit_log'), 5);

  const switches = db
    .prepare('SELECT source_id, collect, visible, auto_publish FROM source_switch ORDER BY source_id')
    .all() as { source_id: string; collect: number; visible: number; auto_publish: number }[];
  for (const row of switches) {
    assert.equal(row.collect, 0);
    assert.equal(row.visible, 1);
    assert.equal(row.auto_publish, 0);
  }

  const second = syncSources(db, dir, T1);
  assert.equal(second.sources.every((source) => source.changed), false);
  assert.equal(count(db, 'audit_log'), 5, 'không đổi thì không ghi audit');
});

test('sync: khối legal đổi → hash mới → cổng legal_hash_mismatch tới khi ghi duyệt lại', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();

  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);
  assert.deepEqual(checkGates(db, 'alpha', cfg, T0, 'schedule'), { allowed: true, reasons: [] });

  const alphaPath = join(dir, 'alpha.json');
  const alpha = JSON.parse(readFileSync(alphaPath, 'utf8')) as {
    spec: { legal: Record<string, unknown> };
  };
  alpha.spec.legal.terms = `${String(alpha.spec.legal.terms)} (đã sửa)`;
  writeFileSync(alphaPath, JSON.stringify(alpha));

  const afterChange = syncSources(db, dir, T2);
  assert.equal(afterChange.sources.find((source) => source.id === 'alpha')?.changed, true);
  assert.equal(count(db, 'source_approval'), 1, 'sync không được ghi bảng duyệt');
  assert.equal(
    (db.prepare('SELECT collect FROM source_switch WHERE source_id = ?').get('alpha') as { collect: number }).collect,
    1,
    'sync không được sửa công tắc',
  );
  assert.deepEqual(checkGates(db, 'alpha', cfg, T2, 'schedule'), {
    allowed: false,
    reasons: ['legal_hash_mismatch'],
  });

  recordApproval(
    db,
    'alpha',
    { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
    T3,
  );
  assert.equal(count(db, 'source_approval'), 2);
  assert.deepEqual(checkGates(db, 'alpha', cfg, T3, 'schedule'), { allowed: true, reasons: [] });

  const syncAudits = db
    .prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'source_sync'")
    .get() as { n: number };
  assert.equal(syncAudits.n, 6, 'audit sync: 5 nguồn mới + một lần đổi legal của alpha');
});

test('cổng: từng mã lý do riêng và trường hợp qua hết', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();

  syncSources(db, dir, T0);
  approveAll(db, dir, T0);
  enableCollect(db, 'alpha', T0);
  enableCollect(db, 'beta', T0);
  enableCollect(db, 'gamma', T0);
  enableCollect(db, 'delta', T0);

  assert.deepEqual(checkGates(db, 'alpha', cfg, T0, 'schedule'), { allowed: true, reasons: [] });
  assert.deepEqual(checkGates(db, 'beta', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['cadence_not_daily'],
  });
  assert.deepEqual(checkGates(db, 'gamma', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['legal_missing'],
  });
  assert.deepEqual(checkGates(db, 'delta', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['login_input'],
  });
  assert.deepEqual(checkGates(db, 'epsilon', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['switch_off'],
  });

  // Nguồn mới xuất hiện sau lần duyệt trước → chưa có dòng duyệt khớp hash.
  const alpha = JSON.parse(readFileSync(join(dir, 'alpha.json'), 'utf8')) as Record<string, unknown>;
  const spec = alpha.spec as Record<string, unknown>;
  writeSource(dir, 'zeta.json', {
    ...alpha,
    id: 'zeta',
    spec: { ...spec, id: 's-zeta', name: 'Nguồn thử zeta' },
  });
  syncSources(db, dir, T1);
  enableCollect(db, 'zeta', T1);
  assert.deepEqual(checkGates(db, 'zeta', cfg, T1, 'schedule'), {
    allowed: false,
    reasons: ['legal_hash_mismatch'],
  });

  db.prepare(
    `INSERT INTO source_health (source_id, paused, paused_at, pause_reason, consecutive_errors, consecutive_zero, updated_at)
     VALUES (?, 1, ?, 'lỗi liên tiếp', 3, 0, ?)`,
  ).run('alpha', T1.toISOString(), T1.toISOString());
  assert.deepEqual(checkGates(db, 'alpha', cfg, T1, 'schedule'), {
    allowed: false,
    reasons: ['auto_paused'],
  });

  const decisions = db
    .prepare('SELECT stage, allowed, reasons_json FROM gate_decision ORDER BY id')
    .all() as { stage: string; allowed: number; reasons_json: string }[];
  assert.ok(decisions.length >= 7, 'mỗi lần kiểm cổng ghi một gate_decision');
  assert.equal(decisions[0]?.stage, 'schedule');
});
