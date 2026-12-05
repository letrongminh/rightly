import type { CardView } from '../../reader/data.ts';
import { formatDate, isoOrEmpty, laneClass, laneLabel } from '../../reader/format.ts';

/** Một tin trong danh sách (DESIGN §6.1): meta → tiêu đề là <a> → tóm tắt → nhận định → hành động. */
export function Item({ card, lead = false }: { card: CardView; lead?: boolean }) {
  return (
    <article className={lead ? 'item lead' : 'item'}>
      <p className="meta">
        <span className={`dot ${laneClass(card.lane)}`} aria-hidden="true" />
        <a href={card.lane ? `/?lane=${encodeURIComponent(card.lane)}` : '/'}>
          {laneLabel(card.lane)}
        </a>
        <span className="sep">·</span>
        <a href={`/nguon#${encodeURIComponent(card.sourceId ?? '')}`}>{card.sourceName}</a>
        <span className="sep">·</span>
        <time dateTime={isoOrEmpty(card.sourceDate)}>{formatDate(card.sourceDate)}</time>
      </p>
      <h2>
        <a className="title-link" href={`/t/${card.id}`}>
          {card.headline_vi ?? 'Không có tiêu đề'}
        </a>
      </h2>
      {card.body_vi ? <p className="summary">{card.body_vi}</p> : null}
      {card.consequence_vi ? <p className="insight">{card.consequence_vi}</p> : null}
      <div className="actions">
        {card.sourceUrl ? (
          <a
            className="act"
            href={card.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-out
            data-card-id={card.id}
          >
            Nguồn <span className="arrow" aria-hidden="true">↗</span>
          </a>
        ) : null}
        <button
          className="act"
          type="button"
          data-share
          data-share-url={`/t/${card.id}`}
          data-share-title={card.headline_vi ?? ''}
        >
          Chia sẻ
        </button>
        {/* Khách: nút tắt. /rightly-ui.js bật khi /api/phan-hoi báo đã đăng nhập. */}
        <button
          className="act"
          type="button"
          disabled
          title="Cần đăng nhập"
          data-feedback="worth"
          data-card-id={card.id}
          aria-pressed="false"
        >
          Đáng đọc
        </button>
        <button
          className="act"
          type="button"
          disabled
          title="Cần đăng nhập"
          data-feedback="not_fit"
          data-card-id={card.id}
          aria-pressed="false"
        >
          Không hợp
        </button>
      </div>
    </article>
  );
}
