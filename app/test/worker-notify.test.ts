import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import { workerConfig } from './worker-helpers.ts';
import { notify } from '../src/worker/notify.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const minutes = (m: number): Date => new Date(T0.getTime() + m * 60_000);

test('notify: cùng dedupe_key trong 60 phút thì bỏ qua', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();

  const first = notify(db, cfg, { kind: 'test', dedupeKey: 'k1', text: 'Nguồn alpha: 10 bản ghi' }, T0);
  assert.equal(first.sent, true);
  assert.equal(first.mode, 'dry');

  const duplicate = notify(db, cfg, { kind: 'test', dedupeKey: 'k1', text: 'Nguồn alpha: 10 bản ghi' }, minutes(30));
  assert.equal(duplicate.sent, false);
  assert.equal(duplicate.reason, 'dedupe');

  const later = notify(db, cfg, { kind: 'test', dedupeKey: 'k1', text: 'Nguồn alpha: 10 bản ghi' }, minutes(61));
  assert.equal(later.sent, true);

  const rows = db.prepare('SELECT mode FROM notify_log ORDER BY id').all() as { mode: string }[];
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((row) => row.mode), ['dry', 'dry']);
});

test('notify: từ chối text có "@" hoặc dãy 9+ chữ số', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();

  assert.throws(
    () => notify(db, cfg, { kind: 'test', dedupeKey: 'k1', text: 'liên hệ a@b.test' }, T0),
    /@/,
  );
  for (const text of [
    'SĐT 0901234567',
    'SĐT 090.123.4567',
    'SĐT 090 123 4567',
    'SĐT +84 90 123 4567',
    'SĐT +84 (90) 123-4567',
  ]) {
    assert.throws(
      () => notify(db, cfg, { kind: 'test', dedupeKey: 'k2', text }, T0),
      /9\+ chữ số/,
      `phải chặn "${text}"`,
    );
  }
  assert.throws(
    () => notify(db, cfg, { kind: 'test', dedupeKey: 'k3', text: 'liên hệ lev@rightly.vn' }, T0),
    /email/,
  );
  assert.equal((db.prepare('SELECT count(*) AS n FROM notify_log').get() as { n: number }).n, 0);
});

test('notify: chế độ live ném "not implemented in S2"', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig({ notify: { mode: 'live' } });
  assert.throws(
    () => notify(db, cfg, { kind: 'test', dedupeKey: 'k1', text: 'Nguồn alpha: 10 bản ghi' }, T0),
    /not implemented in S2/,
  );
});
