import type { Db } from '../db/connect.ts';
import { getCardRow, loadSnapshot, recordSourceName } from './data.ts';
import type { CardView, SourceRecordRow, SourceRowView } from './data.ts';
import { cardRecords, nextReads } from './browse.ts';
import { avatarTone, entityInitials, escapeHtml, formatDate, isoOrEmpty, laneClass, laneLabel, clipWords } from './format.ts';
import { THEME_INIT_SCRIPT, bottomNavHtml, cookieBannerHtml, footerHtml, headerHtml } from './chrome.ts';
import { REF_PATTERN } from './beacon.ts';
import { subscribeFormHtml } from './subscribe-form.ts';
import { loadReaderProfile, profileIsEmpty } from './profile.ts';
import { personalClauseViewForProfile, personalProfileOf } from './personal-clause.ts';
import type { PersonalClauseView } from './personal-clause.ts';

/**
 * Trang `/news/<card>`. Dựng bằng route handler để trả đúng HTTP 410 cho thẻ đã
 * Gỡ — `notFound()` của Next chỉ trả 404. Phần HTML dùng CHUNG bộ kiểu
 * `/rightly.css` và script `/rightly-ui.js` với các trang App Router.
 */

export interface DocShellInput {
  title: string;
  description?: string;
  noindex?: boolean;
  og?: string;
  content: string;
  /** Mã giới thiệu cố định của người đã đăng nhập (việc 7); không có = khách. */
  shareRef?: string | null;
}

export function docShell(input: DocShellInput): string {
  const og = input.og ?? '';
  const shareRef = input.shareRef ?? '';
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(input.title)}</title>
<meta name="description" content="${escapeHtml(input.description ?? '')}">
${input.noindex ? '<meta name="robots" content="noindex">' : ''}
${shareRef ? `<meta name="rightly-share-ref" content="${escapeHtml(shareRef)}">` : ''}
<link rel="stylesheet" href="/fonts/fonts.css">
<link rel="stylesheet" href="/rightly.css">
<script>${THEME_INIT_SCRIPT}</script>
${og}
</head>
<body>
${headerHtml(null)}
${input.content}
${footerHtml()}
${bottomNavHtml()}
${cookieBannerHtml()}
<script src="/rightly-ui.js" defer></script>
</body>
</html>`;
}

function metaHtml(card: CardView): string {
  const lane = laneClass(card.lane);
  return `<p class="meta"><span class="dot ${lane}" aria-hidden="true"></span><a href="/?lane=${encodeURIComponent(card.lane ?? '')}">${escapeHtml(laneLabel(card.lane))}</a><span class="sep">·</span><a href="/sources#${encodeURIComponent(card.sourceId ?? '')}">${escapeHtml(card.sourceName)}</a><span class="sep">·</span><time datetime="${escapeHtml(isoOrEmpty(card.sourceDate))}">${escapeHtml(formatDate(card.sourceDate))}</time></p>`;
}

/** Hàng thực thể dưới tiêu đề: ô chữ viết tắt + tên (link tới trang công ty) + Theo dõi (DESIGN v0.5 §6.3). */
function entityRowHtml(card: CardView): string {
  if (!card.entityName) return '';
  return `<div class="card-head entity-row"><span class="avatar av-${avatarTone(card.entity_id)}" aria-hidden="true">${escapeHtml(entityInitials(card.entityName))}</span><div class="card-id"><a class="entity" href="/companies/${encodeURIComponent(card.entity_id)}">${escapeHtml(card.entityName)}</a><span class="entity-sub">Xem mọi tin về công ty này</span></div><button class="act watch-btn signin-only" type="button" data-watch data-entity-id="${escapeHtml(card.entity_id)}" data-entity-name="${escapeHtml(card.entityName)}" aria-pressed="false">Theo dõi</button></div>`;
}

function actionsHtml(card: CardView): string {
  const source = card.sourceUrl
    ? `<a class="act" href="${escapeHtml(card.sourceUrl)}" target="_blank" rel="noopener noreferrer" data-out data-card-id="${card.id}">Nguồn <span class="arrow" aria-hidden="true">↗</span></a>`
    : '';
  return `<div class="actions">
  ${source}
  <button class="act" type="button" data-save data-card-id="${card.id}" aria-pressed="false">Lưu</button>
  <button class="act" type="button" data-share data-share-url="/news/${card.id}" data-share-title="${escapeHtml(card.headline_vi ?? '')}">Chia sẻ</button>
  <button class="act" type="button" aria-disabled="true" data-feedback="worth" data-card-id="${card.id}" aria-pressed="false">▲ Đáng đọc</button>
  <button class="act" type="button" aria-disabled="true" data-feedback="not_fit" data-card-id="${card.id}" aria-pressed="false">Không hợp</button>
