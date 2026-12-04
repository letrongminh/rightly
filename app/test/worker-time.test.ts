import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { atVnTime, vnDay, vnMonth } from '../src/worker/time.ts';

const TIME_MODULE = new URL('../src/worker/time.ts', import.meta.url);

test('vnDay đúng quanh nửa đêm UTC (17:30Z → ngày kế tiếp ở VN)', () => {
  assert.equal(vnDay(new Date('2026-12-03T17:30:00.000Z')), '2026-12-04');
  assert.equal(vnDay(new Date('2026-12-03T16:59:59.999Z')), '2026-12-03');
  assert.equal(vnDay(new Date('2026-12-04T16:59:59.999Z')), '2026-12-04');
  assert.equal(vnDay(new Date('2026-12-04T17:00:00.000Z')), '2026-12-05');
  assert.equal(vnMonth(new Date('2026-12-03T17:30:00.000Z')), '2026-12');
  assert.equal(vnMonth(new Date('2026-11-30T16:59:59.999Z')), '2026-11');
});

test('atVnTime trả mốc UTC của giờ tường Việt Nam', () => {
  assert.equal(atVnTime('2026-12-04', '06:00').toISOString(), '2026-12-03T23:00:00.000Z');
  assert.equal(atVnTime('2026-12-04', '23:59').toISOString(), '2026-12-04T16:59:00.000Z');
  const day = atVnTime('2026-12-04', '06:00');
  assert.equal(vnDay(day), '2026-12-04');
});

test('không phụ thuộc TZ của tiến trình: chạy con với TZ=UTC và TZ=America/New_York', () => {
  const url = pathToFileURL(fileURLToPath(TIME_MODULE)).href;
  const script = `
    import { vnDay, atVnTime } from ${JSON.stringify(url)};
    console.log(JSON.stringify({
      day: vnDay(new Date('2026-12-03T17:30:00.000Z')),
      target: atVnTime('2026-12-04', '06:00').toISOString(),
    }));
  `;
  const outputs: string[] = [];
  for (const tz of ['UTC', 'America/New_York']) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
      env: { ...process.env, TZ: tz },
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, `con TZ=${tz} lỗi: ${result.stderr}`);
    outputs.push(result.stdout.trim().split('\n').at(-1) ?? '');
  }
  assert.deepEqual(JSON.parse(outputs[0]!), {
    day: '2026-12-04',
    target: '2026-12-03T23:00:00.000Z',
  });
  assert.deepEqual(JSON.parse(outputs[1]!), {
    day: '2026-12-04',
    target: '2026-12-03T23:00:00.000Z',
  });
});
