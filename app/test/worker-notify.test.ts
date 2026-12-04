import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import { workerConfig } from './worker-helpers.ts';
import { notify, notifyConfigRejected } from '../src/worker/notify.ts';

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

test('notify: ngày/giờ ISO không bị coi là số điện thoại; số bắt đầu 0/+ 9–11 chữ số vẫn bị chặn', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();

  for (const text of [
    'Chạy lúc 2026-12-04 06:00',
    'Ngày 2026-12-04, 06:00:00 xong',
    'Tóm tắt 2026-12-04: 10 bản ghi',
  ]) {
    const result = notify(db, cfg, { kind: 'test', dedupeKey: `safe:${text}`, text }, T0);
    assert.equal(result.sent, true, `phải cho qua "${text}"`);
  }

  for (const text of ['SĐT 090.123.4567', 'SĐT +84 90 123 4567']) {
    assert.throws(
      () => notify(db, cfg, { kind: 'test', dedupeKey: `phone:${text}`, text }, T0),
      /9\+ chữ số/,
      `phải chặn "${text}"`,
    );
  }
});

test('notify: bản khai bị từ chối — chỉ đường dẫn khoá, mỗi nguồn mỗi ngày một lần', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  const rejected = [{ file: 'alpha.json', id: 'alpha', keyPath: '$.spec.apiToken' }];

  notifyConfigRejected(db, cfg, rejected, T0);
  notifyConfigRejected(db, cfg, rejected, minutes(120)); // cùng ngày VN, ngoài cửa sổ 60 phút
  let rows = db.prepare("SELECT text FROM notify_log WHERE kind = 'config_rejected'").all() as {
    text: string;
  }[];
  assert.equal(rows.length, 1, 'mỗi nguồn mỗi ngày một thông báo');
  assert.match(rows[0]?.text ?? '', /\$\.spec\.apiToken/);
  assert.equal((rows[0]?.text ?? '').includes('@'), false);

  notifyConfigRejected(db, cfg, rejected, new Date(T0.getTime() + 24 * 60 * 60 * 1000));
  rows = db.prepare("SELECT text FROM notify_log WHERE kind = 'config_rejected'").all() as {
    text: string;
  }[];
  assert.equal(rows.length, 2, 'sang ngày mới thì báo lại');
});

test('notify: chế độ live ném "not implemented in S2"', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig({ notify: { mode: 'live' } });
  assert.throws(
    () => notify(db, cfg, { kind: 'test', dedupeKey: 'k1', text: 'Nguồn alpha: 10 bản ghi' }, T0),
    /not implemented in S2/,
  );
});