</div>`;
}

/** N NGUỒN: mọi bản ghi của thẻ (DESIGN v0.5 §6.3). Bản ghi không có link vẫn liệt kê, không có ↗. */
function sourcesHtml(card: CardView, records: SourceRecordRow[], sourceMap: Map<string, SourceRowView>): string {
  if (records.length === 0) return '';
  const items = records
    .map((record) => {
      const sourceName = recordSourceName(record, sourceMap) ?? record.source_id;
      const title = record.title ? clipWords(record.title, 140) : sourceName;
      const meta = `<span class="src-meta">${escapeHtml(sourceName)}<span class="sep">·</span><time datetime="${escapeHtml(isoOrEmpty(record.published_at))}">${escapeHtml(formatDate(record.published_at))}</time></span>`;
      const body = record.url
        ? `<a href="${escapeHtml(record.url)}" target="_blank" rel="noopener noreferrer" data-out data-card-id="${card.id}"><span class="src-title">${escapeHtml(title)}</span>${meta}<span class="arrow" aria-hidden="true">↗</span></a>`
        : `<span class="src-nolink"><span class="src-title">${escapeHtml(title)}</span>${meta}</span>`;
      return `<li>${body}</li>`;
    })
    .join('');
  return `<section class="sources-block" aria-labelledby="sources-${card.id}"><h2 class="label-title" id="sources-${card.id}">${records.length} nguồn</h2><ol class="sources-list">${items}</ol></section>`;
}

function nextReadsHtml(cards: CardView[]): string {
  if (cards.length === 0) return '';
  const items = cards
    .map(
      (card) => `<li>
  <a class="next-read" href="/news/${card.id}" data-open-card="${card.id}">
    <span class="tile-meta"><span class="dot ${laneClass(card.lane)}" aria-hidden="true"></span>${escapeHtml(laneLabel(card.lane))}<span class="sep">·</span>${escapeHtml(card.sourceName)}<span class="sep">·</span><time datetime="${escapeHtml(isoOrEmpty(card.sourceDate))}">${escapeHtml(formatDate(card.sourceDate))}</time></span>
    <span class="next-title">${escapeHtml(card.headline_vi ?? 'Không có tiêu đề')}</span>
    ${card.entityName ? `<span class="next-entity">${escapeHtml(card.entityName)}</span>` : ''}
  </a>
</li>`,
    )
    .join('');
  return `<section class="next-block" aria-labelledby="next-reads"><h2 class="label-title" id="next-reads">Đọc tiếp</h2><ul class="next-list">${items}</ul></section>`;
}

interface DetailInput {
  card: CardView;
  records: SourceRecordRow[];
  next: CardView[];
  sourceMap: Map<string, SourceRowView>;
  subscribeRef: string | null;
  /** Câu nối cá nhân; null = không hiện (khách / chưa khai hồ sơ / tin không chạm). */
  personal: PersonalClauseView | null;
}

/** Phần thân một tin dạng bài, dùng chung cho trang `/news` và ngăn chi tiết (`?partial=1`). */
function keyPointsHtml(card: CardView): string {
  if (card.keyPoints.length === 0) return '';
  const items = card.keyPoints
    .map((point) => {
      const evidence = point.spans
        .map((span) => {
          const meta = [span.sourceName, span.date ? formatDate(span.date) : null]
            .filter((part): part is string => Boolean(part))
            .map((part) => escapeHtml(part))
            .join('<span class="sep">·</span>');
          const link = span.url
            ? ` <a class="kp-link" href="${escapeHtml(span.url)}" target="_blank" rel="noopener noreferrer" data-out data-card-id="${card.id}">↗</a>`
            : '';
          return `<blockquote class="kp-quote">“${escapeHtml(span.evidence)}”</blockquote><p class="kp-source">${meta}${link}</p>`;
        })
        .join('');
      return `<li><span class="kp-text">${escapeHtml(point.text)}</span><details class="kp-evidence"><summary>Đoạn nguồn</summary><div class="kp-evidence-body">${evidence}</div></details></li>`;
    })
    .join('');
  return `<section class="key-points" aria-labelledby="key-points-${card.id}"><h2 class="label-title" id="key-points-${card.id}">Ý chính</h2><ul class="key-points-list">${items}</ul></section>`;
}

/**
 * Câu nối cá nhân, đọc liền sau Nhận định; đây là chỗ duy nhất được xưng "bạn".
 * Không nhãn, không khối riêng (DESIGN.md nguyên tắc 4: cá nhân hoá nằm trong chữ).
 */
function personalClauseHtml(card: CardView, personal: PersonalClauseView | null): string {
  if (!personal) return '';
  const pending = personal.clause === null;
  const text = pending ? '' : escapeHtml(personal.clause ?? '');
  return `<p class="personal-clause${pending ? ' personal-clause-pending' : ''}" data-personal-clause data-card-id="${card.id}"${pending ? ' data-personal-clause-pending hidden' : ''}><span class="personal-clause-text">${text}</span> <a class="personal-clause-edit" href="/profile">Sửa hồ sơ</a></p>`;
}

function detailArticle(input: DetailInput, titleId: string): string {
  const { card } = input;
  const body = card.body_vi ? `<p class="summary dek">${escapeHtml(card.body_vi)}</p>` : '';
  const keyPoints = keyPointsHtml(card);
  const insight = card.consequence_vi
    ? `<section class="insight-box" aria-label="Nhận định"><p class="label-title" aria-hidden="true">Nhận định</p><p class="insight">${escapeHtml(card.consequence_vi)}</p>${personalClauseHtml(card, input.personal)}</section>`
    : '';
  const quote = card.sourceQuote
    ? `<blockquote>“${escapeHtml(clipWords(card.sourceQuote, 300))}”<cite>Trích ${escapeHtml(card.sourceName)}</cite></blockquote>`
    : '';
  return `<article class="detail-card article" data-card-item="${card.id}">
