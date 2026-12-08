import type { Db } from '../db/connect.ts';
import { loadSnapshot, loadSources } from '../reader/data.ts';
import { listClusters, getCluster } from './trend.ts';
import type {
  DemandClusterDetail,
  DemandClusterSummary,
  DemandTrend,
} from './trend.ts';
import { DEMAND_KINDS } from './types.ts';
import type { DemandKind } from './types.ts';

/**
 * Dữ liệu cho trang `/demand` và `/demand/<id>` (planning/nhu-cau-thi-truong.md việc 3).
 *
 * Phần tính toán tín hiệu/xu hướng nằm ở `trend.ts` (việc 2); tệp này chỉ lọc
 * theo loại/sắp xếp, đếm cụm cho tab, tìm nguồn và thẻ RIGHTLY liên quan. Tách
 * khỏi JSX để test bằng `node --test` được.
 */

export const DEMAND_KIND_LABELS: Record<DemandKind, string> = {
  ask: 'Đang hỏi',
  buy: 'Đang mua',
  hire: 'Đang tuyển',
};

export const DEMAND_KIND_ORDER: readonly DemandKind[] = DEMAND_KINDS;

export type DemandSort = 'count' | 'growth';

export const DEMAND_SORT_LABELS: Record<DemandSort, string> = {
  count: 'Nhiều tín hiệu',
  growth: 'Đang tăng',
};

export const DEMAND_TREND_LABELS: Record<DemandTrend, string> = {
  up: 'Đang tăng',
  flat: 'Đi ngang',
  down: 'Đang giảm',
  new: 'Mới',
};

/** Mặc định chỉ hiện cụm có ít nhất 2 tín hiệu (CPO, briefing việc 3). */
export const MIN_CLUSTER_SIGNALS = 2;

function rawString(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.trim().length > 0) return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string' && raw[0].trim().length > 0) return raw[0].trim();
  return null;
}

/** `kind=ask|buy|hire`; giá trị lạ thì coi như không lọc. */
export function parseDemandKind(raw: unknown): DemandKind | null {
  const value = rawString(raw);
  return value && (DEMAND_KINDS as readonly string[]).includes(value) ? (value as DemandKind) : null;
}

/** `sort=count|growth`; mặc định `count`. */
export function parseDemandSort(raw: unknown): DemandSort {
  return rawString(raw) === 'growth' ? 'growth' : 'count';
}

/** `singles=1` để hiện cả cụm mới có 1 tín hiệu. */
export function parseIncludeSingles(raw: unknown): boolean {
  return rawString(raw) === '1';
}

/** Câu giải thích ngắn dưới mũi tên xu hướng: "14 ngày gần nhất 5 so với 2". */
export function trendExplanation(cluster: Pick<DemandClusterSummary, 'recent14' | 'previous14'>): string {
  return `14 ngày gần nhất ${cluster.recent14} so với ${cluster.previous14}`;
}

export interface DemandIndexView {
  clusters: DemandClusterSummary[];
  /** Số cụm hiện được theo từng loại (đã áp ngưỡng tín hiệu, chưa áp bộ lọc loại). */
  counts: Record<DemandKind, number>;
  /** Tổng cụm hiện được khi bỏ bộ lọc loại. */
  visibleTotal: number;
  /** Tổng tín hiệu của mọi cụm còn sống (kể cả cụm đang ẩn vì 1 tín hiệu). */
  signalTotal: number;
  /** Số cụm còn sống có ít nhất 1 tín hiệu. */
  liveTotal: number;
  /** Số cụm bị ẩn vì mới có 1 tín hiệu (0 khi đã bật `singles`). */
  singlesHidden: number;
  kind: DemandKind | null;
  sort: DemandSort;
  includeSingles: boolean;
  now: Date;
}

/**
 * Danh sách cụm cho `/demand`: lọc ≥ 1 tín hiệu, mặc định ≥ `MIN_CLUSTER_SIGNALS`,
 * lọc theo loại, xếp theo số tín hiệu hoặc độ tăng, kèm số đếm cho tab.
 */
