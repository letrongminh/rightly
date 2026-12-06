import { readFileSync } from 'node:fs';
import { demoLoginEnabled } from '../../reader/session.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * `/prototype` — bản prototype đầy đủ (`prototype/rightly.html`: Radar, Cơ hội,
 * Hỏi RIGHTLY, Theo dõi…) cho team xem trên bản demo (CPO 06/12/2026).
 * Chỉ mở khi bản demo có mật khẩu (`RIGHTLY_DEMO_PASSWORD`, proxy đã đòi Basic Auth)
 * và có đường dẫn tệp `RIGHTLY_PROTOTYPE_FILE`; thiếu một trong hai thì 404,
 * nên bản thật không bao giờ phục vụ prototype.
 */
export function GET(): Response {
  const file = process.env.RIGHTLY_PROTOTYPE_FILE ?? '';
  if (!demoLoginEnabled() || file.length === 0) return new Response('Không tìm thấy', { status: 404 });
  let html: string;
  try {
    html = readFileSync(file, 'utf8');
  } catch {
    return new Response('Không tìm thấy', { status: 404 });
  }
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}
