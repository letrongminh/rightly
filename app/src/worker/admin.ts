import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import { getSourceRow, nonEmptyString } from './common.ts';
import type { WorkerConfig } from './config.ts';

/**
 * Điều #8: agent không được tự duyệt, tự bật, tự điền "đã đọc".
 * Chỉ khớp TRỌN TỪ: "Botan", "Abbott", "Systems Team" không bị coi là agent;
 * "Claude", "AI", "GPT-5" thì bị.
 */
export const AGENT_ACTOR =
  /\b(agent|claude|opencode|gpt|llm|bot|system|assistant|ai|deepseek|openai|gemini|anthropic|gemma)\b/i;

/**
 * Tên người thao tác ghi vào nhật ký khi việc đến từ trang /admin (chỉ CPO vào
 * được). Hằng số này phải có trong `humans` của `config/worker.json` và vẫn đi
 * qua `assertHumanActor` (điều #8).
 */
export const CPO_ACTOR = 'CPO';

/** Tên người hợp lệ: khớp chính xác (sau trim) danh sách `humans` và không phải tên agent. */
export function isHumanName(name: string, humans: readonly string[]): boolean {
  const trimmed = name.trim();
  if (trimmed.length === 0) return false;
  if (AGENT_ACTOR.test(trimmed)) return false;
  return humans.includes(trimmed);
}

/** Tên người thao tác: khác rỗng, trong danh sách duyệt, và không phải tên agent. */
export function assertHumanActor(by: string, humans: readonly string[]): string {
  const name = typeof by === 'string' ? by.trim() : '';
  if (name.length === 0) {
    throw new Error('Cần tên người thao tác (--by <tên>)');
  }
  if (!isHumanName(name, humans)) {
    throw new Error(
      `"${name}" không phải người thật trong danh sách duyệt (worker.json: humans); agent/system không được tự duyệt hay bật nguồn (điều #8)`,
    );
  }
  return name;
}

export interface RetryJobResult {
  jobId: number;
  sourceId: string | null;
  previousReason: string | null;
}

/**
 * Thử lại một việc đã `dead` do lỗi có thể đã bị thu tiền. Chỉ người thật
 * (điều #8) được gọi; khoản giữ chỗ cũ KHÔNG được trả lại — nó còn giữ hạn mức
 * cho lần thử và `settle-cost` vẫn đối chiếu được chi phí của lần trước.
 * `attempts` đặt lại 0 vì đây là quyết định của người, không phải tự thử lại.
 */
export function retryDeadJob(
  db: Db,
  jobId: number,
  by: string,
  now: Date,
  cfg: WorkerConfig,
): RetryJobResult {
  const actor = assertHumanActor(by, cfg.humans);
  const job = db
    .prepare('SELECT id, source_id, status, last_error FROM job WHERE id = ?')
    .get(jobId) as
    | { id: number; source_id: string | null; status: string; last_error: string | null }
    | undefined;
  if (!job) throw new Error(`Không có việc ${jobId}`);
  if (job.status !== 'dead') {
    throw new Error(`Việc ${jobId} đang "${job.status}", chỉ thử lại việc đã chết`);
  }

  const at = now.toISOString();
  db.transaction(() => {
    db.prepare(
      `UPDATE job
          SET status = 'queued', attempts = 0, run_after = ?, last_error = NULL,
              finished_at = NULL, lease_token = NULL, locked_until = NULL,
              locked_by = NULL, updated_at = ?
        WHERE id = ? AND status = 'dead'`,
    ).run(at, at, jobId);
    insertAudit(db, {
      ts: at,
      actor,
      action: 'job_retry',
      objectType: 'job',
      objectId: String(jobId),
      detail: { sourceId: job.source_id, previousReason: job.last_error },
    });
  }).immediate();

  return { jobId, sourceId: job.source_id, previousReason: job.last_error };
}

export interface ApprovalInput {
  by: string;
  approver: string;
  approvedAt: string;
  reader: string;
  readAt: string;
  cadence: string;
}

interface ApprovalRow {
  id: number;
  approver: string | null;
  approved_at: string | null;
  reader: string | null;
  read_at: string | null;
  cadence: string | null;
  legal_hash: string;
  created_at: string;
}

