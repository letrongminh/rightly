import type { ReactNode } from 'react';
import { cookies } from 'next/headers.js';
import { getDb } from '../../db/server.ts';
import { SESSION_COOKIE, demoLoginEnabled, readerOfSession } from '../../reader/session.ts';
import type { SessionReader } from '../../reader/session.ts';
import { bottomNavHtml, cookieBannerHtml, footerHtml, headerHtml } from '../../reader/chrome.ts';

/**
 * Khung dùng chung của app đọc (DESIGN v0.5 §6.4): đầu trang + thanh mục, thanh mục đáy,
 * chân trang, banner cookie (D8). HTML lấy từ `reader/chrome.ts` (chung với route handler `/t`);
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
  return <div className="chrome-slot" dangerouslySetInnerHTML={{ __html: html }} />;
}

export async function SiteHeader(): Promise<ReactNode> {
  return <Slot html={headerHtml(await currentReaderName())} />;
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
