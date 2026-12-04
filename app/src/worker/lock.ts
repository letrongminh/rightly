import { hostname } from 'node:os';
import type { Db } from '../db/connect.ts';

export const STALE_AFTER_MS = 2 * 60 * 1000;

export interface AcquireResult {
  ok: boolean;
  /** Worker đang giữ khoá khi `ok` là false. */
  lockedBy?: string;
}

export interface WorkerInfo {
  pid?: number;
  host?: string;
}

/**
 * Khoá một worker bằng `worker_heartbeat`: chỉ thành công khi không có worker
 * KHÁC có `beat_at` trong 2 phút gần nhất.
 */
export function acquireWorkerLock(
  db: Db,
  workerId: string,
  now: Date,
  info: WorkerInfo = {},
): AcquireResult {
  if (typeof workerId !== 'string' || workerId.trim().length === 0) {
    throw new Error('acquireWorkerLock: workerId rỗng');
  }
  const at = now.toISOString();
  const staleBefore = new Date(now.getTime() - STALE_AFTER_MS).toISOString();
  const pid = info.pid ?? process.pid;
  const host = info.host ?? hostname();

  const transaction = db.transaction((): AcquireResult => {
    const other = db
      .prepare(
        `SELECT worker_id FROM worker_heartbeat
          WHERE worker_id <> ? AND beat_at > ?
          ORDER BY beat_at DESC
          LIMIT 1`,
      )
      .get(workerId, staleBefore) as { worker_id: string } | undefined;
    if (other) return { ok: false, lockedBy: other.worker_id };

    const existing = db
      .prepare('SELECT started_at FROM worker_heartbeat WHERE worker_id = ?')
      .get(workerId) as { started_at: string } | undefined;

    db.prepare(
      `INSERT INTO worker_heartbeat (worker_id, pid, host, started_at, beat_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (worker_id) DO UPDATE SET
         pid = excluded.pid,
         host = excluded.host,
         beat_at = excluded.beat_at`,
    ).run(workerId, pid, host, existing?.started_at ?? at, at);

    return { ok: true };
  });

  return transaction.immediate();
}

/** Cập nhật nhịp sống; false nếu dòng khoá không còn (đã release). */
export function beat(db: Db, workerId: string, now: Date): boolean {
  const info = db
    .prepare('UPDATE worker_heartbeat SET beat_at = ? WHERE worker_id = ?')
    .run(now.toISOString(), workerId);
  return info.changes === 1;
}

export function release(db: Db, workerId: string): boolean {
  const info = db.prepare('DELETE FROM worker_heartbeat WHERE worker_id = ?').run(workerId);
  return info.changes === 1;
}
