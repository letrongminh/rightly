import type {
  DemandClusterSummary,
  DemandQuote as DemandQuoteData,
  DemandTrend,
  DemandWeek,
} from '../../demand/trend.ts';
import {
  DEMAND_KIND_LABELS,
  DEMAND_TREND_LABELS,
  sourceNameOf,
  trendExplanation,
} from '../../demand/page-data.ts';
import { formatDate, isoOrEmpty } from '../../reader/format.ts';
import type { DemandCardLink } from '../../demand/page-data.ts';

/**
 * Khối hiển thị dùng chung cho `/demand` và `/demand/<id>` (DESIGN v0.5 §6).
 * Không có nút "Mang đi", không lời chào hàng (nguyên tắc 15 của CPO).
 */

const TREND_ARROWS: Record<DemandTrend, string> = {
  up: '↑',
  flat: '→',
  down: '↓',
  new: '＋',
};

export function DemandKindDot({ kind }: { kind: DemandClusterSummary['kind'] }) {
  return <span className={`dot kind-${kind}`} aria-hidden="true" />;
}

/** Mũi tên xu hướng + nhãn; `title` giữ câu giải thích đầy đủ cho chuột. */
export function DemandTrendBadge({ cluster }: { cluster: Pick<DemandClusterSummary, 'trend' | 'recent14' | 'previous14'> }) {
  const explanation = trendExplanation(cluster);
  return (
    <span className={`demand-trend trend-${cluster.trend}`} title={explanation}>
      <span className="demand-trend-arrow" aria-hidden="true">
        {TREND_ARROWS[cluster.trend]}
      </span>
      <span>{DEMAND_TREND_LABELS[cluster.trend]}</span>
    </span>
  );
}

/** Chữ giải thích ngắn, đặt cạnh mũi tên xu hướng. */
export function DemandTrendNote({ cluster }: { cluster: Pick<DemandClusterSummary, 'recent14' | 'previous14'> }) {
  return <span className="demand-trend-note">{trendExplanation(cluster)}</span>;
}