export function demandIndex(
  db: Db,
  options: {
    kind?: unknown;
    sort?: unknown;
    includeSingles?: boolean;
    now?: Date;
    quoteLimit?: number;
  } = {},
): DemandIndexView {
  const now = options.now ?? new Date();
  const kind = parseDemandKind(options.kind);
  const sort = parseDemandSort(options.sort);
  const includeSingles = options.includeSingles === true;
  const all = listClusters(db, { now, sort, quoteLimit: options.quoteLimit ?? 3 });
  const live = all.filter((cluster) => cluster.count >= 1);
  const visible = includeSingles ? live : live.filter((cluster) => cluster.count >= MIN_CLUSTER_SIGNALS);

  const counts: Record<DemandKind, number> = { ask: 0, buy: 0, hire: 0 };
  for (const cluster of visible) counts[cluster.kind] += 1;

  return {
    clusters: kind ? visible.filter((cluster) => cluster.kind === kind) : visible,
    counts,
    visibleTotal: visible.length,
    signalTotal: live.reduce((total, cluster) => total + cluster.count, 0),
    liveTotal: live.length,
    singlesHidden: includeSingles ? 0 : live.filter((cluster) => cluster.count === 1).length,
    kind,
    sort,
    includeSingles,
    now,
  };
}

/** Tên ngắn của nguồn theo `sourceId`, cùng cách hiện ở dòng meta của tin. */
export function demandSourceNames(db: Db): Map<string, string> {
  const map = new Map<string, string>();
  for (const source of loadSources(db)) map.set(source.id, source.shortName);
  return map;
}

export interface DemandCardLink {
  id: number;
  title: string;
}

function parseRecordIds(json: string): string[] {
  try {
    const value = JSON.parse(json) as unknown;
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

/**
 * Bản ghi nguồn → thẻ RIGHTLY còn công khai (D11). Một bản ghi dựng nên nhiều
 * thẻ thì lấy thẻ mới nhất; trang `/demand/<id>` chỉ link tới thẻ còn đọc được.
 */
export function demandCardLinks(
  db: Db,
  recordIds: readonly string[],
): Map<string, DemandCardLink> {
  const wanted = new Set(recordIds);
  const map = new Map<string, DemandCardLink>();
  if (wanted.size === 0) return map;
  const snapshot = loadSnapshot(db);
  for (const card of snapshot.visible) {
    for (const recordId of parseRecordIds(card.record_ids_json)) {
      if (wanted.has(recordId) && !map.has(recordId)) {
        map.set(recordId, { id: card.id, title: card.headline_vi ?? 'Không có tiêu đề' });
      }
    }
  }
  return map;
}

export type DemandDetailView =
  | { status: 'not-found' }
  | { status: 'redirect'; to: string }
  | {
      status: 'ok';
      cluster: DemandClusterDetail;
      sourceNames: Map<string, string>;
      cardLinks: Map<string, DemandCardLink>;
    };

/**
 * Cụm cho `/demand/<id>`: cụm đã gộp → trỏ sang cụm còn sống (308), mã lạ →
 * `not-found`. Kèm tên nguồn và thẻ RIGHTLY liên quan cho từng tín hiệu.
 */
export function loadDemandDetail(
  db: Db,
  id: string,
  options: { now?: Date } = {},
): DemandDetailView {
  const cluster = getCluster(db, id, { now: options.now ?? new Date() });
  if (!cluster) return { status: 'not-found' };
  if (cluster.mergedInto) {
    return { status: 'redirect', to: `/demand/${encodeURIComponent(cluster.mergedInto)}` };
  }
  return {
    status: 'ok',
    cluster,
    sourceNames: demandSourceNames(db),
    cardLinks: demandCardLinks(
      db,
      cluster.signals.map((signal) => signal.recordId),
    ),
  };
}

/** Tên nguồn của một câu trích, có nguồn lạ thì trả chính `sourceId`. */
export function sourceNameOf(names: Map<string, string>, sourceId: string): string {
  return names.get(sourceId) ?? sourceId;
}
