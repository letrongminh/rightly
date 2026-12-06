import type { ReactNode } from 'react';
import { cookies } from 'next/headers.js';
import { getDb } from '../../db/server.ts';
import { SESSION_COOKIE, demoLoginEnabled, readerOfSession } from '../../reader/session.ts';
import type { SessionReader } from '../../reader/session.ts';
import { entityInitials } from '../../reader/format.ts';

/**
 * Khung dùng chung của app đọc: đầu trang, chân trang, banner cookie (D8).
 * Tất cả dựng phía máy chủ; tương tác nằm ở `/rightly-ui.js`.
 */

const THEME_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
  </svg>
);

const SEARCH_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);

const SAVED_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
  </svg>
);

const WATCH_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);

/** Người đọc của phiên hiện tại (cookie `rightly_session`), hay null nếu là khách. */
export async function currentReader(): Promise<SessionReader | null> {
  const store = await cookies();
  return readerOfSession(getDb(), store.get(SESSION_COOKIE)?.value, new Date());
}

export async function currentReaderName(): Promise<string | null> {
  const reader = await currentReader();
  return reader ? reader.displayName : null;
}

export async function SiteHeader(): Promise<ReactNode> {
  const name = await currentReaderName();
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="wordmark" href="/">
          RIGHTLY
        </a>
        <div className="header-actions">
          {/* Không JS: link tới /tim. Có JS: ⌘K / Ctrl+K / bấm mở ô tìm nổi. */}
          <a className="icon-btn search-link" href="/tim" data-search-open aria-label="Tìm trên Radar (⌘K)">
            {SEARCH_ICON}
            <span className="kbd" aria-hidden="true">
              ⌘K
            </span>
          </a>
          {/* Hiện khi có tin đã lưu (/rightly-ui.js đặt số và đường dẫn). */}
          <a className="saved-link" href="/da-luu" data-saved-link hidden>
            {SAVED_ICON}
            <span className="label">Đã lưu</span> <span className="n" data-saved-count />
          </a>
          {/* Chỉ người đã đăng nhập; chấm khi có tin mới về công ty đang theo dõi. */}
          <a className="watch-link" href="/theo-doi" data-watch-link hidden={!name}>
            {WATCH_ICON}
            <span className="label">Theo dõi</span>
            <span className="new-dot" data-watch-dot hidden />
          </a>
          <button
            className="icon-btn"
            type="button"
            data-theme-toggle
            aria-label="Giao diện: Theo hệ thống"
          >
            {THEME_ICON}
          </button>
          <a className="login-link" href="/dang-nhap" data-account-link>
            {name ? (
              <>
                <span className="account-initials" aria-hidden="true">
                  {entityInitials(name)}
                </span>
                <span className="account-name">{name}</span>
              </>
            ) : (
              'Đăng nhập'
            )}
          </a>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter(): ReactNode {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <nav aria-label="Chân trang">
          <a href="/">Radar</a>
          <a href="/nguon">Nguồn</a>
          <a href="/chinh-sach">Chính sách riêng tư</a>
          {demoLoginEnabled() && process.env.RIGHTLY_PROTOTYPE_FILE ? (
            <a href="/prototype">Prototype đầy đủ</a>
          ) : null}
        </nav>
      </div>
    </footer>
  );
}

export function CookieBanner(): ReactNode {
  return (
    <section className="cookie" data-cookie-banner aria-label="Đồng ý cookie" hidden>
      <div className="cookie-inner">
        <p>
          RIGHTLY dùng cookie để đếm lượt đọc gộp. <a href="/chinh-sach">Chính sách riêng tư</a>.
        </p>
        <div className="cookie-actions">
          <button type="button" data-consent="yes">
            Đồng ý
          </button>
          <button type="button" data-consent="no">
            Không
          </button>
        </div>
      </div>
    </section>
  );
}