/** Sparkline theo tuần: đường gấp khúc nhỏ, tuần mới nhất ở bên phải. */
export function DemandSparkline({ weekly, label }: { weekly: DemandWeek[]; label: string }) {
  const width = 120;
  const height = 28;
  const pad = 2;
  const max = Math.max(1, ...weekly.map((week) => week.count));
  const step = weekly.length > 1 ? (width - pad * 2) / (weekly.length - 1) : 0;
  const points = weekly
    .map((week, index) => {
      const x = pad + index * step;
      const y = height - pad - (week.count / max) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const last = points.split(' ').pop() ?? `${pad},${height - pad}`;
  const [lastX, lastY] = last.split(',');
  return (
    <span className="demand-spark">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        role="img"
        aria-label={label}
      >
        <polyline points={points} />
        <circle cx={Number(lastX)} cy={Number(lastY)} r="2" />
      </svg>
    </span>
  );
}

/** Một câu trích nguyên văn, kèm nguồn, ngày và link mở nguồn. */
export function DemandQuote({ quote, sourceName }: { quote: DemandQuoteData; sourceName: string }) {
  return (
    <blockquote className="demand-quote">
      <p>“{quote.quote}”</p>
      <footer className="demand-quote-src">
        <span>{sourceName}</span>
        <span className="sep" aria-hidden="true">
          ·
        </span>
        <time dateTime={isoOrEmpty(quote.occurredAt)}>{formatDate(quote.occurredAt)}</time>
        {quote.url ? (
          <>
            <span className="sep" aria-hidden="true">
              ·
            </span>
            <a
              href={quote.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Mở nguồn của câu trích"
            >
              ↗
            </a>
          </>
        ) : null}
      </footer>
    </blockquote>
  );
}

/** Thẻ một cụm trong danh sách `/demand`. Tiêu đề là link, không lồng link trong link. */
export function DemandCard({ cluster, sourceNames }: { cluster: DemandClusterSummary; sourceNames: Map<string, string> }) {
  const href = `/demand/${encodeURIComponent(cluster.id)}`;
  return (
    <article className="demand-card">
      <div className="demand-card-head">
        <h2 className="demand-card-title">
          <a href={href}>{cluster.label}</a>
        </h2>
        <span className="demand-meta">
          <DemandKindDot kind={cluster.kind} />
          <span>{DEMAND_KIND_LABELS[cluster.kind]}</span>
          <span className="sep" aria-hidden="true">
            ·
          </span>
          <span>{cluster.count} tín hiệu</span>
        </span>
      </div>
      <div className="demand-card-trend">
        <DemandTrendBadge cluster={cluster} />
        <DemandTrendNote cluster={cluster} />
      </div>
      <DemandSparkline
        weekly={cluster.weekly}
        label={`Tín hiệu theo tuần: ${cluster.weekly.map((week) => week.count).join(', ')}`}
      />
      {cluster.quotes.length > 0 ? (
        <div className="demand-quotes">
          {cluster.quotes.map((quote) => (
            <DemandQuote
              key={quote.recordId}
              quote={quote}
              sourceName={sourceNameOf(sourceNames, quote.sourceId)}
            />
          ))}
        </div>
      ) : (
        <p className="note">Chưa có câu trích cho cụm này.</p>
      )}
    </article>
  );
}

function weekLabel(week: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(week);
  return match ? `${match[2]}/${match[1]}` : week;
}

/** Cột theo tuần cho `/demand/<id>`, cùng khuôn biểu đồ HOẠT ĐỘNG của trang Công ty. */
export function DemandWeekChart({ weekly, total }: { weekly: DemandWeek[]; total: number }) {
  const max = Math.max(1, ...weekly.map((week) => week.count));
  return (
    <section className="panel" aria-labelledby="demand-weeks">
      <h2 className="panel-title" id="demand-weeks">
        Tín hiệu theo tuần <span className="panel-sub">{total} tín hiệu · {weekly.length} tuần</span>
      </h2>
      <ol className="activity demand-weeks" aria-label="Số tín hiệu theo tuần">
        {weekly.map((week) => (
          <li key={week.week} aria-label={`Tuần ${weekLabel(week.week)}: ${week.count} tín hiệu`}>
            <span className="bar-n" aria-hidden="true">
              {week.count > 0 ? week.count : ''}
            </span>
            <span className="bar" style={{ height: `${Math.round((week.count / max) * 100)}%` }} aria-hidden="true" />
            <span className="bar-label" aria-hidden="true">
              {week.week.slice(6)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Dòng một tín hiệu ở trang cụm: câu trích, nguồn, ngày, link nguồn, tin RIGHTLY nếu có. */
export function DemandSignalRow({
  quote,
  sourceName,
  card,
}: {
  quote: DemandQuoteData;
  sourceName: string;
  card: DemandCardLink | undefined;
}) {
  return (
    <li className="demand-signal">
      <p className="demand-signal-quote">“{quote.quote}”</p>
      <p className="demand-quote-src">
        <span>{sourceName}</span>
        <span className="sep" aria-hidden="true">
          ·
        </span>
        <time dateTime={isoOrEmpty(quote.occurredAt)}>{formatDate(quote.occurredAt)}</time>
        {quote.url ? (
          <>
            <span className="sep" aria-hidden="true">
              ·
            </span>
            <a href={quote.url} target="_blank" rel="noopener noreferrer" aria-label="Mở nguồn của tín hiệu">
              Nguồn ↗
            </a>
          </>
        ) : null}
        {card ? (
          <>
            <span className="sep" aria-hidden="true">
              ·
            </span>
            <a href={`/news/${card.id}`}>Tin RIGHTLY</a>
          </>
        ) : null}
      </p>
    </li>
  );
}
