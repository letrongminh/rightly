import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import {
  approveSource,
  count,
  enableCollect,
  tempSourceDir,
} from './worker-helpers.ts';
import { recordApproval, setSwitch, unpause } from '../src/worker/admin.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const T1 = new Date('2026-12-04T00:05:00.000Z');

test('admin: tên agent bị từ chối, người thật được nhận và có audit kèm diff', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);

  for (const by of ['Claude', 'opencode-agent', 'system', 'gpt-4', '']) {
    assert.throws(
      () => setSwitch(db, 'alpha', 'collect', true, by, T0),
      /người thật|tên người/,
      `phải từ chối "${by}"`,
    );
  }

  const row = setSwitch(db, 'alpha', 'collect', true, 'CPO', T0);
  assert.equal(row.collect, 1);
  const audit = db
    .prepare("SELECT actor, detail_json FROM audit_log WHERE action = 'source_switch' ORDER BY id DESC LIMIT 1")
    .get() as { actor: string; detail_json: string };
  assert.equal(audit.actor, 'CPO');
  assert.deepEqual(JSON.parse(audit.detail_json), { field: 'collect', from: 0, to: 1 });
});

test('admin: recordApproval lưu legal_hash hiện tại và audit có before/after', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const source = db.prepare('SELECT legal_hash FROM source WHERE id = ?').get('alpha') as {
    legal_hash: string;
  };

  assert.throws(
    () =>
      recordApproval(
        db,
        'alpha',
        { by: 'Claude', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
        T0,
      ),
    /người thật/,
  );

  assert.throws(
    () =>
      recordApproval(
        db,
        'alpha',
        { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: '', readAt: '03/12/2026', cadence: 'Hằng ngày' },
        T0,
      ),
    /thiếu approver/,
  );

  const first = recordApproval(
    db,
    'alpha',
    { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
    T0,
  );
  assert.equal(first.legal_hash, source.legal_hash);
  assert.equal(count(db, 'source_approval'), 1);

  recordApproval(
    db,
    'alpha',
    { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
    T1,
  );
  assert.equal(count(db, 'source_approval'), 1, 'cùng hash thì cập nhật một dòng');

  const audit = db
    .prepare("SELECT actor, detail_json FROM audit_log WHERE action = 'source_approval' ORDER BY id DESC LIMIT 1")
    .get() as { actor: string; detail_json: string };
  const detail = JSON.parse(audit.detail_json) as { before: unknown; after: { legal_hash: string } };
  assert.equal(audit.actor, 'CPO');
  assert.ok(detail.before, 'lần ghi thứ hai có before');
  assert.equal(detail.after.legal_hash, source.legal_hash);
});

test('admin: unpause xoá cờ + bộ đếm và ghi audit', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);

  db.prepare(
    `INSERT INTO source_health (source_id, paused, paused_at, pause_reason, consecutive_errors, consecutive_zero, updated_at)
     VALUES ('alpha', 1, ?, 'error_streak: lỗi liên tiếp 3 lần', 3, 1, ?)`,
  ).run(T0.toISOString(), T0.toISOString());

  assert.throws(() => unpause(db, 'alpha', 'bot', T1), /người thật/);
  const row = unpause(db, 'alpha', 'CPO', T1);
  assert.equal(row.paused, 0);
  assert.equal(row.paused_at, null);
  assert.equal(row.pause_reason, null);
  assert.equal(row.consecutive_errors, 0);
  assert.equal(row.consecutive_zero, 0);

  const audit = db
    .prepare("SELECT actor, detail_json FROM audit_log WHERE action = 'source_unpause' ORDER BY id DESC LIMIT 1")
    .get() as { actor: string; detail_json: string };
  assert.equal(audit.actor, 'CPO');
  const detail = JSON.parse(audit.detail_json) as { before: { paused: number }; after: { paused: number } };
  assert.equal(detail.before.paused, 1);
  assert.equal(detail.after.paused, 0);
});