/**
 * Ghi duyệt pháp lý với `legal_hash` HIỆN TẠI của nguồn. Config đổi khối legal
 * → hash đổi → duyệt cũ không còn khớp, phải duyệt lại.
 */
export function recordApproval(
  db: Db,
  sourceId: string,
  input: ApprovalInput,
  now: Date,
  cfg: WorkerConfig,
): ApprovalRow {
  const by = assertHumanActor(input.by, cfg.humans);
  const source = getSourceRow(db, sourceId);
  if (!source) throw new Error(`Không có nguồn ${sourceId}; chạy sync trước`);
  if (nonEmptyString(source.legal_hash) === null) {
    throw new Error(`Nguồn ${sourceId} chưa có legal_hash; chạy sync trước`);
  }

  const approver = nonEmptyString(input.approver);
  const approvedAt = nonEmptyString(input.approvedAt);
  const reader = nonEmptyString(input.reader);
  const readAt = nonEmptyString(input.readAt);
  const cadence = nonEmptyString(input.cadence);
  if (!approver || !approvedAt || !reader || !readAt || !cadence) {
    throw new Error(
      `Duyệt ${sourceId} thiếu approver/approvedAt/reader/readAt/cadence; agent không được tự điền (điều #8)`,
    );
  }
  if (!isHumanName(approver, cfg.humans)) {
    throw new Error(
      `Duyệt ${sourceId}: approver "${approver}" không phải người thật trong danh sách duyệt (điều #8)`,
    );
  }
  if (!isHumanName(reader, cfg.humans)) {
    throw new Error(
      `Duyệt ${sourceId}: reader "${reader}" không phải người thật trong danh sách duyệt (điều #8)`,
    );
  }

  const at = now.toISOString();
  const legalHash = source.legal_hash as string;

  const transaction = db.transaction((): ApprovalRow => {
    const before = db
      .prepare(
        `SELECT id, approver, approved_at, reader, read_at, cadence, legal_hash, created_at
           FROM source_approval
          WHERE source_id = ? AND legal_hash = ? AND owner_key = ''
          LIMIT 1`,
      )
      .get(sourceId, legalHash) as ApprovalRow | undefined;

    db.prepare(
      `INSERT INTO source_approval
         (source_id, owner_tenant_id, approver, approved_at, reader, read_at, cadence, legal_hash, created_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (source_id, legal_hash, owner_key) DO UPDATE SET
         approver = excluded.approver,
         approved_at = excluded.approved_at,
         reader = excluded.reader,
         read_at = excluded.read_at,
         cadence = excluded.cadence,
         created_at = excluded.created_at`,
    ).run(sourceId, approver, approvedAt, reader, readAt, cadence, legalHash, at);

    const after = db
      .prepare(
        `SELECT id, approver, approved_at, reader, read_at, cadence, legal_hash, created_at
           FROM source_approval
          WHERE source_id = ? AND legal_hash = ? AND owner_key = ''
          LIMIT 1`,
      )
      .get(sourceId, legalHash) as ApprovalRow;

    insertAudit(db, {
      ts: at,
      actor: by,
      action: 'source_approval',
      objectType: 'source',
      objectId: sourceId,
      detail: {
        before: before ?? null,
        after,
      },
    });

    return after;
  });

  return transaction.immediate();
}

export interface GroupApprovalResult {
  group: string;
  cadence: string;
  /** Các nguồn đã ghi duyệt, theo thứ tự id, kèm legal_hash đã duyệt. */
  approved: { sourceId: string; legalHash: string }[];
}

/**
 * Duyệt CẢ NHÓM nguồn (`worker approve --group <nhóm>`). Mỗi nguồn vẫn ghi một
 * dòng `source_approval` + `audit_log` theo `legal_hash` hiện tại; người duyệt và
 * người đọc là `--by`, thời điểm là lúc chạy, nhịp lấy từ `--cadence`. Đi qua
 * `assertHumanActor` nên agent/system bị từ chối (điều #8). Nguồn ngoài nhóm
 * không bị đụng vì caller chỉ truyền id của nhóm.
 */
