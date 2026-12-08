import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { DemandCard } from '../components/Demand.tsx';
import {
  DEMAND_KIND_LABELS,
  DEMAND_KIND_ORDER,
  DEMAND_SORT_LABELS,
  MIN_CLUSTER_SIGNALS,
  demandIndex,
  demandSourceNames,
  parseDemandKind,
  parseDemandSort,
  parseIncludeSingles,
} from '../../demand/page-data.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Nhu cầu' };

interface SearchParams {
  kind?: string | string[];
  sort?: string | string[];
  singles?: string | string[];
}

function first(value: string | string[] | undefined): string | null {
  return typeof value === 'string' ? value : Array.isArray(value) ? (value[0] ?? null) : null;
}

/** Đường dẫn `/demand` giữ tham số đang chọn, đổi một vài tham số. */
function demandHref(
  current: { kind: string | null; sort: string | null; singles: boolean },
  change: { kind?: string | null; sort?: string | null; singles?: boolean },
): string {
  const merged = { ...current, ...change };
  const params = new URLSearchParams();
  if (merged.kind) params.set('kind', merged.kind);
  if (merged.sort && merged.sort !== 'count') params.set('sort', merged.sort);
  if (merged.singles) params.set('singles', '1');
  const query = params.toString();
  return query ? `/demand?${query}` : '/demand';
}

/**
 * `/demand` (planning/nhu-cau-thi-truong.md việc 3): thị trường đang hỏi, mua,
 * tuyển gì. Mỗi cụm một thẻ có nhãn, loại, số tín hiệu, xu hướng, sparkline
 * theo tuần và 2–3 câu trích mới nhất kèm nguồn. Chỉ đọc bảng `demand_*`.
 */
export default async function DemandPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const kindParam = first(query.kind);
  const sortParam = first(query.sort);
  const singlesParam = first(query.singles);
  const kind = parseDemandKind(kindParam);
  const sort = parseDemandSort(sortParam);
  const includeSingles = parseIncludeSingles(singlesParam);
  const current = {
    kind: kind ?? null,
    sort: sort === 'count' ? null : sort,
    singles: includeSingles,
  };

  const db = getDb();
  const view = demandIndex(db, { kind, sort, includeSingles });
  const sourceNames = demandSourceNames(db);
  const showSinglesHref = demandHref(current, { singles: true });
  const showAllHref = demandHref(current, { kind: null });

  return (
    <main className="wrap wide demand" data-page="demand">
      <header className="page-hero">
        <p className="eyebrow">Nhu cầu</p>
        <h1 className="display">Thị trường đang cần gì?</h1>
        {view.liveTotal > 0 ? (
          <p className="hero-stats">
            <span>{view.liveTotal} cụm nhu cầu</span>
            <span>{view.signalTotal} tín hiệu</span>
            <span>RIGHTLY gom theo nhu cầu, không theo tên công ty</span>
          </p>
        ) : null}
      </header>

      {view.liveTotal === 0 ? (
        <div className="empty">
          <p>Chưa có cụm nhu cầu nào: chưa có bản ghi nguồn nào được xác nhận là nhu cầu.</p>
          <a href="/">Về Radar →</a>
        </div>
      ) : (
        <>
          <nav className="tabs section-tabs" aria-label="Lọc theo loại nhu cầu">
            <a href={demandHref(current, { kind: null })} aria-current={!kind ? 'page' : undefined}>
              Tất cả <span className="n">{view.visibleTotal}</span>
            </a>
            {DEMAND_KIND_ORDER.map((kindId) => (
              <a
                key={kindId}
                href={demandHref(current, { kind: kindId })}
                aria-current={kind === kindId ? 'page' : undefined}
              >
                <span className={`dot kind-${kindId}`} aria-hidden="true" />
                {DEMAND_KIND_LABELS[kindId]} <span className="n">{view.counts[kindId]}</span>
              </a>
            ))}
          </nav>

          <div className="filter-row" aria-label="Sắp xếp và tuỳ chọn">
            <span className="filter-label">Sắp xếp</span>
            <a
              className="chip"
              href={demandHref(current, { sort: null })}
              aria-current={sort === 'count' ? 'true' : undefined}
            >
              {DEMAND_SORT_LABELS.count}
            </a>
            <a
              className="chip"
              href={demandHref(current, { sort: 'growth' })}
              aria-current={sort === 'growth' ? 'true' : undefined}
            >
              {DEMAND_SORT_LABELS.growth}
            </a>
            {includeSingles ? (
              <a className="chip" href={demandHref(current, { singles: false })} aria-current="true">
                Cụm 1 tín hiệu
              </a>
            ) : (
              <a className="chip" href={showSinglesHref}>
                Hiện cụm 1 tín hiệu
              </a>
            )}
          </div>

          {view.clusters.length === 0 ? (
            kind && view.visibleTotal > 0 ? (
              <div className="empty">
                <p>Không có cụm nhu cầu loại {DEMAND_KIND_LABELS[kind]} nào trong dữ liệu hiện có.</p>
                <a href={showAllHref}>Xem tất cả nhu cầu →</a>
              </div>
            ) : view.singlesHidden > 0 ? (
              <div className="empty">
                <p>
                  {view.singlesHidden} cụm mới có 1 tín hiệu, chưa đủ {MIN_CLUSTER_SIGNALS} tín hiệu để hiện ở mặc định.
                </p>
                <a href={showSinglesHref}>Hiện cả cụm 1 tín hiệu →</a>
              </div>
            ) : (
              <div className="empty">
                <p>Không có cụm nhu cầu nào trong bộ lọc này.</p>
                <a href={showAllHref}>Bỏ lọc, xem tất cả →</a>
              </div>
            )
          ) : (
            <div className="demand-list">
              {view.clusters.map((cluster) => (
                <DemandCard key={cluster.id} cluster={cluster} sourceNames={sourceNames} />
              ))}
            </div>
          )}

          {!includeSingles && view.singlesHidden > 0 && view.clusters.length > 0 ? (
            <p className="note demand-singles-note">
              Đang ẩn {view.singlesHidden} cụm mới có 1 tín hiệu.{' '}
              <a href={showSinglesHref}>Hiện cả cụm 1 tín hiệu</a>
            </p>
          ) : null}
        </>
      )}
    </main>
  );
}
