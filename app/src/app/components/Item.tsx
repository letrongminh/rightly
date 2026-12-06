import type { CardView } from '../../reader/data.ts';
import { avatarTone, entityInitials, formatDate, isoOrEmpty, laneClass, laneLabel } from '../../reader/format.ts';

/**
 * Một tin (DESIGN §6.1, v0.2 theo `kien-truc/09`): ô thực thể + tên thực thể + meta,
 * rồi tiêu đề sự kiện là <a>, tóm tắt, nhận định, hàng hành động.
 *
 * Tiêu đề luôn là sự kiện (F5); thực thể ở dòng đầu cạnh ô chữ viết tắt
 * (CPO chọn kiểu A ở bước 0, 06/12/2026).
 *
 * - `framed`: thẻ có viền 1px, không bóng (Radar). Bản tin `/b/<số>` giữ đường kẻ.
 */
export function Item({
  card,
  lead = false,
  framed = false,
}: {
  card: CardView;
  lead?: boolean;
  framed?: boolean;
}) {
  const classes = ['item'];
  if (lead) classes.push('lead');
  if (framed) classes.push('framed');
  const name = card.entityName;
  const meta = (
    <p className="meta">
      <span className={`dot ${laneClass(card.lane)}`} aria-hidden="true" />
      <a href={card.lane ? `/?lane=${encodeURIComponent(card.lane)}` : '/'}>{laneLabel(card.lane)}</a>
      <span className="sep">·</span>
      <a href={`/nguon#${encodeURIComponent(card.sourceId ?? '')}`}>{card.sourceName}</a>
      <span className="sep">·</span>
      <time dateTime={isoOrEmpty(card.sourceDate)}>{formatDate(card.sourceDate)}</time>
    </p>
  );
  const avatar = name ? (
    <span className={`avatar av-${avatarTone(card.entity_id)}`} aria-hidden="true">
      {entityInitials(name)}
    </span>
  ) : null;
  const headline = card.headline_vi ?? 'Không có tiêu đề';

  return (
    <article className={classes.join(' ')}>
      <div className="card-head">
        {avatar}
        <div className="card-id">
          {name ? <p className="entity">{name}</p> : null}
          {meta}
        </div>
      </div>
      <h2>
        <a className="title-link" href={`/t/${card.id}`}>
          {headline}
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
