import type { Db } from '../db/connect.ts';
import { getCardRow, loadSnapshot, sameStoryCards } from './data.ts';
import type { CardView } from './data.ts';
import { avatarTone, entityInitials, escapeHtml, formatDate, isoOrEmpty, laneClass, laneLabel, clipWords } from './format.ts';
import { THEME_INIT_SCRIPT } from './chrome.ts';

/**
 * Trang `/t/<card>`. Dựng bằng route handler để trả đúng HTTP 410 cho thẻ đã
 * Gỡ — `notFound()` của Next chỉ trả 404. Phần HTML dùng CHUNG bộ kiểu
 * `/rightly.css` và script `/rightly-ui.js` với các trang App Router.
 */

const THEME_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"></path></svg>`;

export function headerHtml(): string {
  return `<header class="site-header">
  <div class="header-inner">
    <a class="wordmark" href="/">RIGHTLY</a>
    <div class="header-actions">
      <a class="icon-btn search-link" href="/tim" data-search-open aria-label="Tìm trên Radar (⌘K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="M16 16l4.5 4.5"></path></svg><span class="kbd" aria-hidden="true">⌘K</span></a>
      <a class="saved-link" href="/da-luu" data-saved-link hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"></path></svg><span class="label">Đã lưu</span> <span class="n" data-saved-count></span></a>
      <a class="watch-link" href="/theo-doi" data-watch-link hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"></path><circle cx="12" cy="12" r="2.8"></circle></svg><span class="label">Theo dõi</span><span class="new-dot" data-watch-dot hidden></span></a>
      <button class="icon-btn" type="button" data-theme-toggle aria-label="Giao diện: Theo hệ thống">${THEME_ICON}</button>
      <a class="login-link" href="/dang-nhap" data-account-link>Đăng nhập</a>
    </div>
  </div>
</header>`;
}

export function footerHtml(): string {
  return `<footer class="site-footer">
  <div class="wrap">
    <nav aria-label="Chân trang">
      <a href="/">Radar</a>
      <a href="/nguon">Nguồn</a>
      <a href="/chinh-sach">Chính sách riêng tư</a>
    </nav>
  </div>
</footer>`;
}

export function cookieBannerHtml(): string {
  return `<section class="cookie" data-cookie-banner aria-label="Đồng ý cookie" hidden>
  <div class="cookie-inner">
    <p>RIGHTLY dùng cookie để đếm lượt đọc gộp. <a href="/chinh-sach">Chính sách riêng tư</a>.</p>
    <div class="cookie-actions">
      <button type="button" data-consent="yes">Đồng ý</button>
      <button type="button" data-consent="no">Không</button>
    </div>
  </div>
</section>`;
}

