import { getDb } from '../../../db/server.ts';
import { handleCardRequest } from '../../../reader/card-page.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * `/t/<card>` là route handler (không phải page) để trả đúng 410 khi tin bị Gỡ:
 * `notFound()` của Next chỉ có 404/401/403. HTML dùng chung `/rightly.css`,
 * `/rightly-ui.js` với các trang App Router.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ card: string }> },
): Promise<Response> {
  const { card } = await context.params;
  return handleCardRequest(getDb(), request.url, card);
}

export function HEAD(): Response {
  return new Response(null, { status: 405, headers: { allow: 'GET' } });
}
