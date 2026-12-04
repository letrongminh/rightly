import { randomUUID } from 'node:crypto';
import type { Db } from './connect.ts';

/** Hạn thuê mặc định theo kiểu việc (kien-truc/05 §4.3). */
export const LEASE_MS = {
  fetch: 30 * 60 * 1000,
  default: 10 * 60 * 1000,
} as const;

/** Lùi sau mỗi lần lỗi: 1 phút, 5 phút, 15 phút (lần thứ tư trở đi giữ 15 phút). */
export const BACKOFF_MS = [1 * 60 * 1000, 5 * 60 * 1000, 15 * 60 * 1000] as const;

const MAX_ERROR_CHARS = 2000;
const MAX_CLAIM_ITERATIONS = 1000;

export type JobStatus = 'queued' | 'running' | 'done' | 'failed' | 'dead';

/** Một dòng bảng `job`, đọc/ghi nguyên dạng snake_case. */
export interface Job {
  id: number;
  kind: string;
  source_id: string | null;
  owner_tenant_id: string | null;
  payload_json: string;
  idem_key: string;
  status: JobStatus;
  priority: number;
  attempts: number;
  max_attempts: number;
  run_after: string;
  locked_until: string | null;
  locked_by: string | null;
  heartbeat_at: string | null;
  last_error: string | null;
  lease_token: string | null;
  created_at: string;
  updated_at: string;
  finished_at: string | null;
}

export interface EnqueueInput {
  kind: string;
  idemKey: string;
  sourceId?: string | null;
  payload?: unknown;
  /** Mốc sẵn sàng chạy: Date hoặc chuỗi ISO-8601. Mặc định `now`. */
  runAfter?: Date | string;
  priority?: number;
  maxAttempts?: number;
  ownerTenantId?: string | null;
}

export interface EnqueueResult {
  id: number;
  created: boolean;
}

export interface ClaimInput {
  workerId: string;
  kinds?: string[];
}

export interface FailResult {
  status: 'queued' | 'dead';
  runAfter: string | null;
}

/** Lỗi khi token thuê không còn khớp (việc đã bị thu hồi hoặc xử lý xong). */
export class LeaseLostError extends Error {
  readonly jobId: number;

  constructor(jobId: number) {
    super(`Mất hạn thuê của việc ${jobId}: token không khớp hoặc việc không còn ở trạng thái running`);
    this.name = 'LeaseLostError';
    this.jobId = jobId;
  }
}

