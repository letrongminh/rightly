import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_COMPOSE_CONFIG,
  DEFAULT_DEMAND_CONFIG,
  DEFAULT_ISSUE_CONFIG,
  loadWorkerConfig,
  validateWorkerConfig,
} from '../src/worker/config.ts';
import { REAL_WORKER_CONFIG, workerConfig } from './worker-helpers.ts';

test('config/worker.json thật đọc và kiểm được', () => {
  const cfg = loadWorkerConfig(REAL_WORKER_CONFIG);
  assert.equal(cfg.timezone, 'Asia/Ho_Chi_Minh');
  assert.equal(cfg.dailyAt, '06:00');
  assert.equal(cfg.systemCapDayUsd, 2);
  assert.equal(cfg.systemCapMonthUsd, 45);
  assert.equal(cfg.alertAtPct, 80);
  assert.deepEqual(cfg.humans, ['CPO', 'Lev']);
  assert.deepEqual(cfg.autoPause, { consecutiveErrors: 3, consecutiveZero: 2, dropVs7dPct: 50 });
  assert.deepEqual(cfg.notify, { mode: 'dry', dedupeMinutes: 60 });
  // CPO 08/12/2026: trần token viết tin 2 triệu mỗi ngày (mặc định trong code vẫn 500 nghìn).
  assert.deepEqual(cfg.compose, { ...DEFAULT_COMPOSE_CONFIG, reserveTokens: 2_000_000 });
  assert.deepEqual(cfg.personal, { maxTokensPerDay: 200_000 });
  assert.deepEqual(cfg.issue, DEFAULT_ISSUE_CONFIG);
  assert.deepEqual(cfg.demand, DEFAULT_DEMAND_CONFIG);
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

test('config: humans phải là mảng không rỗng chuỗi; notify live bị từ chối ở S2', () => {
  const base = workerConfig();
  assert.deepEqual(validateWorkerConfig({ ...base, humans: [' CPO ', 'Lev'] }).humans, ['CPO', 'Lev']);
  assert.throws(() => validateWorkerConfig({ ...base, humans: [] }), /humans/);
  assert.throws(() => validateWorkerConfig({ ...base, humans: 'CPO' }), /humans/);
  assert.throws(() => validateWorkerConfig({ ...base, humans: ['CPO', 3] }), /humans/);
  assert.throws(() => validateWorkerConfig({ ...base, humans: ['  '] }), /humans/);
  assert.throws(
    () => validateWorkerConfig({ ...base, notify: { mode: 'live', dedupeMinutes: 60 } }),
    /live.*S2/,
  );
});

test('personal: thiếu khối thì dùng mặc định, giá trị sai bị từ chối', () => {
  const { personal: _personal, ...withoutPersonal } = workerConfig();
  assert.deepEqual(validateWorkerConfig(withoutPersonal).personal, { maxTokensPerDay: 200_000 });
  const base = workerConfig();
  assert.equal(
    validateWorkerConfig({ ...base, personal: { maxTokensPerDay: 0 } }).personal.maxTokensPerDay,
    0,
    '0 hợp lệ (tắt viết câu nối)',
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, personal: { maxTokensPerDay: -1 } }),
    /personal.maxTokensPerDay/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, personal: { maxTokensPerDay: 1.5 } }),
    /personal.maxTokensPerDay/,
  );
  assert.throws(() => validateWorkerConfig({ ...base, personal: { extra: 1 } }), /khoá lạ/);
});

test('compose/issue: thiếu khối thì dùng mặc định, giá trị sai bị từ chối', () => {
  const { compose: _compose, issue: _issue, ...withoutBlocks } = workerConfig();
  const defaults = validateWorkerConfig(withoutBlocks);
  assert.deepEqual(defaults.compose, {
    reserveTokens: 500_000,
    fallbackDeadline: '07:30',
    maxEventAgeDays: 14,
  });
  assert.deepEqual(defaults.issue, { closeAt: '07:45', closeDeadline: '08:30', sendAt: '08:00', maxCards: 10 });
  assert.deepEqual(defaults.demand, DEFAULT_DEMAND_CONFIG);

  const base = workerConfig();
  assert.equal(
    validateWorkerConfig({ ...base, compose: { ...base.compose, reserveTokens: 0 } }).compose
      .reserveTokens,
    0,
    '0 hợp lệ (không chừa token)',
  );
  // Vai kiểm chéo đã chuyển sang `config/ai-providers.json` roles.auditor; khoá cũ bị từ chối.
  assert.throws(
    () =>
      validateWorkerConfig({
        ...base,
        compose: { ...base.compose, verifierModel: 'gemma' } as typeof base.compose,
      }),
    /compose.verifierModel/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, compose: { ...base.compose, reserveTokens: -1 } }),
    /compose.reserveTokens/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, compose: { ...base.compose, reserveTokens: 1.5 } }),
    /compose.reserveTokens/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, compose: { ...base.compose, fallbackDeadline: '7:30' } }),
    /compose.fallbackDeadline/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, compose: { ...base.compose, extra: 1 } }),
    /khoá lạ/,
  );

  assert.throws(
    () => validateWorkerConfig({ ...base, issue: { ...base.issue, closeAt: '24:00' } }),
    /issue.closeAt/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, demand: { ...base.demand, batch: 0 } }),
    /demand.batch/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, demand: { ...base.demand, extra: 1 } }),
    /khoá lạ/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, issue: { ...base.issue, sendAt: '08:0' } }),
    /issue.sendAt/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, issue: { ...base.issue, maxCards: 0 } }),
    /issue.maxCards/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, issue: { ...base.issue, maxCards: 2.5 } }),
    /issue.maxCards/,
  );
  assert.throws(
    () => validateWorkerConfig({ ...base, issue: { ...base.issue, extra: 1 } }),
    /khoá lạ/,
  );
});
