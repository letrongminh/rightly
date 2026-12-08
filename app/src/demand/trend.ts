import type { Db } from '../db/connect.ts';
import { DEFAULT_DEMAND_CONFIG } from '../worker/config.ts';
import type { DemandKind } from './types.ts';
import { vnDay } from '../worker/time.ts';

/**
 * Đọc cụm nhu cầu và tính xu hướng cho trang `/demand` (việc 2).
 *
 * - `weekly`: số tín hiệu theo tuần ISO, tính theo `occurred_at` đổi sang ngày
 *   Việt Nam (Asia/Ho_Chi_Minh), không theo tuần của máy chủ.
 * - `trend`: so 14 ngày gần nhất với 14 ngày trước mốc `now`. Ngưỡng lấy từ
 *   `config/worker.json` (`demand.trendMinSignals`, `demand.trendRatio`).
 */

export type DemandTrend = 'up' | 'flat' | 'down' | 'new';

export interface TrendThresholds {
  minSignals: number;
  ratio: number;
}

export interface DemandQuote {
  recordId: string;
  quote: string;
  quoteField: 'title' | 'text';
  url: string | null;
  sourceId: string;
  occurredAt: string;
}

export interface DemandWeek {
  week: string;
  count: number;
}

export interface DemandClusterSummary {
  id: string;
  kind: DemandKind;
  label: string;
  slug: string;
  count: number;
  trend: DemandTrend;
  /** Số tín hiệu trong 14 ngày gần mốc `now` / 14 ngày trước đó. */
  recent14: number;
  previous14: number;
  weekly: DemandWeek[];
  quotes: DemandQuote[];
}

export interface ReadOptions {
  kind?: DemandKind;
  sort?: 'count' | 'growth';
  now?: Date;
  /** Số tuần gần nhất trả về trong `weekly`; mặc định 8. */
  weeks?: number;
  /** Số câu trích mới nhất mỗi cụm; mặc định 3. */
  quoteLimit?: number;
  thresholds?: Partial<TrendThresholds>;
}

const DAY_MS = 86_400_000;

function thresholdsOf(partial: Partial<TrendThresholds> | undefined): TrendThresholds {
  return {
    minSignals: partial?.minSignals ?? DEFAULT_DEMAND_CONFIG.trendMinSignals,
    ratio: partial?.ratio ?? DEFAULT_DEMAND_CONFIG.trendRatio,
  };
}

/**
 * `up`: 14 ngày gần có ít nhất `minSignals` tín hiệu và nhiều gấp `ratio` lần 14
 * ngày trước. `down`: ngược lại (và đủ tín hiệu ở kỳ trước). `new`: kỳ trước
 * không có tín hiệu nào, kỳ này có. Còn lại `flat`.
 */
export function computeTrend(recent: number, previous: number, thresholds: TrendThresholds): DemandTrend {
  if (previous === 0) return recent > 0 ? 'new' : 'flat';
  const ratio = recent / previous;
  if (recent >= thresholds.minSignals && ratio >= thresholds.ratio) return 'up';
  if (previous >= thresholds.minSignals && ratio <= 1 / thresholds.ratio) return 'down';
  if (recent === 0) return 'down';
  return 'flat';
}

/** Tuần ISO (`YYYY-Www`) của một ngày `YYYY-MM-DD` (ngày Việt Nam). */
export function isoWeekOfDay(day: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) throw new Error(`Ngày không hợp lệ: ${day}`);
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  // Thứ Năm của tuần quyết định năm/tuần ISO.
  const dayNumber = (date.getUTCDay() + 6) % 7; // Thứ Hai = 0
  date.setUTCDate(date.getUTCDate() - dayNumber + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const firstNumber = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstNumber + 3);
  const week = 1 + Math.round((date.getTime() - firstThursday.getTime()) / (7 * DAY_MS));
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Các khoá tuần ISO của `count` tuần kết thúc ở tuần của `now` (giờ VN). */
export function weekKeysEndingAt(now: Date, count: number): string[] {
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(now.getTime() - offset * 7 * DAY_MS);
    const key = isoWeekOfDay(vnDay(day));
    if (!keys.includes(key)) keys.push(key);
  }
  return keys;
}

interface SignalReadRow {
  record_id: string;
  cluster_id: string;
  quote: string;
  quote_field: 'title' | 'text';
  occurred_at: string;
  source_id: string;
  url: string | null;
}

interface ClusterReadRow {
  id: string;
  kind: DemandKind;
  label: string;
  slug: string;
  merged_into: string | null;
}

function readSignals(db: Db, clusterIds: readonly string[] | null): SignalReadRow[] {
  if (clusterIds !== null && clusterIds.length === 0) return [];
  const base = `SELECT ds.record_id, ds.cluster_id, ds.quote, ds.quote_field, ds.occurred_at,
                       ds.source_id, sr.url
                  FROM demand_signal ds
                  LEFT JOIN source_record sr ON sr.record_id = ds.record_id`;
  if (clusterIds === null) {
    return db.prepare(`${base} ORDER BY ds.occurred_at DESC`).all() as SignalReadRow[];
  }
  const placeholders = clusterIds.map(() => '?').join(', ');
  return db
    .prepare(`${base} WHERE ds.cluster_id IN (${placeholders}) ORDER BY ds.occurred_at DESC`)
    .all(...clusterIds) as SignalReadRow[];
}

interface SignalStats {
  count: number;
  recent14: number;
  previous14: number;
  weekly: DemandWeek[];
  quotes: DemandQuote[];
}

