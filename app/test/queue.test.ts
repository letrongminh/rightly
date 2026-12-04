import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import {
  BACKOFF_MS,
  LeaseLostError,
  claim,
  complete,
  enqueue,
  fail,
  heartbeat,
} from '../src/db/queue.ts';
import { createTempDb } from './helpers.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const minutes = (m: number): Date => new Date(T0.getTime() + m * 60_000);

function countJobs(db: Db): number {
  return (db.prepare('SELECT count(*) AS n FROM job').get() as { n: number }).n;
}

function jobRow(db: Db, id: number): { status: string; attempts: number; run_after: string; lease_token: string | null; last_error: string | null } {
  return db
    .prepare('SELECT status, attempts, run_after, lease_token, last_error FROM job WHERE id = ?')
    .get(id) as {
    status: string;
    attempts: number;
    run_after: string;
    lease_token: string | null;
    last_error: string | null;
  };
}

test('enqueue cùng idem_key hai lần chỉ tạo một việc', (t) => {
  const { db } = createTempDb(t);

  const first = enqueue(db, { kind: 'records', idemKey: 'records:nguon:1' }, T0);
  const second = enqueue(db, { kind: 'records', idemKey: 'records:nguon:1' }, minutes(5));

  assert.equal(first.created, true);
  assert.equal(second.created, false);
  assert.equal(first.id, second.id);
  assert.equal(countJobs(db), 1);

  // Khác tenant thì khác owner_key → tạo được dòng mới.
  const other = enqueue(
    db,
    { kind: 'records', idemKey: 'records:nguon:1', ownerTenantId: 'tenant-a' },
    T0,
  );
  assert.equal(other.created, true);
  assert.notEqual(other.id, first.id);
  assert.equal(countJobs(db), 2);
});

test('claim → heartbeat → complete đặt 2 việc kế tiếp trong cùng giao dịch', (t) => {
  const { db } = createTempDb(t);
  const { id } = enqueue(db, { kind: 'records', idemKey: 'records:nguon:1' }, T0);

  const job = claim(db, { workerId: 'worker-a' }, T0);
  assert.ok(job);
  assert.equal(job.id, id);
  assert.equal(job.status, 'running');
  assert.equal(job.attempts, 1);
  assert.equal(job.locked_by, 'worker-a');
  assert.ok(job.lease_token);
  assert.equal(job.locked_until, minutes(10).toISOString());

  assert.equal(heartbeat(db, id, job.lease_token, minutes(3)), true);
  const afterHeartbeat = jobRow(db, id);
  assert.equal(afterHeartbeat.lease_token, job.lease_token);

  const next = [
    { kind: 'resolve', idemKey: 'resolve:nguon:1' },
    { kind: 'select', idemKey: 'select:nguon:1' },
  ];

  assert.throws(
    () => complete(db, id, 'token-sai', next, minutes(4)),
    (error: unknown) => error instanceof LeaseLostError,
  );
  assert.equal(countJobs(db), 1, 'token sai: chưa được đặt việc kế tiếp');

  complete(db, id, job.lease_token, next, minutes(4));
  assert.equal(jobRow(db, id).status, 'done');
  assert.equal(countJobs(db), 3, 'hai việc kế tiếp được đặt trong cùng giao dịch');

  const queued = db
    .prepare("SELECT kind FROM job WHERE status = 'queued' ORDER BY id")
    .all() as { kind: string }[];
  assert.deepEqual(
    queued.map((row) => row.kind),
    ['resolve', 'select'],
  );
});

test('hết hạn thuê: worker B thu hồi được; worker A complete thì LeaseLostError (fetch 30 phút)', (t) => {
  const { db } = createTempDb(t);
  const { id } = enqueue(db, { kind: 'records', idemKey: 'records:nguon:1' }, T0);

  const jobA = claim(db, { workerId: 'worker-a' }, T0);
  assert.ok(jobA);
  assert.equal(claim(db, { workerId: 'worker-b' }, minutes(9)), null, 'chưa hết 10 phút');

  const jobB = claim(db, { workerId: 'worker-b' }, minutes(11));
  assert.ok(jobB, 'quá 10 phút thì thu hồi được');
  assert.equal(jobB.id, id);
  assert.equal(jobB.attempts, 2);
  assert.notEqual(jobB.lease_token, jobA.lease_token);
  const tokenA = jobA.lease_token;
  assert.ok(tokenA);

  assert.throws(
    () => complete(db, id, tokenA, [], minutes(12)),
    (error: unknown) => error instanceof LeaseLostError,
  );

  const { id: fetchId } = enqueue(db, { kind: 'fetch', idemKey: 'fetch:nguon:2026-12-04' }, T0);
  const fetchA = claim(db, { workerId: 'worker-a', kinds: ['fetch'] }, T0);
  assert.ok(fetchA);
  assert.equal(fetchA.id, fetchId);
  assert.equal(fetchA.locked_until, minutes(30).toISOString());
  assert.equal(
    claim(db, { workerId: 'worker-b', kinds: ['fetch'] }, minutes(11)),
    null,
    'fetch chưa hết 30 phút',
  );
  const fetchB = claim(db, { workerId: 'worker-b', kinds: ['fetch'] }, minutes(31));
  assert.ok(fetchB, 'fetch hết 30 phút thì thu hồi được');
  assert.equal(fetchB.id, fetchId);
  assert.equal(fetchB.attempts, 2);
});

