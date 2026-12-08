import type { Db } from '../db/connect.ts';
import { computeGate } from '../metrics/gate.ts';
import type { GateDay, GateResult, GateVerdict } from '../metrics/gate.ts';
import { estimateMicroUsd, lastSettledRunCostMicro, monthCapOf, spendTotal, spent } from '../worker/budget.ts';
import type { SourceCadence } from '../worker/admin.ts';
import { sourceCadenceOf } from '../worker/admin.ts';
import type { WorkerConfig } from '../worker/config.ts';
import { legalBlockOf, nonEmptyString, parseSourceConfig } from '../worker/common.ts';
import { legalApproved } from '../worker/gates.ts';
import { vnDay } from '../worker/time.ts';

/**
 * Dữ liệu trang /admin (việc 5–7). Chỉ đọc DB + env; không ghi gì. Phần quyết
 * định (Gỡ, đổi tần suất) nằm ở `src/admin/http.ts`, gọi các hàm worker có audit.
 */

export interface AdminGateDay extends GateDay {}

export interface AdminGate {
  start: string;
  /** true = ngày bắt đầu lấy từ RIGHTLY_GATE_START. */
  startFromEnv: boolean;
  /** false = chưa có dữ liệu nào trong visit_day / visit_count_day. */
  hasData: boolean;
  end: string;
  today: string;
  viewers: number;
  returners: number;
  returnRate: number;
  signups: number;
  pending: number;
  verdict: GateVerdict;
  thresholds: GateResult['thresholds'];
  /** Mới trước. */
  daily: AdminGateDay[];
  byRef: Array<{ code: string; viewers: number }>;
}

export interface AdminCardRow {
  id: number;
  title: string;
  entity: string;
  at: string | null;
}

export interface AdminLogRow {
  key: string;
  at: string;
  /** Người (audit) hoặc vai (agent). */
  actor: string;
  action: string;
  object: string;
  kind: 'audit' | 'agent';
}

export interface AdminSourceRow {
  id: string;
  name: string;
  tier: string;
  legalApproved: boolean;
  collect: boolean;
  cadence: SourceCadence;
  /** `cadence` = dòng trong source_cadence; `declared` = nhịp trong bản khai. */
  cadenceSource: 'cadence' | 'declared';
  monthSpentMicro: number;
  estimateMonthMicro: number;
  monthCapMicro: number;
  capExplicit: boolean;
  /** Đã chạm trần tháng (đã chốt + đang giữ chỗ). */
  reachedCap: boolean;
}

export interface AdminShareRow {
  code: string;
  viewers: number;
}

export interface AdminParentRow {
  id: string;
  name: string;
  parentId: string;
  parentName: string;
  rule: string | null;
  evidence: string | null;
  decidedAt: string | null;
}

export interface AdminFlash {
  kind: 'ok' | 'error';
  message: string;
}

export interface AdminData {
  gate: AdminGate;
  published: AdminCardRow[];
  removed: AdminCardRow[];
  logs: AdminLogRow[];
  sources: AdminSourceRow[];
  parents: AdminParentRow[];
  estimateTotalMicro: number;
  share: AdminShareRow[];
  flash: AdminFlash | null;
}

export type AdminSearchParams = Record<string, string | string[] | undefined>;

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function validDay(value: string | null | undefined): string | null {
  if (typeof value !== 'string' || !DAY_PATTERN.test(value)) return null;
  return Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? null : value;
}

function firstParam(params: AdminSearchParams, key: string): string | null {
  const value = params[key];
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : null;
  return typeof value === 'string' ? value : null;
}

function flashFrom(params: AdminSearchParams): AdminFlash | null {
  const go = firstParam(params, 'go');
  if (go === null) return null;
  if (go === 'removed') return { kind: 'ok', message: 'Đã gỡ tin khỏi Radar.' };
  if (go === 'restored') return { kind: 'ok', message: 'Đã khôi phục tin.' };
  if (go === 'cadence') return { kind: 'ok', message: 'Đã lưu tần suất và trần tháng.' };
  if (go === 'split') return { kind: 'ok', message: 'Đã tách sản phẩm; tin quay về sản phẩm.' };
  if (go === 'error') {
    return {
      kind: 'error',
      message: firstParam(params, 'msg') ?? 'Không thực hiện được, thử lại.',
    };
  }
  return null;
}

