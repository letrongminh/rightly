import assert from 'node:assert/strict';
import test from 'node:test';
import { attachStopSignals, runServiceLoop } from '../src/worker/service.ts';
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

test('service: việc chạy quá hạn chờ → ghi log và TIẾP TỤC chờ, không trả về khi việc còn chạy', async () => {
  const stop: StopFlag = { requested: false };
  const logs: string[] = [];
  const gate: { resolve?: () => void } = {};
  let returned = false;

  const loop = runServiceLoop(
    {
      beat: () => {},
      sync: () => {},
      schedule: () => {},
      run: () =>
        new Promise<void>((resolve) => {
          gate.resolve = resolve;
        }),
      tickMs: 0,
      shutdownGraceMs: 25,
      log: (message) => logs.push(message),
    },
    stop,
  ).then(() => {
    returned = true;
  });

  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(returned, false, 'quá hạn chờ vẫn không được trả về khi việc còn chạy');
  assert.ok(
    logs.some((message) => message.includes('quá 10 phút') && message.includes('vẫn chờ')),
    `phải ghi log quá hạn chờ: ${logs.join(' | ')}`,
  );

  stop.requested = true;
  gate.resolve?.();
  await loop;
  assert.equal(returned, true, 'chỉ trả về sau khi việc đang chạy xong');
});

test('service: nhịp sống ném lỗi (SQLITE_BUSY) được ghi log, vòng lặp chạy tiếp', async () => {
  const stop: StopFlag = { requested: false };
  const logs: string[] = [];
  let beats = 0;
  let runs = 0;

  await runServiceLoop(
    {
      beat: () => {
        beats += 1;
        if (beats === 1) throw new Error('SQLITE_BUSY');
      },
      sync: () => {},
      schedule: () => {},
      run: async () => {
        runs += 1;
        if (runs === 2) stop.requested = true;
      },
      tickMs: 0,
      log: (message) => logs.push(message),
    },
    stop,
  );

  assert.equal(beats, 2, 'vẫn đập nhịp ở tick sau');
  assert.equal(runs, 2, 'vẫn chạy việc sau khi beat lỗi một lần');
  assert.ok(
    logs.some((message) => message.includes('nhịp sống') && message.includes('SQLITE_BUSY')),
    `phải ghi log lỗi nhịp sống: ${logs.join(' | ')}`,
  );
});

test('service: bản khai bị từ chối trong tick được chuyển cho notifyRejected (chỉ đường dẫn khoá)', async () => {
  const stop: StopFlag = { requested: false };
  const seen: { file: string; id: string | null; keyPath: string }[][] = [];
  let runs = 0;

  await runServiceLoop(
    {
      beat: () => {},
      sync: () => [
        { file: 'alpha.json', id: 'alpha', keyPath: '$.spec.apiToken' },
        { file: 'beta.json', id: null, keyPath: '$.spec.params[0][1]' },
      ],
      notifyRejected: (rejected) => {
        seen.push(rejected);
      },
      schedule: () => {},
      run: async () => {
        runs += 1;
        stop.requested = true;
      },
      tickMs: 0,
      log: () => {},
    },
    stop,
  );

  assert.equal(runs, 1);
  assert.deepEqual(seen, [
    [
      { file: 'alpha.json', id: 'alpha', keyPath: '$.spec.apiToken' },
      { file: 'beta.json', id: null, keyPath: '$.spec.params[0][1]' },
    ],
  ]);
  assert.equal(JSON.stringify(seen).includes('super-secret'), false, 'không lộ giá trị, chỉ đường dẫn');
});

test('service: attachStopSignals đặt cờ dừng khi SIGINT/SIGTERM và gỡ được', () => {
  const stop: StopFlag = { requested: false };
  const detach = attachStopSignals(stop);
  process.emit('SIGTERM');
  assert.equal(stop.requested, true);
  detach();

  const again: StopFlag = { requested: false };
  const detachAgain = attachStopSignals(again);
  process.emit('SIGINT');
  assert.equal(again.requested, true);
  detachAgain();
});
