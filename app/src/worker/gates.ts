import type { Db } from '../db/connect.ts';
import type { WorkerConfig } from './config.ts';
import {
  findLoginInput,
  getSourceRow,
  legalBlockOf,
  nonEmptyString,
  parseSourceConfig,
} from './common.ts';
import type { SourceConfig } from './common.ts';
import { isHumanName } from './admin.ts';
import { vnDay } from './time.ts';

export { findLoginInput, assertNoLoginInput } from './common.ts';

export type GateStage = 'schedule' | 'run';

export interface GateResult {
  allowed: boolean;
  reasons: string[];
}

export const GATE_REASONS = {
  unknownSource: 'unknown_source',
  archived: 'archived',
  configRejected: 'config_rejected',
  legalMissing: 'legal_missing',
  legalHashMismatch: 'legal_hash_mismatch',
  cadenceNotDaily: 'cadence_not_daily',
  switchOff: 'switch_off',
  autoPaused: 'auto_paused',
  loginInput: 'login_input',
  approverNotHuman: 'approver_not_human',
  budget: 'budget',
} as const;

function loginInputIn(config: SourceConfig): string | null {
  for (const candidate of [config.spec?.params, config.spec?.input, config.params, config.input]) {
    const found = findLoginInput(candidate);
    if (found) return found;
  }
  return null;
}

interface ApprovalCheckRow {
  approver: string | null;
  reader: string | null;
  cadence: string | null;
}

function approvalMatches(db: Db, sourceId: string, legalHash: string, legal: Record<string, unknown>): boolean {
  const row = db
    .prepare(
      `SELECT approver, reader, cadence
         FROM source_approval
        WHERE source_id = ? AND legal_hash = ? AND owner_key = ''
        ORDER BY id DESC
        LIMIT 1`,
    )
    .get(sourceId, legalHash) as ApprovalCheckRow | undefined;
  if (!row) return false;

  const approver = nonEmptyString(legal.approver);
  const reader = nonEmptyString(legal.reader);
  const cadence = nonEmptyString(legal.cadence);
  return (
    approver !== null &&
    reader !== null &&
    cadence !== null &&
    row.approver === approver &&
    row.reader === reader &&
    row.cadence === cadence
  );
}

/**
 * Nguồn đã duyệt pháp lý cho ĐÚNG `legal_hash` hiện tại hay chưa. Dùng cho
 * trang /admin để hiện trạng thái; KHÔNG thay `checkGates` (đổi tần suất trên
 * web không được coi là duyệt lại).
 */
export function legalApproved(db: Db, sourceId: string): boolean {
  const source = getSourceRow(db, sourceId);
  if (!source || source.archived_at !== null || source.config_rejected_at !== null) return false;
  let config: SourceConfig;
  try {
    config = parseSourceConfig(source);
  } catch {
    return false;
  }
  const legal = legalBlockOf(config);
  if (!legal) return false;
  const complete =
    nonEmptyString(legal.approver) !== null &&
    nonEmptyString(legal.approvedAt) !== null &&
    nonEmptyString(legal.reader) !== null &&
    nonEmptyString(legal.readAt) !== null &&
    nonEmptyString(legal.cadence) !== null;
  if (!complete) return false;
  return approvalMatches(db, sourceId, source.legal_hash ?? '', legal);
}

/**
 * Cổng §4.4: pháp lý + hash duyệt, nhịp hằng ngày, kill switch, tự tạm dừng,
 * và điều #1 (không input đăng nhập). Luôn ghi `gate_decision`.
 */
export interface GateOptions {
  /**
   * `always`: ghi mỗi lần kiểm (bước chạy, --dry). `if-changed`: chỉ ghi khi
   * kết quả khác lần gần nhất cùng nguồn + ngày + bước (bước đặt lịch).
   */
  record?: 'always' | 'if-changed';
}

export function checkGates(
  db: Db,
  sourceId: string,
  cfg: WorkerConfig,
  now: Date,
  stage: GateStage,
  options: GateOptions = {},
): GateResult {
  if (stage !== 'schedule' && stage !== 'run') {
    throw new Error(`stage không hợp lệ: ${String(stage)}`);
  }

  const reasons: string[] = [];
  const source = getSourceRow(db, sourceId);
  if (!source) {
    // gate_decision.source_id có khoá ngoại tới source: nguồn lạ không được ghi.
    return { allowed: false, reasons: [GATE_REASONS.unknownSource] };
  }
  if (source.archived_at !== null) {
    reasons.push(GATE_REASONS.archived);
  }
  // Bản khai mới bị từ chối vì khoá đăng nhập: giữ dòng cũ nhưng chặn chạy.
  if (source.config_rejected_at !== null) {
    reasons.push(GATE_REASONS.configRejected);
  }

  let config: SourceConfig | null = null;
  if (source) {
    try {
      config = parseSourceConfig(source);
    } catch {
      config = null;
    }
  }

  const legal = config ? legalBlockOf(config) : null;
  const completeLegal =
    legal !== null &&
    nonEmptyString(legal.approver) !== null &&
    nonEmptyString(legal.approvedAt) !== null &&
    nonEmptyString(legal.reader) !== null &&
    nonEmptyString(legal.readAt) !== null &&
    nonEmptyString(legal.cadence) !== null;

  if (!completeLegal) {
    reasons.push(GATE_REASONS.legalMissing);
  } else if (!approvalMatches(db, sourceId, source.legal_hash ?? '', legal)) {
    reasons.push(GATE_REASONS.legalHashMismatch);
  }

  const approverName = nonEmptyString(legal?.approver);
  const readerName = nonEmptyString(legal?.reader);
  if (
    (approverName !== null && !isHumanName(approverName, cfg.humans)) ||
    (readerName !== null && !isHumanName(readerName, cfg.humans))
  ) {
    reasons.push(GATE_REASONS.approverNotHuman);
  }

  if (nonEmptyString(legal?.cadence) !== 'Hằng ngày') {
    reasons.push(GATE_REASONS.cadenceNotDaily);
  }

  const switchRow = db
    .prepare('SELECT collect FROM source_switch WHERE source_id = ?')
    .get(sourceId) as { collect: number } | undefined;
  if (!switchRow || switchRow.collect !== 1) {
    reasons.push(GATE_REASONS.switchOff);
  }

  const health = db
    .prepare('SELECT paused FROM source_health WHERE source_id = ?')
    .get(sourceId) as { paused: number } | undefined;
  if (health && health.paused === 1) {
    reasons.push(GATE_REASONS.autoPaused);
  }

  if (config && loginInputIn(config) !== null) {
    reasons.push(GATE_REASONS.loginInput);
  }

  const allowed = reasons.length === 0;
  const day = vnDay(now, cfg.timezone);
  const reasonsJson = JSON.stringify(reasons);
  const record = options.record ?? 'always';

  let shouldRecord = true;
  if (record === 'if-changed') {
    const last = db
      .prepare(
        `SELECT allowed, reasons_json
           FROM gate_decision
          WHERE source_id = ? AND day_vn = ? AND stage = ?
          ORDER BY id DESC
          LIMIT 1`,
      )
      .get(sourceId, day, stage) as { allowed: number; reasons_json: string } | undefined;
    shouldRecord = !last || last.allowed !== (allowed ? 1 : 0) || last.reasons_json !== reasonsJson;
  }

  if (shouldRecord) {
    db.prepare(
      `INSERT INTO gate_decision (ts, day_vn, source_id, stage, allowed, reasons_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(now.toISOString(), day, sourceId, stage, allowed ? 1 : 0, reasonsJson);
  }

  return { allowed, reasons };
}