function loadGate(db: Db, cfg: WorkerConfig, now: Date): AdminGate {
  const today = vnDay(now, cfg.timezone);
  const envStart = validDay((process.env.RIGHTLY_GATE_START ?? '').trim());
  const minRow = db
    .prepare(
      `SELECT MIN(day) AS day FROM (
         SELECT day FROM visit_day UNION ALL SELECT day FROM visit_count_day
       )`,
    )
    .get() as { day: string | null };
  const start = envStart ?? minRow.day ?? today;
  const result = computeGate(db, { start, end: today, today });

  return {
    start,
    startFromEnv: envStart !== null,
    hasData: minRow.day !== null,
    end: result.end,
    today: result.today,
    viewers: result.viewers,
    returners: result.returners,
    returnRate: result.returnRate,
    signups: result.signups,
    pending: result.pending,
    verdict: result.verdict,
    thresholds: result.thresholds,
    daily: [...result.daily].reverse(),
    byRef: Object.entries(result.byRef)
      .filter(([, viewers]) => viewers > 0)
      .map(([code, viewers]) => ({ code, viewers }))
      .sort((a, b) => b.viewers - a.viewers || a.code.localeCompare(b.code)),
  };
}

function loadParents(db: Db): AdminParentRow[] {
  return db
    .prepare(
      `SELECT p.id, p.name, p.parent_id AS parentId, e.name AS parentName,
              p.parent_rule AS rule, p.parent_evidence AS evidence,
              p.parent_decided_at AS decidedAt
         FROM entity p JOIN entity e ON e.id = p.parent_id
        WHERE p.parent_id IS NOT NULL AND p.merged_into IS NULL
        ORDER BY e.name COLLATE NOCASE, p.name COLLATE NOCASE`,
    )
    .all() as AdminParentRow[];
}

function loadCards(db: Db, status: 'published' | 'removed'): AdminCardRow[] {
  const order = status === 'published' ? 'c.published_at' : 'c.removed_at';
  return db
    .prepare(
      `SELECT c.id, c.headline_vi AS title, e.name AS entity, ${order} AS at
         FROM card c JOIN entity e ON e.id = c.entity_id
        WHERE c.status = ? AND c.owner_key = ''
        ORDER BY ${order} DESC, c.id DESC
        LIMIT 20`,
    )
    .all(status) as AdminCardRow[];
}

interface AuditSqlRow {
  id: number;
  ts: string;
  actor: string | null;
  action: string;
  object_type: string | null;
  object_id: string | null;
}

interface AgentSqlRow {
  id: number;
  created_at: string;
  role: string;
  action: string;
  object_type: string | null;
  object_id: string | null;
  card_id: number | null;
}

/** 50 dòng mới nhất gộp audit_log (người) và agent_action (vai); KHÔNG đọc raw_output_text. */
function loadLogs(db: Db): AdminLogRow[] {
  const audit = db
    .prepare(
      `SELECT id, ts, actor, action, object_type, object_id
         FROM audit_log ORDER BY ts DESC, id DESC LIMIT 50`,
    )
    .all() as AuditSqlRow[];
  const agent = db
    .prepare(
      `SELECT id, created_at, role, action, object_type, object_id, card_id
         FROM agent_action ORDER BY created_at DESC, id DESC LIMIT 50`,
    )
    .all() as AgentSqlRow[];

  const rows: AdminLogRow[] = [
    ...audit.map((row) => ({
      key: `a-${row.id}`,
      at: row.ts,
      actor: row.actor ?? 'hệ thống',
      action: row.action,
      object: [row.object_type, row.object_id].filter(Boolean).join(' '),
      kind: 'audit' as const,
    })),
    ...agent.map((row) => ({
      key: `g-${row.id}`,
      at: row.created_at,
      actor: `vai ${row.role}`,
      action: row.action,
      object:
        row.card_id !== null
          ? `thẻ ${row.card_id}`
          : [row.object_type, row.object_id].filter(Boolean).join(' '),
      kind: 'agent' as const,
    })),
  ];
  rows.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.key < b.key ? 1 : -1));
  return rows.slice(0, 50);
}

