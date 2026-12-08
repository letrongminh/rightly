import { getDb } from '../../../db/server.ts';
import { handleCardRequest } from '../../../reader/card-page.ts';
import { SESSION_COOKIE, readerOfSession } from '../../../reader/session.ts';
import { cookieOf } from '../../../reader/session-http.ts';
import { shareRefForReader } from '../../../readers/share.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * `/news/<card>` là route handler (không phải page) để trả đúng 410 khi tin bị Gỡ:
 * `notFound()` của Next chỉ có 404/401/403. HTML dùng chung `/rightly.css`,
 * `/rightly-ui.js` với các trang App Router. Người đã đăng nhập nhận mã giới
 * thiệu cố định của mình để nút Chia sẻ gắn `?ref=` (việc 7).
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id: card } = await context.params;
  const db = getDb();
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), new Date());
  return handleCardRequest(db, request.url, card, {
    shareRef: reader ? shareRefForReader(reader.id) : null,
    readerId: reader?.id ?? null,
  });
}

export function HEAD(): Response {
  return new Response(null, { status: 405, headers: { allow: 'GET' } });
}
