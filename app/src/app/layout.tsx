import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { BottomNav, CookieBanner, ShareRefMeta, SiteFooter, SiteHeader } from './components/Chrome.tsx';
import { THEME_INIT_SCRIPT } from '../reader/chrome.ts';

export const metadata: Metadata = {
  title: {
    default: 'RIGHTLY Radar',
    template: '%s · RIGHTLY Radar',
  },
  description:
    'Radar tin sản phẩm, đầu tư và sự kiện thị trường cho người làm AI và tự động hoá tại Việt Nam.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link rel="preload" href="/fonts/inter-400-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/fonts/fonts.css" />
        <link rel="stylesheet" href="/rightly.css" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <ShareRefMeta />
      </head>
      <body suppressHydrationWarning>
        <SiteHeader />
        {children}
        <SiteFooter />
        <BottomNav />
        <CookieBanner />
        <script src="/rightly-ui.js" defer />
      </body>
    </html>
  );
}
