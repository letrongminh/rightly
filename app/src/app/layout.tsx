import type { ReactNode } from 'react';

export const metadata = {
  title: 'RIGHTLY A0',
  description: 'Khung ứng dụng RIGHTLY lắt A0',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