function tierCode(raw: string): string {
  return raw === 'green' || raw === 'grey' || raw === 'capture' ? raw : 'grey';
}

/**
 * Ước chi một tháng = chi lần chạy đã chốt gần nhất (không có thì ước tính lần
 * chạy) × 30 (mỗi ngày) / 4,3 (mỗi tuần) / 0 (tắt).
 */
export function estimateMonthMicro(
  db: Db,
  sourceId: string,
  config: ReturnType<typeof parseSourceConfig>,
  cadence: SourceCadence,
): number {
  if (cadence === 'off') return 0;
  const perRun = lastSettledRunCostMicro(db, sourceId) ?? estimateMicroUsd(db, sourceId, config);
  const multiplier = cadence === 'daily' ? 30 : 4.3;
  return Math.round(perRun * multiplier);
}

function loadSources(db: Db, cfg: WorkerConfig, now: Date): AdminSourceRow[] {
  const sources = db
    .prepare(
      `SELECT id, name, tier, config_json FROM source
        WHERE archived_at IS NULL ORDER BY id`,
    )
    .all() as { id: string; name: string; tier: string; config_json: string }[];

  const rows: AdminSourceRow[] = [];
  for (const source of sources) {
    let config: ReturnType<typeof parseSourceConfig> | null = null;
    try {
      config = parseSourceConfig(source);
    } catch {
      config = null;
    }
    const declaredDaily =
      config !== null &&
      nonEmptyString(legalBlockOf(config)?.cadence) === 'Hằng ngày';
    const cadenceRow = sourceCadenceOf(db, source.id);
    const cadence: SourceCadence =
      cadenceRow?.cadence ?? (declaredDaily ? 'daily' : 'off');
    const spend = spent(db, { sourceId: source.id, now, timeZone: cfg.timezone });
    const monthSpentMicro = spendTotal(spend.month);
    const month = config
      ? monthCapOf(db, source.id, config)
      : { microUsd: 0, explicit: false };
    // Trần đặt tay bằng 0 nghĩa là dừng hẳn → coi như đã chạm trần.
    const reachedCap = month.explicit
      ? spendTotal(spend.month) >= month.microUsd
      : month.microUsd > 0 && spendTotal(spend.month) >= month.microUsd;

    rows.push({
      id: source.id,
      name: source.name,
      tier: tierCode(source.tier),
      legalApproved: legalApproved(db, source.id),
      collect: (
        db.prepare('SELECT collect FROM source_switch WHERE source_id = ?').get(source.id) as
          | { collect: number }
          | undefined
      )?.collect === 1,
      cadence,
      cadenceSource: cadenceRow ? 'cadence' : 'declared',
      monthSpentMicro,
      estimateMonthMicro: config ? estimateMonthMicro(db, source.id, config, cadence) : 0,
      monthCapMicro: month.microUsd,
      capExplicit: month.explicit,
      reachedCap,
    });
  }
  return rows;
}

export function loadAdminData(
  db: Db,
  cfg: WorkerConfig,
  now: Date,
  params: AdminSearchParams = {},
): AdminData {
  const gate = loadGate(db, cfg, now);
  const sources = loadSources(db, cfg, now);
  return {
    gate,
    published: loadCards(db, 'published'),
    removed: loadCards(db, 'removed'),
    logs: loadLogs(db),
    sources,
    parents: loadParents(db),
    estimateTotalMicro: sources.reduce((sum, row) => sum + row.estimateMonthMicro, 0),
    share: gate.byRef.slice(0, 20),
    flash: flashFrom(params),
  };
}

export { vnDay };
