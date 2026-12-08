import { entityInitials, escapeHtml } from './format.ts';

/**
 * Khung trang dùng chung (DESIGN v0.5 §6.4): đầu trang có thanh mục, thanh mục đáy trên điện thoại,
 * chân trang, banner cookie. MỘT nguồn HTML cho cả App Router (`Chrome.tsx`) và route handler `/news`.
 */

/** Chuỗi khởi động chạy trước khi vẽ: tối là mặc định, chỉ áp Sáng nếu người đọc đã chọn (DESIGN §3). */
export const THEME_INIT_SCRIPT =
  "(function(){try{if(localStorage.getItem('rightly-theme')==='light')document.documentElement.setAttribute('data-theme','light');}catch(e){}})();";

const svg = (body: string, width = '1.6') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  search: svg('<circle cx="11" cy="11" r="6.5"></circle><path d="M16 16l4.5 4.5"></path>'),
  saved: svg('<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"></path>'),
  watch: svg('<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"></path><circle cx="12" cy="12" r="2.8"></circle>'),
  theme: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"></path>'),
  radar: svg('<rect x="3.5" y="3.5" width="7" height="7"></rect><rect x="13.5" y="3.5" width="7" height="7"></rect><rect x="3.5" y="13.5" width="7" height="7"></rect><rect x="13.5" y="13.5" width="7" height="7"></rect>'),
  issue: svg('<path d="M4 5.5h16v13H4z"></path><path d="M4 6l8 6.5L20 6"></path>'),
  topic: svg('<path d="M5 9h14M5 15h14M10 4l-2 16M16 4l-2 16"></path>'),
  company: svg('<path d="M4 20.5V8l6-3v15.5M10 20.5h10V10l-10-2"></path><path d="M13.5 13h3M13.5 16.5h3"></path>'),
  demand: svg('<circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="3.5"></circle>'),
};

/** Các mục của thanh mục; `nav` là tiền tố đường dẫn để đánh dấu mục đang xem (rightly-ui.js). */
export const NAV_ITEMS = [
  { href: '/', nav: '/', label: 'Radar', icon: ICONS.radar },
  { href: '/demand', nav: '/demand', label: 'Nhu cầu', icon: ICONS.demand },
  { href: '/issues', nav: '/issues', label: 'Bản tin', icon: ICONS.issue },
  { href: '/topics', nav: '/topics', label: 'Chủ đề', icon: ICONS.topic },
  { href: '/companies', nav: '/companies', label: 'Công ty', icon: ICONS.company },
] as const;

export function headerHtml(name: string | null): string {
  const nav = NAV_ITEMS.map((item) => `<a href="${item.href}" data-nav="${item.nav}">${escapeHtml(item.label)}</a>`).join('');
  const account = name
    ? `<span class="account-initials" aria-hidden="true">${escapeHtml(entityInitials(name))}</span><span class="account-name">${escapeHtml(name)}</span>`
    : 'Đăng nhập';
  return `<header class="site-header">
  <div class="header-inner">
    <a class="wordmark" href="/">RIGHTLY</a>
    <nav class="top-nav" aria-label="Mục chính">${nav}</nav>
    <div class="header-actions">
      <a class="search-box" href="/search" data-search-open aria-label="Tìm trên Radar (⌘K)">${ICONS.search}<span class="search-hint">Tìm tin, công ty…</span><span class="kbd" aria-hidden="true">⌘K</span></a>
      <a class="saved-link" href="/saved" data-saved-link hidden>${ICONS.saved}<span class="label">Đã lưu</span> <span class="n" data-saved-count></span></a>
      <a class="watch-link" href="/following" data-watch-link${name ? '' : ' hidden'}>${ICONS.watch}<span class="label">Theo dõi</span><span class="new-dot" data-watch-dot hidden></span></a>
      <button class="icon-btn" type="button" data-theme-toggle aria-label="Đổi giao diện Sáng/Tối">${ICONS.theme}</button>
      <a class="login-link" href="/login" data-account-link>${account}</a>
    </div>
  </div>
</header>`;
}

/** Thanh mục đáy dưới 768 px (DESIGN v0.5 §6.4). */
export function bottomNavHtml(): string {
  const items = [
    ...NAV_ITEMS,
    { href: '/saved', nav: '/saved', label: 'Đã lưu', icon: ICONS.saved },
  ]
    .map((item) => `<a href="${item.href}" data-nav="${item.nav}">${item.icon}<span>${escapeHtml(item.label)}</span></a>`)
    .join('');
  return `<nav class="bottom-nav" aria-label="Mục chính (điện thoại)">${items}</nav>`;
}

export function footerHtml(showPrototype = false): string {
  return `<footer class="site-footer">
  <div class="wrap">
    <span class="footer-mark">RIGHTLY</span>
    <nav aria-label="Chân trang">
      <a href="/">Radar</a>
      <a href="/demand">Nhu cầu</a>
      <a href="/issues">Bản tin</a>
      <a href="/topics">Chủ đề</a>
      <a href="/companies">Công ty</a>
      <a href="/sources">Nguồn</a>
      <a href="/privacy">Chính sách riêng tư</a>${showPrototype ? '\n      <a href="/prototype">Prototype đầy đủ</a>' : ''}
    </nav>
  </div>
</footer>`;
}

export function cookieBannerHtml(): string {
  return `<section class="cookie" data-cookie-banner aria-label="Đồng ý cookie" hidden>
  <div class="cookie-inner">
    <p>RIGHTLY dùng cookie để đếm lượt xem và số ngày quay lại bằng một mã ẩn danh. <a href="/privacy">Chính sách riêng tư</a>.</p>
    <div class="cookie-actions">
      <button type="button" data-consent="yes">Đồng ý</button>
      <button type="button" data-consent="no">Không</button>
    </div>
  </div>
</section>`;
}