test('fail lùi 1/5/15 phút rồi dead; thu hồi hết hạn khi đã chạm trần thì dead', (t) => {
  const { db } = createTempDb(t);
  const { id } = enqueue(
    db,
    { kind: 'records', idemKey: 'records:nguon:1', maxAttempts: 4 },
    T0,
  );

  const expectations = [
    { now: T0, backoff: BACKOFF_MS[0] },
    { now: minutes(1), backoff: BACKOFF_MS[1] },
    { now: minutes(6), backoff: BACKOFF_MS[2] },
  ];

  for (const step of expectations) {
    const job = claim(db, { workerId: 'worker-a' }, step.now);
    assert.ok(job);
    assert.ok(job.lease_token);
    const result = fail(db, job.id, job.lease_token, new Error('lỗi thử'), step.now);
    assert.equal(result.status, 'queued');
    assert.equal(
      result.runAfter,
      new Date(step.now.getTime() + step.backoff).toISOString(),
    );
    assert.equal(jobRow(db, id).run_after, result.runAfter);
  }

  const last = claim(db, { workerId: 'worker-a' }, minutes(21));
  assert.ok(last);
  assert.ok(last.lease_token);
  const dead = fail(db, last.id, last.lease_token, new Error('x'.repeat(3000)), minutes(21));
  assert.equal(dead.status, 'dead');
  assert.equal(jobRow(db, id).status, 'dead');
  assert.equal(jobRow(db, id).last_error?.length, 2000, 'last_error cắt ở 2000 ký tự');

  // Thu hồi hết hạn khi attempts >= max_attempts → dead và nhận việc kế tiếp.
  const { id: doomed } = enqueue(
    db,
    { kind: 'select', idemKey: 'select:nguon:1', maxAttempts: 1 },
    T0,
  );
  const { id: nextId } = enqueue(db, { kind: 'publish', idemKey: 'publish:nguon:1' }, T0);

  const claimedDoomed = claim(db, { workerId: 'worker-a', kinds: ['select'] }, T0);
  assert.ok(claimedDoomed);
  assert.equal(claimedDoomed.id, doomed);

  const afterExpiry = claim(db, { workerId: 'worker-b' }, minutes(11));
  assert.ok(afterExpiry, 'việc kế tiếp vẫn nhận được');
  assert.equal(afterExpiry.id, nextId);
  assert.equal(jobRow(db, doomed).status, 'dead');
});

test('kill -9 giữa chừng: việc còn nguyên và thu hồi được với attempts = 2', async (t) => {
  const { db, path } = createTempDb(t);
  const { id } = enqueue(db, { kind: 'records', idemKey: 'records:kill9:1' }, new Date());

  const fixture = fileURLToPath(new URL('./fixtures/claim-and-hang.ts', import.meta.url));
  const child = spawn(process.execPath, [fixture, path], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  t.after(() => {
    if (child.exitCode === null) child.kill('SIGKILL');
  });

  const claimed = await new Promise<{ pid: number; id: number; attempts: number }>(
    (resolve, reject) => {
      let buffered = '';
      const timer = setTimeout(() => reject(new Error('con chưa nhận việc sau 10 giây')), 10_000);
      child.stdout.on('data', (chunk: Buffer) => {
        buffered += chunk.toString('utf8');
        const newline = buffered.indexOf('\n');
        if (newline === -1) return;
        clearTimeout(timer);
        resolve(JSON.parse(buffered.slice(0, newline)) as { pid: number; id: number; attempts: number });
      });
      child.on('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.stderr.on('data', (chunk: Buffer) => {
        process.stderr.write(chunk);
      });
    },
  );

  assert.equal(claimed.id, id);
  assert.equal(claimed.attempts, 1);
  assert.equal(jobRow(db, id).status, 'running');

  child.kill('SIGKILL');
  const exit = await new Promise<{ code: number | null; signal: string | null }>((resolve) => {
    child.on('exit', (code, signal) => resolve({ code, signal }));
  });
  assert.equal(exit.signal, 'SIGKILL');

  // Hạn thuê 10 phút đã qua; worker mới thu hồi đúng việc đó.
  const reclaimed = claim(db, { workerId: 'worker-after-kill' }, new Date(Date.now() + 11 * 60_000));
  assert.ok(reclaimed, 'phải thu hồi được việc bị bỏ lại');
  assert.equal(reclaimed.id, id);
  assert.equal(reclaimed.attempts, 2);
  assert.equal(reclaimed.status, 'running');
});
