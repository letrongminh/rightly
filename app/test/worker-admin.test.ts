import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import {
  approveSource,
  count,
  enableCollect,
  tempSourceDir,
  workerConfig,
} from './worker-helpers.ts';
import { recordApproval, setSwitch, unpause } from '../src/worker/admin.ts';
import { checkGates } from '../src/worker/gates.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const T1 = new Date('2026-12-04T00:05:00.000Z');

test('admin: tên agent và tên ngoài danh sách duyệt bị từ chối, người thật được nhận và có audit kèm diff', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();

  for (const by of ['Claude', 'opencode-agent', 'system', 'gpt-4', 'DeepSeek', 'assistant', 'AI', '']) {
    assert.throws(
      () => setSwitch(db, 'alpha', 'collect', true, by, T0, cfg),
      /người thật|tên người/,
      `phải từ chối "${by}"`,
    );
  }
  assert.throws(
    () => setSwitch(db, 'alpha', 'collect', true, 'Alice', T0, cfg),
    /danh sách duyệt/,
    'người không có trong allowlist cũng bị từ chối',
  );

  const row = setSwitch(db, 'alpha', 'collect', true, 'CPO', T0, cfg);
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
  const cfg = workerConfig();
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
        cfg,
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
        cfg,
      ),
    /thiếu approver/,
  );

  const first = recordApproval(
    db,
    'alpha',
    { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
    T0,
    cfg,
  );
  assert.equal(first.legal_hash, source.legal_hash);
  assert.equal(count(db, 'source_approval'), 1);

  recordApproval(
    db,
    'alpha',
    { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
    T1,
    cfg,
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

test('admin: approver/reader là tên agent trong config → duyệt bị từ chối, cổng approver_not_human', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();

  const alphaPath = join(dir, 'alpha.json');
  const alpha = JSON.parse(readFileSync(alphaPath, 'utf8')) as {
    spec: { legal: Record<string, unknown> };
  };
  alpha.spec.legal.approver = 'Claude';
  alpha.spec.legal.reader = 'opencode';
  writeFileSync(alphaPath, JSON.stringify(alpha));

  syncSources(db, dir, T0);
  enableCollect(db, 'alpha', T0, 'CPO', cfg);

  assert.throws(
    () =>
      recordApproval(
        db,
        'alpha',
        { by: 'CPO', approver: 'Claude', approvedAt: '03/12/2026', reader: 'opencode', readAt: '03/12/2026', cadence: 'Hằng ngày' },
        T0,
        cfg,
      ),
    /approver "Claude" không phải người thật/,
  );
  assert.equal(count(db, 'source_approval'), 0);

  const gate = checkGates(db, 'alpha', cfg, T0, 'schedule');
  assert.equal(gate.allowed, false);
  assert.ok(gate.reasons.includes('approver_not_human'), `thiếu approver_not_human: ${gate.reasons.join(',')}`);
});

test('admin: danh sách chặn agent chỉ khớp trọn từ — Botan/Abbott/Systems Team được nhận, Claude/AI/GPT-5 bị chặn', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig({
    humans: ['Botan', 'Abbott', 'Systems Team', 'Claude', 'AI', 'GPT-5', 'CPO'],
  });

  for (const name of ['Botan', 'Abbott', 'Systems Team']) {
    const row = setSwitch(db, 'alpha', 'collect', true, name, T0, cfg);
    assert.equal(row.collect, 1, `"${name}" là người thật, không phải agent`);
    setSwitch(db, 'alpha', 'collect', false, name, T0, cfg);
  }
  for (const name of ['Claude', 'AI', 'GPT-5']) {
    assert.throws(
      () => setSwitch(db, 'alpha', 'collect', true, name, T0, cfg),
      /người thật/,
      `"${name}" là tên agent, phải bị chặn`,
    );
  }
});

test('admin: unpause xoá cờ + bộ đếm và ghi audit', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const cfg = workerConfig();
  approveSource(db, 'alpha', T0);

  db.prepare(
    `INSERT INTO source_health (source_id, paused, paused_at, pause_reason, consecutive_errors, consecutive_zero, updated_at)
     VALUES ('alpha', 1, ?, 'error_streak: lỗi liên tiếp 3 lần', 3, 1, ?)`,
  ).run(T0.toISOString(), T0.toISOString());

  assert.throws(() => unpause(db, 'alpha', 'bot', T1, cfg), /người thật/);
  assert.throws(() => unpause(db, 'alpha', 'Alice', T1, cfg), /danh sách duyệt/);
  const row = unpause(db, 'alpha', 'CPO', T1, cfg);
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
