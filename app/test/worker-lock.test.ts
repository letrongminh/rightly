import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import { acquireWorkerLock, beat, release } from '../src/worker/lock.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const minutes = (m: number): Date => new Date(T0.getTime() + m * 60_000);
const info = { pid: 111, host: 'test-host' };

test('khoá worker: worker thứ hai không lấy được trong 2 phút, lấy được sau khi nhịp cũ', (t) => {
  const { db } = createTempDb(t);

  assert.deepEqual(acquireWorkerLock(db, 'worker-a', T0, info), { ok: true });
  const blocked = acquireWorkerLock(db, 'worker-b', minutes(1), info);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.lockedBy, 'worker-a');

  assert.deepEqual(acquireWorkerLock(db, 'worker-a', minutes(1), info), { ok: true });
  assert.equal(beat(db, 'worker-a', minutes(1)), true);
  assert.equal(beat(db, 'nobody', minutes(1)), false);

  const afterStale = acquireWorkerLock(db, 'worker-b', minutes(3), info);
  assert.equal(afterStale.ok, true);

  assert.equal(release(db, 'worker-b'), true);
  assert.equal(release(db, 'worker-b'), false);
  assert.deepEqual(acquireWorkerLock(db, 'worker-c', minutes(4), info), { ok: true });
});

test('khoá worker: chính worker lấy lại khoá giữ started_at', (t) => {
  const { db } = createTempDb(t);
  acquireWorkerLock(db, 'worker-a', T0, info);
  const before = db.prepare('SELECT started_at, beat_at FROM worker_heartbeat WHERE worker_id = ?').get('worker-a') as {
    started_at: string;
    beat_at: string;
  };
  acquireWorkerLock(db, 'worker-a', minutes(1), info);
  const after = db.prepare('SELECT started_at, beat_at FROM worker_heartbeat WHERE worker_id = ?').get('worker-a') as {
    started_at: string;
    beat_at: string;
  };
  assert.equal(after.started_at, before.started_at);
  assert.equal(after.beat_at, minutes(1).toISOString());
});