export function recordGroupApproval(
  db: Db,
  group: string,
  sourceIds: readonly string[],
  input: { by: string; cadence: string },
  now: Date,
  cfg: WorkerConfig,
): GroupApprovalResult {
  const by = assertHumanActor(input.by, cfg.humans);
  const cadence = nonEmptyString(input.cadence);
  if (!cadence) {
    throw new Error(`Duyệt nhóm "${group}" cần --cadence (ví dụ daily)`);
  }
  const atIso = now.toISOString();
  const approved: { sourceId: string; legalHash: string }[] = [];
  for (const sourceId of [...sourceIds].sort((a, b) => a.localeCompare(b))) {
    const row = recordApproval(
      db,
      sourceId,
      { by, approver: by, approvedAt: atIso, reader: by, readAt: atIso, cadence },
      now,
      cfg,
    );
    approved.push({ sourceId, legalHash: row.legal_hash });
  }
  return { group, cadence, approved };
}

export type SwitchField = 'collect' | 'visible' | 'auto_publish';

const SWITCH_FIELDS: readonly SwitchField[] = ['collect', 'visible', 'auto_publish'];

export interface SwitchRow {
  source_id: string;
  collect: number;
  visible: number;
  auto_publish: number;
  updated_at: string;
}

function toSwitchValue(value: boolean | number): 0 | 1 {
  if (value === true || value === 1) return 1;
  if (value === false || value === 0) return 0;
  throw new Error(`Giá trị công tắc phải là bật/tắt (1/0), nhận ${String(value)}`);
}

/** Đổi một trong ba công tắc; chỉ admin gọi, luôn có audit kèm diff. */
export function setSwitch(
  db: Db,
  sourceId: string,
  field: SwitchField,
  value: boolean | number,
  by: string,
  now: Date,
  cfg: WorkerConfig,
): SwitchRow {
  const actor = assertHumanActor(by, cfg.humans);
  if (!SWITCH_FIELDS.includes(field)) throw new Error(`Công tắc không hợp lệ: ${String(field)}`);
  const source = getSourceRow(db, sourceId);
  if (!source) throw new Error(`Không có nguồn ${sourceId}`);

  const at = now.toISOString();
  const next = toSwitchValue(value);

  const transaction = db.transaction((): SwitchRow => {
    db.prepare(
      `INSERT INTO source_switch (source_id, collect, visible, auto_publish, updated_at)
       VALUES (?, 0, 1, 0, ?)
       ON CONFLICT (source_id) DO NOTHING`,
    ).run(sourceId, at);

    const before = db
      .prepare('SELECT * FROM source_switch WHERE source_id = ?')
      .get(sourceId) as SwitchRow;

    db.prepare(`UPDATE source_switch SET ${field} = ?, updated_at = ? WHERE source_id = ?`).run(
      next,
      at,
      sourceId,
    );

    const after = db
      .prepare('SELECT * FROM source_switch WHERE source_id = ?')
      .get(sourceId) as SwitchRow;

    insertAudit(db, {
      ts: at,
      actor,
      action: 'source_switch',
      objectType: 'source',
      objectId: sourceId,
      detail: { field, from: before[field], to: after[field] },
    });

    return after;
  });

  return transaction.immediate();
}

export type SourceCadence = 'daily' | 'weekly' | 'off';

export const SOURCE_CADENCES: readonly SourceCadence[] = ['daily', 'weekly', 'off'];

export interface SourceCadenceRow {
  source_id: string;
  cadence: SourceCadence;
  month_cap_usd: number | null;
  updated_by: string;
  updated_at: string;
}

/** Dòng tần suất của nguồn, hoặc null khi chưa đặt (scheduler giữ hành vi cũ). */
export function sourceCadenceOf(db: Db, sourceId: string): SourceCadenceRow | null {
  const row = db
    .prepare(
      `SELECT source_id, cadence, month_cap_usd, updated_by, updated_at
         FROM source_cadence WHERE source_id = ?`,
    )
    .get(sourceId) as SourceCadenceRow | undefined;
  return row ?? null;
}

