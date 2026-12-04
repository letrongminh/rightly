import assert from 'node:assert/strict';
import test from 'node:test';
import { loadWorkerConfig, validateWorkerConfig } from '../src/worker/config.ts';
import { REAL_WORKER_CONFIG, workerConfig } from './worker-helpers.ts';

test('config/worker.json thật đọc và kiểm được', () => {
  const cfg = loadWorkerConfig(REAL_WORKER_CONFIG);
  assert.equal(cfg.timezone, 'Asia/Ho_Chi_Minh');
  assert.equal(cfg.dailyAt, '06:00');
  assert.equal(cfg.systemCapDayUsd, 2);
  assert.equal(cfg.systemCapMonthUsd, 45);
  assert.equal(cfg.alertAtPct, 80);
  assert.deepEqual(cfg.autoPause, { consecutiveErrors: 3, consecutiveZero: 2, dropVs7dPct: 50 });
  assert.deepEqual(cfg.notify, { mode: 'dry', dedupeMinutes: 60 });
});

test('khoá lạ hoặc giá trị sai đều throw', () => {
  const base = workerConfig();
  assert.throws(() => validateWorkerConfig({ ...base, unknownKey: 1 }), /khoá lạ/);
  assert.throws(() => validateWorkerConfig({ ...base, dailyAt: '6:00' }), /dailyAt/);
  assert.throws(() => validateWorkerConfig({ ...base, timezone: 'Mars/Olympus' }), /timezone/);
  assert.throws(
    () => validateWorkerConfig({ ...base, notify: { mode: 'sms', dedupeMinutes: 60 } }),
    /notify.mode/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, autoPause: { ...base.autoPause, extra: 1 } }),
    /khoá lạ/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, systemCapDayUsd: -1 }),
    /systemCapDayUsd/,
  );
  assert.throws(() => validateWorkerConfig([]), /object/);
});
