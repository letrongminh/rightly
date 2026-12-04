import { randomUUID } from 'node:crypto';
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
  /** Token ngẫu nhiên của riêng tiến trình; beat/release chỉ đụng dòng khớp token. */
  ownerToken: string;
}

/** Token chủ sở hữu mới cho mỗi tiến trình worker. */
export function newOwnerToken(): string {
  return randomUUID();
}

/**
 * Khoá một worker bằng `worker_heartbeat`. Thành công khi không có dòng nào
 * vừa nhịp trong 2 phút, hoặc dòng vừa nhịp đó là của CHÍNH token này.
 * Cùng `worker_id` nhưng token khác (tiến trình thứ hai) bị từ chối khi còn tươi.
 */
export function acquireWorkerLock(
  db: Db,
  workerId: string,
  now: Date,
  info: WorkerInfo,
): AcquireResult {
  if (typeof workerId !== 'string' || workerId.trim().length === 0) {
    throw new Error('acquireWorkerLock: workerId rỗng');
  }
  if (typeof info.ownerToken !== 'string' || info.ownerToken.length === 0) {
    throw new Error('acquireWorkerLock: thiếu ownerToken');
  }
  const at = now.toISOString();
  const staleBefore = new Date(now.getTime() - STALE_AFTER_MS).toISOString();
  const pid = info.pid ?? process.pid;
  const host = info.host ?? hostname();
  const token = info.ownerToken;

  const transaction = db.transaction((): AcquireResult => {
    const fresh = db
      .prepare(
        `SELECT worker_id, owner_token
           FROM worker_heartbeat
          WHERE beat_at > ?
          ORDER BY beat_at DESC`,
      )
      .all(staleBefore) as { worker_id: string; owner_token: string }[];

    const foreign = fresh.find((row) => row.owner_token !== token);
    if (foreign) return { ok: false, lockedBy: foreign.worker_id };

    const existing = db
      .prepare('SELECT started_at FROM worker_heartbeat WHERE worker_id = ? AND owner_token = ?')
      .get(workerId, token) as { started_at: string } | undefined;

    db.prepare(
      `INSERT INTO worker_heartbeat (worker_id, owner_token, pid, host, started_at, beat_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (worker_id) DO UPDATE SET
         owner_token = excluded.owner_token,
         pid = excluded.pid,
         host = excluded.host,
         beat_at = excluded.beat_at`,
    ).run(workerId, token, pid, host, existing?.started_at ?? at, at);

    return { ok: true };
  });

  return transaction.immediate();
}

/** Cập nhật nhịp sống; false nếu dòng khoá không còn hoặc token khác. */
export function beat(db: Db, workerId: string, now: Date, ownerToken: string): boolean {
  const info = db
    .prepare('UPDATE worker_heartbeat SET beat_at = ? WHERE worker_id = ? AND owner_token = ?')
    .run(now.toISOString(), workerId, ownerToken);
  return info.changes === 1;
}

/** Xoá dòng khoá; chỉ khi token khớp. */
export function release(db: Db, workerId: string, ownerToken: string): boolean {
  const info = db
    .prepare('DELETE FROM worker_heartbeat WHERE worker_id = ? AND owner_token = ?')
    .run(workerId, ownerToken);
  return info.changes === 1;
}