export interface SourceCadenceInput {
  /** Tên người thao tác (điều #8); trang /admin dùng `CPO_ACTOR`. */
  by: string;
  cadence: string;
  /** Trần tháng USD; null = dùng `spec.capMonth` của bản khai. */
  monthCapUsd: number | null;
}

function assertCadence(value: string): SourceCadence {
  if (!(SOURCE_CADENCES as readonly string[]).includes(value)) {
    throw new Error(`Tần suất phải là daily, weekly hoặc off, nhận ${JSON.stringify(value)}`);
  }
  return value as SourceCadence;
}

function assertMonthCap(value: number | null): number | null {
  if (value === null) return null;
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`Trần tháng phải là số USD >= 0 hoặc để trống, nhận ${String(value)}`);
  }
  return value;
}

/**
 * Đặt tần suất + trần tháng cho một nguồn (trang /admin). Chỉ người thật gọi
 * được; mọi lần đổi ghi `audit_log` với actor + from/to. KHÔNG đụng duyệt pháp
 * lý: nguồn chưa duyệt vẫn bị `checkGates` chặn.
 */
export function setSourceCadence(
  db: Db,
  sourceId: string,
  input: SourceCadenceInput,
  now: Date,
  cfg: WorkerConfig,
): SourceCadenceRow {
  const actor = assertHumanActor(input.by, cfg.humans);
  const source = getSourceRow(db, sourceId);
  if (!source) throw new Error(`Không có nguồn ${sourceId}; chạy sync trước`);
  const cadence = assertCadence(input.cadence);
  const monthCapUsd = assertMonthCap(input.monthCapUsd);
  const at = now.toISOString();

  return db.transaction((): SourceCadenceRow => {
    const before = sourceCadenceOf(db, sourceId);
    db.prepare(
      `INSERT INTO source_cadence (source_id, cadence, month_cap_usd, updated_by, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (source_id) DO UPDATE SET
         cadence = excluded.cadence,
         month_cap_usd = excluded.month_cap_usd,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`,
    ).run(sourceId, cadence, monthCapUsd, actor, at);
    const after = sourceCadenceOf(db, sourceId) as SourceCadenceRow;
    insertAudit(db, {
      ts: at,
      actor,
      action: 'source_cadence',
      objectType: 'source',
      objectId: sourceId,
      detail: {
        from: before?.cadence ?? null,
        to: after.cadence,
        monthCapFrom: before?.month_cap_usd ?? null,
        monthCapTo: after.month_cap_usd,
      },
    });
    return after;
  }).immediate();
}

export interface HealthRow {
  source_id: string;
  paused: number;
  paused_at: string | null;
  pause_reason: string | null;
  consecutive_errors: number;
  consecutive_zero: number;
  updated_at: string;
}

/** Người bỏ tạm dừng: xoá cờ và hai bộ đếm, ghi audit. */
export function unpause(
  db: Db,
  sourceId: string,
  by: string,
  now: Date,
  cfg: WorkerConfig,
): HealthRow {
  const actor = assertHumanActor(by, cfg.humans);
  const source = getSourceRow(db, sourceId);
  if (!source) throw new Error(`Không có nguồn ${sourceId}`);

  const at = now.toISOString();
  const transaction = db.transaction((): HealthRow => {
    const before = db
      .prepare('SELECT * FROM source_health WHERE source_id = ?')
      .get(sourceId) as HealthRow | undefined;

    db.prepare(
      `INSERT INTO source_health
         (source_id, paused, paused_at, pause_reason, consecutive_errors, consecutive_zero, updated_at)
       VALUES (?, 0, NULL, NULL, 0, 0, ?)
       ON CONFLICT (source_id) DO UPDATE SET
         paused = 0,
         paused_at = NULL,
         pause_reason = NULL,
         consecutive_errors = 0,
         consecutive_zero = 0,
         updated_at = excluded.updated_at`,
    ).run(sourceId, at);

    const after = db
      .prepare('SELECT * FROM source_health WHERE source_id = ?')
      .get(sourceId) as HealthRow;

    insertAudit(db, {
      ts: at,
      actor,
      action: 'source_unpause',
      objectType: 'source',
      objectId: sourceId,
      detail: { before: before ?? null, after },
    });

    return after;
  });

  return transaction.immediate();
}
