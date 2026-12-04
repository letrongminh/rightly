import type { Db } from '../db/connect.ts';
import type { WorkerConfig } from './config.ts';
import {
  getSourceRow,
  legalBlockOf,
  nonEmptyString,
  parseSourceConfig,
} from './common.ts';
import type { SourceConfig } from './common.ts';
import { vnDay } from './time.ts';

export type GateStage = 'schedule' | 'run';

export interface GateResult {
  allowed: boolean;
  reasons: string[];
}

export const GATE_REASONS = {
  legalMissing: 'legal_missing',
  legalHashMismatch: 'legal_hash_mismatch',
  cadenceNotDaily: 'cadence_not_daily',
  switchOff: 'switch_off',
  autoPaused: 'auto_paused',
  loginInput: 'login_input',
  budget: 'budget',
} as const;

const LOGIN_KEY = /cookie|session.?token|login|password|passwd/i;

/** Đường dẫn tới khoá đầu tiên giống cookie/session/login/password (duyệt sâu). */
export function findLoginInput(value: unknown, path = '$'): string | null {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const found = findLoginInput(value[index], `${path}[${index}]`);
      if (found) return found;
    }
    return null;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (LOGIN_KEY.test(key)) return `${path}.${key}`;
      const found = findLoginInput(child, `${path}.${key}`);
      if (found) return found;
    }
  }
  return null;
}

/** Điều #1: từ chối input có cookies/sessionToken/login/password… */
export function assertNoLoginInput(value: unknown): void {
  const found = findLoginInput(value);
  if (found) {
    throw new Error(`Input có trường đăng nhập (${found}); điều #1 cấm dùng cookie/tài khoản để lấy dữ liệu`);
  }
}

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
 * Cổng §4.4: pháp lý + hash duyệt, nhịp hằng ngày, kill switch, tự tạm dừng,
 * và điều #1 (không input đăng nhập). Luôn ghi `gate_decision`.
 */
export function checkGates(
  db: Db,
  sourceId: string,
  cfg: WorkerConfig,
  now: Date,
  stage: GateStage,
): GateResult {
  if (stage !== 'schedule' && stage !== 'run') {
    throw new Error(`stage không hợp lệ: ${String(stage)}`);
  }

  const reasons: string[] = [];
  const source = getSourceRow(db, sourceId);
  if (!source) {
    reasons.push(GATE_REASONS.legalMissing);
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
  } else if (source && !approvalMatches(db, sourceId, source.legal_hash ?? '', legal)) {
    reasons.push(GATE_REASONS.legalHashMismatch);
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

  db.prepare(
    `INSERT INTO gate_decision (ts, day_vn, source_id, stage, allowed, reasons_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    now.toISOString(),
    vnDay(now, cfg.timezone),
    sourceId,
    stage,
    allowed ? 1 : 0,
    JSON.stringify(reasons),
  );

  return { allowed, reasons };
}
