import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation.js';
import { getDb } from '../../../db/server.ts';
import {
  DemandKindDot,
  DemandSignalRow,
  DemandTrendBadge,
  DemandTrendNote,
  DemandWeekChart,
} from '../../components/Demand.tsx';
import {
  DEMAND_KIND_LABELS,
  loadDemandDetail,
  sourceNameOf,
} from '../../../demand/page-data.ts';
import { formatDate } from '../../../reader/format.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

function decode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: ma } = await params;
  const view = loadDemandDetail(getDb(), decode(ma));
  return {
    title:
      view.status === 'ok'
        ? view.cluster.label
        : view.status === 'redirect'
          ? 'Nhu cầu đã gộp'
          : 'Không tìm thấy nhu cầu',
  };
}

/**
 * `/demand/<id>` (planning/nhu-cau-thi-truong.md việc 3): một cụm nhu cầu với
 * biểu đồ theo tuần và MỌI tín hiệu nguyên văn kèm nguồn. Cụm đã gộp → 308
 * sang cụm còn sống. Bản `.md` cho agent ở `/demand/<id>.md` và `?format=md`.
 */
export default async function DemandClusterPage({ params }: Props) {
  const { id: ma } = await params;
  const view = loadDemandDetail(getDb(), decode(ma));
  if (view.status === 'not-found') notFound();
  if (view.status === 'redirect') permanentRedirect(view.to);

  const { cluster, sourceNames, cardLinks } = view;
  const base = `/demand/${encodeURIComponent(cluster.id)}`;
  const latestDate = cluster.signals[0]?.occurredAt ?? null;

  return (
    <main className="wrap wide demand" data-page="demand-cluster">
      <p className="crumbs">
        <a href="/demand">Nhu cầu</a> <span aria-hidden="true">/</span> {cluster.label}
      </p>
      <header className="demand-head">
        <h1 className="display">{cluster.label}</h1>
        <p className="hero-stats">
          <span className="demand-kind">
            <DemandKindDot kind={cluster.kind} />
            {DEMAND_KIND_LABELS[cluster.kind]}
          </span>
          <span>{cluster.count} tín hiệu</span>
          {latestDate ? <span>mới nhất {formatDate(latestDate)}</span> : null}
          <a href={`${base}.md`} rel="alternate" type="text/markdown">
            .md cho agent
          </a>
        </p>
        <div className="demand-card-trend">
          <DemandTrendBadge cluster={cluster} />
          <DemandTrendNote cluster={cluster} />
        </div>
      </header>

      <DemandWeekChart weekly={cluster.weekly} total={cluster.count} />

      <section className="demand-signals-block" aria-labelledby="demand-signals">
        <h2 className="panel-title" id="demand-signals">
          Tín hiệu <span className="panel-sub">{cluster.signals.length} bản ghi · mới nhất trước</span>
        </h2>
        {cluster.signals.length > 0 ? (
          <ol className="demand-signals">
            {cluster.signals.map((signal) => (
              <DemandSignalRow
                key={signal.recordId}
                quote={signal}
                sourceName={sourceNameOf(sourceNames, signal.sourceId)}
                card={cardLinks.get(signal.recordId)}
              />
            ))}
          </ol>
        ) : (
          <p className="note">Cụm này chưa còn tín hiệu nào.</p>
        )}
      </section>
    </main>
  );
}
