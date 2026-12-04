import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import { getSourceRow, nonEmptyString } from './common.ts';

/** Điều #8: agent không được tự duyệt, tự bật, tự điền "đã đọc". */
const AGENT_ACTOR = /agent|claude|opencode|gpt|llm|bot|system/i;

/** Tên người thao tác: khác rỗng và không phải tên agent. */
export function assertHumanActor(by: string): string {
  const name = typeof by === 'string' ? by.trim() : '';
  if (name.length === 0) {
    throw new Error('Cần tên người thao tác (--by <tên>)');
  }
  if (AGENT_ACTOR.test(name)) {
    throw new Error(`"${name}" không phải người thật: agent/system không được tự duyệt hay bật nguồn (điều #8)`);
  }
  return name;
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
export function recordApproval(db: Db, sourceId: string, input: ApprovalInput, now: Date): ApprovalRow {
  const by = assertHumanActor(input.by);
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
): SwitchRow {
  const actor = assertHumanActor(by);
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
export function unpause(db: Db, sourceId: string, by: string, now: Date): HealthRow {
  const actor = assertHumanActor(by);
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
