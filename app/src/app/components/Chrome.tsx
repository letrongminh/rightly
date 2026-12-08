import type { ReactNode } from 'react';
import { cookies } from 'next/headers.js';
import { getDb } from '../../db/server.ts';
import { SESSION_COOKIE, demoLoginEnabled, readerOfSession } from '../../reader/session.ts';
import type { SessionReader } from '../../reader/session.ts';
import { bottomNavHtml, cookieBannerHtml, footerHtml, headerHtml } from '../../reader/chrome.ts';
import { shareRefForReader } from '../../readers/share.ts';

/**
 * Khung dùng chung của app đọc (DESIGN v0.5 §6.4): đầu trang + thanh mục, thanh mục đáy,
 * chân trang, banner cookie (D8). HTML lấy từ `reader/chrome.ts` (chung với route handler `/news`);
 * `display: contents` để `<header>` vẫn dính đầu trang như con trực tiếp của `<body>`.
 */

/** Người đọc của phiên hiện tại (cookie `rightly_session`), hay null nếu là khách. */
export async function currentReader(): Promise<SessionReader | null> {
  const store = await cookies();
  return readerOfSession(getDb(), store.get(SESSION_COOKIE)?.value, new Date());
}

export async function currentReaderName(): Promise<string | null> {
  const reader = await currentReader();
  return reader ? reader.displayName : null;
}

function Slot({ html }: { html: string }) {
  // rightly-ui.js sửa khung (aria-current, nút tài khoản, băng cookie) trước khi React hydrate:
  // React không được vá lại chỗ này, chỉ bỏ cảnh báo lệch.
  return <div className="chrome-slot" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />;
}

export async function SiteHeader(): Promise<ReactNode> {
  return <Slot html={headerHtml(await currentReaderName())} />;
}

/**
 * Mã giới thiệu cố định của người đã đăng nhập, đặt ở `<head>` để
 * `/rightly-ui.js` gắn `?ref=` vào link Chia sẻ (việc 7). Khách không có thẻ này.
 */
export async function ShareRefMeta(): Promise<ReactNode> {
  const reader = await currentReader();
  if (!reader) return null;
  return <meta name="rightly-share-ref" content={shareRefForReader(reader.id)} />;
}

export function BottomNav(): ReactNode {
  return <Slot html={bottomNavHtml()} />;
}

export function SiteFooter(): ReactNode {
  return <Slot html={footerHtml(demoLoginEnabled() && Boolean(process.env.RIGHTLY_PROTOTYPE_FILE))} />;
}

export function CookieBanner(): ReactNode {
  return <Slot html={cookieBannerHtml()} />;
}
