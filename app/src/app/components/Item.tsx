import type { CardView } from '../../reader/data.ts';
import { avatarTone, entityInitials, formatDate, isoOrEmpty, laneClass, laneLabel } from '../../reader/format.ts';

/**
 * Một tin (DESIGN §6.1, v0.3 theo `kien-truc/09`): một link bọc ô thực thể + tên + meta,
 * tiêu đề sự kiện, tóm tắt, nhận định; hàng hành động nằm ngoài link.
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
  const titleId = `card-${card.id}-title`;
  // Cả khối (đầu thẻ, tiêu đề, tóm tắt, nhận định) là MỘT link thật tới /t/<thẻ> (F1, kien-truc/09 §8):
  // không lồng link khác bên trong, nên làn và nguồn ở dòng meta là chữ thường.
  // Có JS thì /rightly-ui.js mở ngăn chi tiết thay vì rời trang.
  return (
    <article className={classes.join(' ')} data-card-item={card.id}>
      <a className="card-link" href={`/t/${card.id}`} data-open-card={card.id} aria-labelledby={titleId}>
        <span className="card-head">
          {name ? (
            <span className={`avatar av-${avatarTone(card.entity_id)}`} aria-hidden="true">
              {entityInitials(name)}
            </span>
          ) : null}
          <span className="card-id">
            {name ? <span className="entity">{name}</span> : null}
            <span className="meta">
              <span className={`dot ${laneClass(card.lane)}`} aria-hidden="true" />
              <span>{laneLabel(card.lane)}</span>
              <span className="sep">·</span>
              <span>{card.sourceName}</span>
              <span className="sep">·</span>
              <time dateTime={isoOrEmpty(card.sourceDate)}>{formatDate(card.sourceDate)}</time>
            </span>
          </span>
        </span>
        <span className="card-title" id={titleId} role="heading" aria-level={2}>
          {card.headline_vi ?? 'Không có tiêu đề'}
        </span>
        {card.body_vi ? <span className="summary">{card.body_vi}</span> : null}
        {card.consequence_vi ? <span className="insight">{card.consequence_vi}</span> : null}
      </a>
      {/* Khách: Nguồn · Lưu · Chia sẻ · Đáng đọc · Không hợp (nút rời).
          Đã đăng nhập (/rightly-ui.js thêm html.signed-in): Nguồn · Lưu · Theo dõi · "…" chứa ba nút còn lại. */}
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
        <button className="act" type="button" data-save data-card-id={card.id} aria-pressed="false">
          Lưu
        </button>
        {name ? (
          <button
            className="act watch-btn signin-only"
            type="button"
            data-watch
            data-entity-id={card.entity_id}
            data-entity-name={name}
            aria-pressed="false"
          >
            Theo dõi
          </button>
        ) : null}
        <button
          className="act more-btn signin-only"
          type="button"
          data-more-toggle
          aria-expanded="false"
          aria-haspopup="true"
          aria-label="Thêm hành động"
        >
          <span aria-hidden="true">…</span>
        </button>
        <span className="more" data-more>
          <button
            className="act"
            type="button"
            data-share
            data-share-url={`/t/${card.id}`}
            data-share-title={card.headline_vi ?? ''}
          >
            Chia sẻ
          </button>
          {/* Khách: aria-disabled (vẫn bấm được để mở lời mời đăng nhập); /rightly-ui.js gỡ khi đã đăng nhập. */}
          <button
            className="act"
            type="button"
            aria-disabled="true"
            data-feedback="worth"
            data-card-id={card.id}
            aria-pressed="false"
          >
            Đáng đọc
          </button>
          <button
            className="act"
            type="button"
            aria-disabled="true"
            data-feedback="not_fit"
            data-card-id={card.id}
            aria-pressed="false"
          >
            Không hợp
          </button>
        </span>
      </div>
    </article>
  );
}
