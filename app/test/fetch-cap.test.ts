import assert from 'node:assert/strict';
import test from 'node:test';
import { CapError, perRunUsd, resolveCap } from '../../scripts/lib/cap.mjs';

function env(vars: Record<string, string> = {}): NodeJS.ProcessEnv {
  return vars as NodeJS.ProcessEnv;
}

test('cap: không có RIGHTLY_MAX_TOTAL_USD thì dùng trần riêng của script', () => {
  assert.equal(resolveCap(0.6, env()), 0.6);
  assert.equal(resolveCap(0, env()), 0);
});

test('cap: hạn mức worker nhỏ hơn trần riêng thì lấy hạn mức worker', () => {
  assert.equal(resolveCap(0.6, env({ RIGHTLY_MAX_TOTAL_USD: '0.1' })), 0.1);
  assert.equal(resolveCap(0.4, env({ RIGHTLY_MAX_TOTAL_USD: '0.35' })), 0.35);
});

test('cap: hạn mức worker lớn hơn trần riêng thì vẫn giữ trần riêng', () => {
  assert.equal(resolveCap(0.25, env({ RIGHTLY_MAX_TOTAL_USD: '1' })), 0.25);
});

test('cap: giá trị rỗng coi như không đặt, giá trị sai hoặc <= 0 báo lỗi cấu hình', () => {
  assert.equal(resolveCap(0.6, env({ RIGHTLY_MAX_TOTAL_USD: '   ' })), 0.6);
  assert.throws(() => resolveCap(0.6, env({ RIGHTLY_MAX_TOTAL_USD: 'abc' })), CapError);
  assert.throws(() => resolveCap(0.6, env({ RIGHTLY_MAX_TOTAL_USD: '0' })), CapError);
  assert.throws(() => resolveCap(0.6, env({ RIGHTLY_MAX_TOTAL_USD: '-1' })), CapError);
});

test('cap: chia hạn mức cho nhiều lần chạy làm tròn XUỐNG để tổng không vượt', () => {
  assert.equal(perRunUsd(0.6, 6), 0.1);
  assert.equal(perRunUsd(0.1, 3), 0.033);
  assert.equal(perRunUsd(0.35, 4), 0.087);
  assert.throws(() => perRunUsd(0.001, 3), CapError);
  assert.throws(() => perRunUsd(1, 0), CapError);
});
