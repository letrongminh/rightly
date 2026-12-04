import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import { acquireWorkerLock, beat, release } from '../src/worker/lock.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const minutes = (m: number): Date => new Date(T0.getTime() + m * 60_000);
const tokenA = 'token-a';
const tokenB = 'token-b';
const infoA = { pid: 111, host: 'test-host', ownerToken: tokenA };
const infoB = { pid: 222, host: 'test-host', ownerToken: tokenB };

test('khoá worker: worker khác không lấy được trong 2 phút, lấy được sau khi nhịp cũ', (t) => {
  const { db } = createTempDb(t);

  assert.deepEqual(acquireWorkerLock(db, 'worker-a', T0, infoA), { ok: true });
  const blocked = acquireWorkerLock(db, 'worker-b', minutes(1), infoB);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.lockedBy, 'worker-a');

  assert.deepEqual(acquireWorkerLock(db, 'worker-a', minutes(1), infoA), { ok: true });
  assert.equal(beat(db, 'worker-a', minutes(1), tokenA), true);
  assert.equal(beat(db, 'worker-a', minutes(1), tokenB), false);
  assert.equal(beat(db, 'nobody', minutes(1), tokenA), false);

  const afterStale = acquireWorkerLock(db, 'worker-b', minutes(3), infoB);
  assert.equal(afterStale.ok, true);

  assert.equal(release(db, 'worker-b', tokenA), false, 'token khác không xoá được khoá');
  assert.equal(release(db, 'worker-b', tokenB), true);
  assert.equal(release(db, 'worker-b', tokenB), false);
  assert.deepEqual(acquireWorkerLock(db, 'worker-c', minutes(4), infoA), { ok: true });
});

test('khoá worker: cùng worker_id nhưng token khác bị từ chối khi dòng còn tươi', (t) => {
  const { db } = createTempDb(t);

  assert.deepEqual(acquireWorkerLock(db, 'worker-main', T0, infoA), { ok: true });

  const sameId = acquireWorkerLock(db, 'worker-main', minutes(1), infoB);
  assert.equal(sameId.ok, false, 'tiến trình thứ hai cùng id phải bị chặn');
  assert.equal(sameId.lockedBy, 'worker-main');

  assert.equal(beat(db, 'worker-main', minutes(1), tokenB), false, 'token lạ không beat được');
  assert.equal(release(db, 'worker-main', tokenB), false, 'token lạ không release được');
  assert.equal(beat(db, 'worker-main', minutes(1), tokenA), true);

  // Quá 2 phút không nhịp: dòng cũ hết tươi, tiến trình mới được lấy (kể cả cùng id).
  const stolen = acquireWorkerLock(db, 'worker-main', minutes(4), infoB);
  assert.equal(stolen.ok, true);
  assert.equal(beat(db, 'worker-main', minutes(5), tokenA), false, 'token cũ mất quyền sau khi bị lấy');
  assert.equal(beat(db, 'worker-main', minutes(5), tokenB), true);
});

test('khoá worker: chính worker lấy lại khoá giữ started_at', (t) => {
  const { db } = createTempDb(t);
  acquireWorkerLock(db, 'worker-a', T0, infoA);
  const before = db.prepare('SELECT started_at, beat_at FROM worker_heartbeat WHERE worker_id = ?').get('worker-a') as {
    started_at: string;
    beat_at: string;
  };
  acquireWorkerLock(db, 'worker-a', minutes(1), infoA);
  const after = db.prepare('SELECT started_at, beat_at FROM worker_heartbeat WHERE worker_id = ?').get('worker-a') as {
    started_at: string;
    beat_at: string;
  };
  assert.equal(after.started_at, before.started_at);
  assert.equal(after.beat_at, minutes(1).toISOString());
});
