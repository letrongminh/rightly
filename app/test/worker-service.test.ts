import assert from 'node:assert/strict';
import test from 'node:test';
import { runServiceLoop } from '../src/worker/service.ts';
import type { StopFlag } from '../src/worker/service.ts';

test('service: tín hiệu dừng khi đang chạy → chờ việc xong rồi mới trả về, không nhận việc mới', async () => {
  const stop: StopFlag = { requested: false };
  const gate: { resolve?: () => void } = {};
  let runCalls = 0;
  let beatCalls = 0;
  let syncCalls = 0;
  let scheduleCalls = 0;

  const loop = runServiceLoop(
    {
      beat: () => {
        beatCalls += 1;
      },
      sync: () => {
        syncCalls += 1;
      },
      schedule: () => {
        scheduleCalls += 1;
      },
      run: async () => {
        runCalls += 1;
        await new Promise<void>((resolve) => {
          gate.resolve = resolve;
        });
      },
      tickMs: 0,
      log: () => {},
    },
    stop,
  );

  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(runCalls, 1, 'việc đầu tiên đang chạy');
  assert.ok(gate.resolve, 'run phải đang chờ');

  stop.requested = true;
  gate.resolve();
  await loop;

  assert.equal(runCalls, 1, 'không nhận việc mới sau tín hiệu dừng');
  assert.equal(beatCalls, 1);
  assert.equal(syncCalls, 1);
  assert.equal(scheduleCalls, 1);
});

test('service: mỗi tick đồng bộ lại bản khai trước khi đặt lịch và chạy', async () => {
  const stop: StopFlag = { requested: false };
  let syncs = 0;
  let schedules = 0;
  let runs = 0;

  await runServiceLoop(
    {
      beat: () => {},
      sync: () => {
        syncs += 1;
      },
      schedule: () => {
        schedules += 1;
      },
      run: async () => {
        runs += 1;
        if (runs === 3) stop.requested = true;
      },
      tickMs: 0,
      log: () => {},
    },
    stop,
  );

  assert.equal(runs, 3);
  assert.equal(syncs, 3, 'sync chạy ở mọi tick, kể cả khi bản khai không đổi');
  assert.equal(schedules, 3);
});

test('service: việc chạy quá hạn chờ → dừng chờ và ghi log', async () => {
  const stop: StopFlag = { requested: false };
  const logs: string[] = [];
  const started = Date.now();

  await runServiceLoop(
    {
      beat: () => {},
      sync: () => {},
      schedule: () => {},
      run: () => new Promise<void>(() => {}),
      tickMs: 0,
      shutdownGraceMs: 25,
      log: (message) => logs.push(message),
    },
    stop,
  );

  assert.ok(Date.now() - started >= 20, 'phải chờ hết hạn chờ');
  assert.ok(
    logs.some((message) => message.includes('10 phút')),
    `phải ghi log hết hạn chờ: ${logs.join(' | ')}`,
  );
});