function statsOf(
  signals: readonly SignalReadRow[],
  options: { now: Date; weekKeys: readonly string[]; quoteLimit: number },
): SignalStats {
  const recentStart = options.now.getTime() - 14 * DAY_MS;
  const previousStart = options.now.getTime() - 28 * DAY_MS;
  const nowMs = options.now.getTime();
  const weekly = new Map(options.weekKeys.map((week) => [week, 0]));
  let recent14 = 0;
  let previous14 = 0;
  const quotes: DemandQuote[] = [];
  const sorted = [...signals].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));

  for (const signal of sorted) {
    const at = Date.parse(signal.occurred_at);
    if (!Number.isNaN(at)) {
      if (at > recentStart && at <= nowMs) recent14 += 1;
      else if (at > previousStart && at <= recentStart) previous14 += 1;
      const week = isoWeekOfDay(vnDay(new Date(at)));
      if (weekly.has(week)) weekly.set(week, (weekly.get(week) ?? 0) + 1);
    }
    if (quotes.length < options.quoteLimit) {
      quotes.push({
        recordId: signal.record_id,
        quote: signal.quote,
        quoteField: signal.quote_field,
        url: signal.url,
        sourceId: signal.source_id,
        occurredAt: signal.occurred_at,
      });
    }
  }

  return {
    count: signals.length,
    recent14,
    previous14,
    weekly: options.weekKeys.map((week) => ({ week, count: weekly.get(week) ?? 0 })),
    quotes,
  };
}

function resolveRead(options: ReadOptions | undefined): {
  now: Date;
  weekKeys: string[];
  quoteLimit: number;
  thresholds: TrendThresholds;
} {
  const now = options?.now ?? new Date();
  if (Number.isNaN(now.getTime())) throw new Error('listClusters: mốc now không hợp lệ');
  return {
    now,
    weekKeys: weekKeysEndingAt(now, options?.weeks ?? 8),
    quoteLimit: options?.quoteLimit ?? 3,
    thresholds: thresholdsOf(options?.thresholds),
  };
}

function summaryOf(row: ClusterReadRow, signals: readonly SignalReadRow[], view: ReturnType<typeof resolveRead>): DemandClusterSummary {
  const stats = statsOf(signals, { now: view.now, weekKeys: view.weekKeys, quoteLimit: view.quoteLimit });
  return {
    id: row.id,
    kind: row.kind,
    label: row.label,
    slug: row.slug,
    count: stats.count,
    trend: computeTrend(stats.recent14, stats.previous14, view.thresholds),
    recent14: stats.recent14,
    previous14: stats.previous14,
    weekly: stats.weekly,
    quotes: stats.quotes,
  };
}

/**
 * Danh sách cụm còn sống cho trang `/demand`: nhãn, loại, số tín hiệu, xu hướng,
 * số theo tuần và tối đa `quoteLimit` câu trích mới nhất (kèm link nguồn).
 * `sort: 'growth'` xếp theo chênh lệch 14 ngày gần so với 14 ngày trước.
 */
export function listClusters(db: Db, options: ReadOptions = {}): DemandClusterSummary[] {
  const view = resolveRead(options);
  const rows = (
    options.kind
      ? db
          .prepare(
            `SELECT id, kind, label, slug, merged_into FROM demand_cluster
              WHERE merged_into IS NULL AND kind = ?`,
          )
          .all(options.kind)
      : db
          .prepare(
            `SELECT id, kind, label, slug, merged_into FROM demand_cluster
              WHERE merged_into IS NULL`,
          )
          .all()
  ) as ClusterReadRow[];
  if (rows.length === 0) return [];

  const byCluster = new Map<string, SignalReadRow[]>();
  for (const signal of readSignals(db, rows.map((row) => row.id))) {
    const list = byCluster.get(signal.cluster_id);
    if (list) list.push(signal);
    else byCluster.set(signal.cluster_id, [signal]);
  }

  const summaries = rows.map((row) => summaryOf(row, byCluster.get(row.id) ?? [], view));
  const sort = options.sort ?? 'count';
  summaries.sort((a, b) => {
    if (sort === 'growth') {
      const delta = b.recent14 - b.previous14 - (a.recent14 - a.previous14);
      if (delta !== 0) return delta;
    }
    if (b.count !== a.count) return b.count - a.count;
    return a.label.localeCompare(b.label, 'vi');
  });
  return summaries;
}

export interface DemandClusterDetail extends DemandClusterSummary {
  created_at: string;
  updated_at: string;
  /** Cụm đã bị gộp thì trỏ sang cụm còn sống; trang cụm nên chuyển hướng. */
  mergedInto: string | null;
  /** Toàn bộ tín hiệu, mới nhất trước. */
  signals: DemandQuote[];
}

/** Một cụm kèm MỌI tín hiệu cho trang `/demand/<id>`. */
export function getCluster(db: Db, id: string, options: ReadOptions = {}): DemandClusterDetail | null {
  const row = db
    .prepare(
      `SELECT id, kind, label, slug, merged_into, created_at, updated_at
         FROM demand_cluster WHERE id = ?`,
    )
    .get(id) as (ClusterReadRow & { created_at: string; updated_at: string }) | undefined;
  if (!row) return null;
  const view = resolveRead(options);
  const signals = readSignals(db, [id]);
  const summary = summaryOf(row, signals, view);
  return {
    ...summary,
    quotes: summary.quotes,
    created_at: row.created_at,
    updated_at: row.updated_at,
    mergedInto: row.merged_into,
    signals: signals.map((signal) => ({
      recordId: signal.record_id,
      quote: signal.quote,
      quoteField: signal.quote_field,
      url: signal.url,
      sourceId: signal.source_id,
      occurredAt: signal.occurred_at,
    })),
  };
}
