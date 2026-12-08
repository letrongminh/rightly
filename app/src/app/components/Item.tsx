import type { CardView } from '../../reader/data.ts';
import { avatarTone, entityInitials, formatDate, isoOrEmpty, laneClass, laneLabel } from '../../reader/format.ts';

/**
 * Một tin (DESIGN §6.1, v0.3): một link bọc ô thực thể + tên + meta,
 * tiêu đề sự kiện, tóm tắt, nhận định; hàng hành động nằm ngoài link.
 *
 * Tiêu đề luôn là sự kiện (F5); thực thể ở dòng đầu cạnh ô chữ viết tắt
 * (CPO chọn kiểu A ở bước 0, 06/12/2026).
 *
 * - `framed`: thẻ có viền 1px, không bóng (Radar). Bản tin `/issues/<số>` giữ đường kẻ.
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
  // Cả khối (đầu thẻ, tiêu đề, tóm tắt, nhận định) là MỘT link thật tới /news/<thẻ> (F1, DESIGN.md §6.1):
  // không lồng link khác bên trong, nên làn và nguồn ở dòng meta là chữ thường.
  // Có JS thì /rightly-ui.js mở ngăn chi tiết thay vì rời trang.
  return (
    <article className={classes.join(' ')} data-card-item={card.id} suppressHydrationWarning>
      <a className="card-link" href={`/news/${card.id}`} data-open-card={card.id} aria-labelledby={titleId}>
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
            data-share-url={`/news/${card.id}`}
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

const SAVE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
  </svg>
);

/** Tháng/ngày ngắn cho dòng meta mono của thẻ lưới: "02/12". */
function shortDate(iso: string | null | undefined): string {
  const full = formatDate(iso);
  return full === '—' ? full : full.slice(0, 5);
}

/**
 * Thẻ trong lưới Radar (DESIGN v0.5 §6.1, học AlphaSignal): ô hình (ô thực thể vì chưa có ảnh được phép),
 * meta mono, tiêu đề, tóm tắt hai dòng; chân thẻ [▲ số thật | LÀN | ↗ | Lưu | …].
 * Phần trên chân là MỘT link tới /news/<thẻ> (F1); chân thẻ nằm ngoài link.
 */
export function Tile({ card, worth = 0 }: { card: CardView; worth?: number }) {
  const name = card.entityName;
  const titleId = `card-${card.id}-title`;
  const tone = avatarTone(card.entity_id);
  return (
    <article className="item tile" data-card-item={card.id} suppressHydrationWarning>
      <a className="card-link" href={`/news/${card.id}`} data-open-card={card.id} aria-labelledby={titleId}>
        <span className={`tile-visual tv-${tone}`} aria-hidden="true">
          <span className="tile-initials">{entityInitials(name ?? card.sourceName)}</span>
          <span className="tile-name">{name ?? card.sourceName}</span>
        </span>
        <span className="tile-body">
          <span className="tile-meta">
            {name ? (
              <span className={`avatar mini av-${tone}`} aria-hidden="true">
                {entityInitials(name)}
              </span>
            ) : null}
            <span className="tile-source">{card.sourceName}</span>
            <span className="sep" aria-hidden="true">·</span>
            <time dateTime={isoOrEmpty(card.sourceDate)}>{shortDate(card.sourceDate)}</time>
          </span>
          <span className="card-title" id={titleId} role="heading" aria-level={2}>
            {card.headline_vi ?? 'Không có tiêu đề'}
          </span>
          {card.body_vi ? <span className="summary">{card.body_vi}</span> : null}
        </span>
      </a>
      <div className="tile-foot">
        {/* Khách: aria-disabled (vẫn bấm được để mở lời mời đăng nhập). Số là người chọn thật (card_feedback). */}
        <button
          className="cell vote"
          type="button"
          aria-disabled="true"
          data-feedback="worth"
          data-card-id={card.id}
          aria-pressed="false"
          aria-label={worth > 0 ? `Đáng đọc, ${worth} người đã chọn` : 'Đáng đọc'}
          data-worth={worth}
        >
          <span aria-hidden="true">▲</span>
          <span className="n" data-worth-count>
            {worth > 0 ? worth : ''}
          </span>
        </button>
        <span className="cell lane-cell">
          <span className={`dot ${laneClass(card.lane)}`} aria-hidden="true" />
          {laneLabel(card.lane)}
        </span>
        {card.sourceUrl ? (
          <a
            className="cell icon-cell"
            href={card.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-out
            data-card-id={card.id}
            aria-label={`Nguồn: ${card.sourceName} (mở tab mới)`}
          >
            <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        <button
          className="cell icon-cell"
          type="button"
          data-save
          data-save-icon
          data-card-id={card.id}
          aria-pressed="false"
          aria-label="Lưu"
        >
          {SAVE_ICON}
        </button>
        <span className="cell menu-cell">
          <button
            className="more-btn"
            type="button"
            data-more-toggle
            aria-expanded="false"
            aria-haspopup="true"
            aria-label="Thêm hành động"
          >
            <span aria-hidden="true">…</span>
          </button>
          <span className="more" data-more>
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
              className="act"
              type="button"
              data-share
              data-share-url={`/news/${card.id}`}
              data-share-title={card.headline_vi ?? ''}
            >
              Chia sẻ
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
        </span>
      </div>
    </article>
  );
}

/** Lưới thẻ; `list` = một cột kiểu danh sách (DESIGN v0.5 §6.5). */
export function TileGrid({
  cards,
  worth,
  list = false,
}: {
  cards: CardView[];
  worth?: Map<number, number>;
  list?: boolean;
}) {
  return (
    <div className={list ? 'tile-grid as-list' : 'tile-grid'}>
      {cards.map((card) => (
        <Tile key={card.id} card={card} worth={worth?.get(card.id) ?? 0} />
      ))}
    </div>
  );
}