export function docShell(input: {
  title: string;
  description?: string;
  noindex?: boolean;
  og?: string;
  content: string;
}): string {
  const og = input.og ?? '';
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(input.title)}</title>
<meta name="description" content="${escapeHtml(input.description ?? '')}">
${input.noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="stylesheet" href="/rightly.css">
<script>${THEME_INIT_SCRIPT}</script>
${og}
</head>
<body>
${headerHtml()}
${input.content}
${footerHtml()}
${cookieBannerHtml()}
<script src="/rightly-ui.js" defer></script>
</body>
</html>`;
}

function metaHtml(card: CardView): string {
  const lane = laneClass(card.lane);
  return `<p class="meta"><span class="dot ${lane}" aria-hidden="true"></span><a href="/?lane=${encodeURIComponent(card.lane ?? '')}">${escapeHtml(laneLabel(card.lane))}</a><span class="sep">·</span><a href="/nguon#${encodeURIComponent(card.sourceId ?? '')}">${escapeHtml(card.sourceName)}</a><span class="sep">·</span><time datetime="${escapeHtml(isoOrEmpty(card.sourceDate))}">${escapeHtml(formatDate(card.sourceDate))}</time></p>`;
}

/** Ô chữ viết tắt + tên thực thể + meta (cùng khuôn với `Item`, DESIGN §6.1 v0.2). */
function headHtml(card: CardView): string {
  if (!card.entityName) return metaHtml(card);
  return `<div class="card-head"><span class="avatar av-${avatarTone(card.entity_id)}" aria-hidden="true">${escapeHtml(entityInitials(card.entityName))}</span><div class="card-id"><p class="entity">${escapeHtml(card.entityName)}</p>${metaHtml(card)}</div></div>`;
}

function actionsHtml(card: CardView): string {
  const source = card.sourceUrl
    ? `<a class="act" href="${escapeHtml(card.sourceUrl)}" target="_blank" rel="noopener noreferrer" data-out data-card-id="${card.id}">Nguồn <span class="arrow" aria-hidden="true">↗</span></a>`
    : '';
  const watch = card.entityName
    ? `<button class="act watch-btn signin-only" type="button" data-watch data-entity-id="${escapeHtml(card.entity_id)}" data-entity-name="${escapeHtml(card.entityName)}" aria-pressed="false">Theo dõi</button>`
    : '';
  return `<div class="actions">
  ${source}
  <button class="act" type="button" data-save data-card-id="${card.id}" aria-pressed="false">Lưu</button>
  ${watch}
  <button class="act more-btn signin-only" type="button" data-more-toggle aria-expanded="false" aria-haspopup="true" aria-label="Thêm hành động"><span aria-hidden="true">…</span></button>
  <span class="more" data-more>
  <button class="act" type="button" data-share data-share-url="/t/${card.id}" data-share-title="${escapeHtml(card.headline_vi ?? '')}">Chia sẻ</button>
  <button class="act" type="button" aria-disabled="true" data-feedback="worth" data-card-id="${card.id}" aria-pressed="false">Đáng đọc</button>
  <button class="act" type="button" aria-disabled="true" data-feedback="not_fit" data-card-id="${card.id}" aria-pressed="false">Không hợp</button>
  </span>
</div>`;
}

function relatedHtml(cards: CardView[]): string {
  if (cards.length === 0) return '';
  const items = cards
    .map(
      (card) => `<li>
  <p class="meta"><span class="dot ${laneClass(card.lane)}" aria-hidden="true"></span>${escapeHtml(laneLabel(card.lane))}<span class="sep">·</span>${escapeHtml(card.sourceName)}<span class="sep">·</span><time datetime="${escapeHtml(isoOrEmpty(card.sourceDate))}">${escapeHtml(formatDate(card.sourceDate))}</time></p>
  <a class="title-link" href="/t/${card.id}" data-open-card="${card.id}">${escapeHtml(card.headline_vi ?? 'Không có tiêu đề')}</a>
</li>`,
    )
    .join('');
  return `<section aria-labelledby="same-story"><h2 class="section-title" id="same-story">Tin cùng chuyện</h2><ul class="related">${items}</ul></section>`;
}

/** Phần thân của một tin, dùng chung cho trang `/t` và ngăn chi tiết (`?manh=1`). */
function detailArticle(card: CardView, related: CardView[], titleId: string): string {
  const body = card.body_vi ? `<p class="summary">${escapeHtml(card.body_vi)}</p>` : '';
  const insight = card.consequence_vi ? `<p class="insight">${escapeHtml(card.consequence_vi)}</p>` : '';
  const quote = card.sourceQuote
    ? `<blockquote>“${escapeHtml(clipWords(card.sourceQuote, 300))}”<cite>Trích ${escapeHtml(card.sourceName)}</cite></blockquote>`
    : '';
  return `<article class="detail-card" data-card-item="${card.id}">
${headHtml(card)}
<h1 id="${titleId}">${escapeHtml(card.headline_vi ?? 'Không có tiêu đề')}</h1>
${body}
${insight}
${quote}
${actionsHtml(card)}
</article>
${relatedHtml(related)}`;
}

function detailContent(card: CardView, related: CardView[]): string {
  return `<main class="wrap detail" data-page="card" data-card="${card.id}">
${detailArticle(card, related, 'card-title')}
</main>`;
}

/**
 * Mảnh HTML cho ngăn chi tiết (kien-truc/09 §8): không `<main>`, không khung trang.
 * Mọi chữ đã qua `escapeHtml`; trình duyệt vẫn lọc `<script>` trước khi chèn.
 */
function detailFragment(card: CardView, related: CardView[]): string {
  return `<div class="detail drawer-detail" data-card="${card.id}" data-title="${escapeHtml(card.headline_vi ?? 'Tin')}">
${detailArticle(card, related, 'drawer-title')}
</div>`;
}

function fragmentMessage(text: string): string {
  return `<div class="detail drawer-detail" data-gone="1"><p class="note">${escapeHtml(text)}</p></div>`;
}

function goneContent(): string {
  return `<main class="wrap" data-page="gone">
<div class="page-head"><h1>Tin đã được gỡ</h1></div>
<p class="note">Tin này đã được gỡ khỏi Radar. <a href="/">Về Radar</a></p>
</main>`;
}

function missingContent(): string {
  return `<main class="wrap" data-page="missing">
<div class="page-head"><h1>Không tìm thấy tin</h1></div>
<p class="note">Đường dẫn không đúng hoặc tin không còn. <a href="/">Về Radar</a></p>
</main>`;
}

function htmlResponse(html: string, status: number, headers: Record<string, string>): Response {
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      ...headers,
    },
  });
}

export interface CardRequestOptions {
  /** Chỉ test: bỏ qua env demo. */
  demoPublic?: boolean;
}

/**
 * GET `/t/<card>`:
 *  - không có / không phải số → 404;
 *  - `status='removed'` → 410;
 *  - nguồn không bật `publicDisplay` (D11) → 404 với khách chưa đăng nhập;
 *  - còn lại → 200, OG + noindex theo `publicIndex`, `no-referrer` khi có `?r=`.
 */
export function handleCardRequest(
  db: Db,
  requestUrl: string,
  rawCard: string,
  options: CardRequestOptions = {},
): Response {
  const url = new URL(requestUrl);
  const signed = url.searchParams.get('r') !== null;
  // Mảnh cho ngăn chi tiết: không cache (Biên tập có thể Gỡ bất cứ lúc nào), không index.
  const partial = url.searchParams.get('manh') === '1';
  const security: Record<string, string> = partial
    ? { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' }
    : signed
      ? { 'referrer-policy': 'no-referrer', 'cache-control': 'private, no-store' }
      : { 'cache-control': 'public, max-age=30, s-maxage=30' };
  const page = (title: string, content: string, fragment: string, noindex: boolean): string =>
    partial ? fragment : docShell({ title, noindex, content });

  if (!/^\d+$/.test(rawCard)) {
    return htmlResponse(
      page('Không tìm thấy tin · RIGHTLY Radar', missingContent(), fragmentMessage('Không tìm thấy tin này.'), true),
      404,
      security,
    );
  }
  const id = Number(rawCard);

  const row = getCardRow(db, id);
  if (!row) {
    return htmlResponse(
      page('Không tìm thấy tin · RIGHTLY Radar', missingContent(), fragmentMessage('Không tìm thấy tin này.'), true),
      404,
      security,
    );
  }
  if (row.status === 'removed') {
    return htmlResponse(
      page('Tin đã được gỡ · RIGHTLY Radar', goneContent(), fragmentMessage('Tin này đã được gỡ khỏi Radar.'), true),
      410,
      security,
    );
  }

  const snapshot = loadSnapshot(db, { demoPublic: options.demoPublic });
  const card = snapshot.cards.find((candidate) => candidate.id === id);
  if (!card || !snapshot.visible.some((candidate) => candidate.id === id)) {
    return htmlResponse(
      page('Không tìm thấy tin · RIGHTLY Radar', missingContent(), fragmentMessage('Không tìm thấy tin này.'), true),
      404,
      security,
    );
  }

  const related = sameStoryCards(snapshot, card.story_id, card.id);
  if (partial) return htmlResponse(detailFragment(card, related), 200, security);
  const sourceIndexPublic = card.sourceIds.every(
    (sourceId) => snapshot.sourceMap.get(sourceId)?.flags.publicIndex === true,
  );
  const title = card.headline_vi ?? 'Tin · RIGHTLY Radar';
  const description = clipWords(card.body_vi ?? card.sourceQuote ?? title, 160);
  const og = [
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    '<meta property="og:type" content="article">',
    '<meta property="og:site_name" content="RIGHTLY">',
    `<meta property="og:url" content="${escapeHtml(url.origin + url.pathname)}">`,
  ].join('\n');
  const html = docShell({
    title: `${title} · RIGHTLY Radar`,
    description,
    noindex: !sourceIndexPublic,
    og,
    content: detailContent(card, related),
  });
  return htmlResponse(html, 200, security);
}