function isoAt(date: Date): string {
  return date.toISOString();
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function leaseMsFor(kind: string): number {
  return kind === 'fetch' ? LEASE_MS.fetch : LEASE_MS.default;
}

function backoffMsFor(attempt: number): number {
  const index = Math.min(Math.max(attempt - 1, 0), BACKOFF_MS.length - 1);
  return BACKOFF_MS[index] ?? BACKOFF_MS[BACKOFF_MS.length - 1]!;
}

function getJob(db: Db, id: number): Job | undefined {
  return db.prepare('SELECT * FROM job WHERE id = ?').get(id) as Job | undefined;
}

/**
 * Thêm một việc; trùng `(idem_key, owner_key)` thì không tạo dòng mới.
 * Trả id của dòng hiện có (dù vừa tạo hay đã có) và cờ `created`.
 */
export function enqueue(db: Db, input: EnqueueInput, now: Date): EnqueueResult {
  const at = isoAt(now);
  const runAfter = input.runAfter === undefined ? at : toIso(input.runAfter);
  const info = db
    .prepare(
      `INSERT INTO job (kind, source_id, owner_tenant_id, payload_json, idem_key,
                        status, priority, attempts, max_attempts, run_after,
                        created_at, updated_at)
       VALUES (@kind, @source_id, @owner_tenant_id, @payload_json, @idem_key,
               'queued', @priority, 0, @max_attempts, @run_after,
               @created_at, @updated_at)
       ON CONFLICT (idem_key, owner_key) DO NOTHING`,
    )
    .run({
      kind: input.kind,
      source_id: input.sourceId ?? null,
      owner_tenant_id: input.ownerTenantId ?? null,
      payload_json: JSON.stringify(input.payload ?? {}),
      idem_key: input.idemKey,
      priority: Math.trunc(input.priority ?? 0),
      max_attempts: Math.trunc(input.maxAttempts ?? 3),
      run_after: runAfter,
      created_at: at,
      updated_at: at,
    });

  if (info.changes === 1) {
    return { id: Number(info.lastInsertRowid), created: true };
  }

  const existing = db
    .prepare('SELECT id FROM job WHERE idem_key = ? AND owner_key = ?')
    .get(input.idemKey, input.ownerTenantId ?? '') as { id: number } | undefined;
  if (!existing) throw new Error(`Không tìm thấy việc trùng khoá ${input.idemKey}`);
  return { id: existing.id, created: false };
}

/**
 * Nhận MỘT việc trong `BEGIN IMMEDIATE`:
 *  - việc queued đã đến hạn, hoặc
 *  - việc running có hạn thuê đã hết (worker chết) → thu hồi.
 * Hết hạn thuê mà đã chạm trần số lần thử thì đánh dấu `dead` rồi tìm việc kế.
 */
export function claim(db: Db, input: ClaimInput, now: Date): Job | null {
  const at = isoAt(now);
  const kinds = input.kinds && input.kinds.length > 0 ? input.kinds : null;
  const kindFilter = kinds ? `AND kind IN (${kinds.map(() => '?').join(', ')})` : '';

  const pick = db.prepare(
    `SELECT * FROM job
     WHERE ((status = 'queued' AND run_after <= ?)
            OR (status = 'running' AND locked_until IS NOT NULL AND locked_until < ?))
       ${kindFilter}
     ORDER BY priority DESC, id ASC
     LIMIT 1`,
  );
  const params = [at, at, ...(kinds ?? [])];

  const claimTx = db.transaction((): Job | null => {
    for (let i = 0; i < MAX_CLAIM_ITERATIONS; i += 1) {
      const job = pick.get(...params) as Job | undefined;
      if (!job) return null;

      if (job.status === 'running' && job.attempts >= job.max_attempts) {
        db.prepare(
          `UPDATE job
             SET status = 'dead', finished_at = ?, updated_at = ?,
                 lease_token = NULL, locked_until = NULL, locked_by = NULL
           WHERE id = ?`,
        ).run(at, at, job.id);
        continue;
      }

      const token = randomUUID();
      const lockedUntil = isoAt(new Date(now.getTime() + leaseMsFor(job.kind)));
      db.prepare(
        `UPDATE job
           SET status = 'running', attempts = attempts + 1, lease_token = ?,
               locked_by = ?, locked_until = ?, heartbeat_at = ?, updated_at = ?
         WHERE id = ?`,
      ).run(token, input.workerId, lockedUntil, at, at, job.id);

      const claimed = getJob(db, job.id);
      if (!claimed) throw new Error(`Việc ${job.id} biến mất sau khi nhận`);
      return claimed;
    }
    throw new Error(`claim(): quá ${MAX_CLAIM_ITERATIONS} vòng thu hồi việc`);
  });

  return claimTx.immediate();
}

/** Gia hạn hạn thuê nếu token khớp và việc còn running. Trả false nếu mất hạn thuê. */
export function heartbeat(db: Db, jobId: number, leaseToken: string, now: Date): boolean {
  const at = isoAt(now);
  const job = db
    .prepare('SELECT kind, status, lease_token FROM job WHERE id = ?')
    .get(jobId) as Pick<Job, 'kind' | 'status' | 'lease_token'> | undefined;
  if (!job || job.status !== 'running' || job.lease_token !== leaseToken) return false;

  const lockedUntil = isoAt(new Date(now.getTime() + leaseMsFor(job.kind)));
  const info = db
    .prepare(
      `UPDATE job
         SET locked_until = ?, heartbeat_at = ?, updated_at = ?
       WHERE id = ? AND lease_token = ? AND status = 'running'`,
    )
    .run(lockedUntil, at, at, jobId, leaseToken);
  return info.changes === 1;
}

/**
 * Đánh dấu xong và đặt các việc kế tiếp trong CÙNG một giao dịch.
 * Token không khớp → LeaseLostError, không ghi gì (kể cả việc kế tiếp).
 */
export function complete(
  db: Db,
  jobId: number,
  leaseToken: string,
  next: EnqueueInput[],
  now: Date,
): void {
  const at = isoAt(now);
  const tx = db.transaction(() => {
    const job = getJob(db, jobId);
    if (!job || job.status !== 'running' || job.lease_token !== leaseToken) {
      throw new LeaseLostError(jobId);
    }

    db.prepare(
      `UPDATE job
         SET status = 'done', finished_at = ?, updated_at = ?,
             lease_token = NULL, locked_until = NULL, locked_by = NULL
       WHERE id = ?`,
    ).run(at, at, jobId);

    for (const item of next) enqueue(db, item, now);
  });
  tx.immediate();
}

/**
 * Ghi lỗi: còn lượt thì đưa về `queued` với lùi dần (1/5/15 phút),
 * hết lượt thì `dead`. Token không khớp → LeaseLostError.
 */
export function fail(
  db: Db,
  jobId: number,
  leaseToken: string,
  error: unknown,
  now: Date,
): FailResult {
  const at = isoAt(now);
  const message = String(error instanceof Error ? error.message : error).slice(0, MAX_ERROR_CHARS);

  const tx = db.transaction((): FailResult => {
    const job = getJob(db, jobId);
    if (!job || job.status !== 'running' || job.lease_token !== leaseToken) {
      throw new LeaseLostError(jobId);
    }

    if (job.attempts < job.max_attempts) {
      const runAfter = isoAt(new Date(now.getTime() + backoffMsFor(job.attempts)));
      db.prepare(
        `UPDATE job
           SET status = 'queued', run_after = ?, last_error = ?, updated_at = ?,
               lease_token = NULL, locked_until = NULL, locked_by = NULL
         WHERE id = ?`,
      ).run(runAfter, message, at, jobId);
      return { status: 'queued', runAfter };
    }

    db.prepare(
      `UPDATE job
         SET status = 'dead', last_error = ?, updated_at = ?, finished_at = ?,
             lease_token = NULL, locked_until = NULL, locked_by = NULL
       WHERE id = ?`,
    ).run(message, at, at, jobId);
    return { status: 'dead', runAfter: null };
  });

  return tx.immediate();
}