${metaHtml(card)}
<h1 id="${titleId}">${escapeHtml(card.headline_vi ?? 'Không có tiêu đề')}</h1>
${body}
${entityRowHtml(card)}
${keyPoints}
${insight}
${quote}
${sourcesHtml(card, input.records, input.sourceMap)}
${subscribeFormHtml({ ref: input.subscribeRef })}
${actionsHtml(card)}
</article>
${nextReadsHtml(input.next)}`;
}

function detailContent(input: DetailInput): string {
  return `<main class="wrap detail" data-page="card" data-card="${input.card.id}">
${detailArticle(input, 'card-title')}
</main>`;
}

/**
 * Mảnh HTML cho ngăn chi tiết (DESIGN.md §6.8): không `<main>`, không khung trang.
 * Mọi chữ đã qua `escapeHtml`; trình duyệt vẫn lọc `<script>` trước khi chèn.
 */
function detailFragment(input: DetailInput): string {
  const { card } = input;
  return `<div class="detail drawer-detail" data-card="${card.id}" data-title="${escapeHtml(card.headline_vi ?? 'Tin')}">
${detailArticle(input, 'drawer-title')}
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
  /** Mã giới thiệu cố định của người đã đăng nhập (việc 7). */
  shareRef?: string | null;
  /** Người đã đăng nhập: có hồ sơ thì trang có câu nối cá nhân (việc 3). */
  readerId?: string | null;
}

/**
 * GET `/news/<card>`:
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
  const readerProfile = options.readerId ? loadReaderProfile(db, options.readerId) : null;
  const personalized = readerProfile !== null && !profileIsEmpty(readerProfile);
  // Mảnh cho ngăn chi tiết: không cache (Biên tập có thể Gỡ bất cứ lúc nào), không index.
  const partial = url.searchParams.get('partial') === '1';
  const security: Record<string, string> = partial
    ? { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' }
    : signed || personalized
      ? { 'referrer-policy': 'no-referrer', 'cache-control': 'private, no-store' }
      : { 'cache-control': 'public, max-age=30, s-maxage=30' };
  const page = (title: string, content: string, fragment: string, noindex: boolean): string =>
    partial ? fragment : docShell({ title, noindex, content, shareRef: options.shareRef });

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

  const refParam = url.searchParams.get('ref') ?? '';
  const input: DetailInput = {
    card,
    records: cardRecords(db, card),
    next: nextReads(snapshot, card),
    sourceMap: snapshot.sourceMap,
    subscribeRef: REF_PATTERN.test(refParam) ? refParam : null,
    personal:
      personalized && readerProfile
        ? personalClauseViewForProfile(db, personalProfileOf(readerProfile), card.id)
        : null,
  };
  if (partial) return htmlResponse(detailFragment(input), 200, security);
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
    content: detailContent(input),
    shareRef: options.shareRef,
  });
  return htmlResponse(html, 200, security);
}
