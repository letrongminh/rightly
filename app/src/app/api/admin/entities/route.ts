import { handleAdminEntities } from '../../../../admin/http.ts';
import { getDb } from '../../../../db/server.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST tách một sản phẩm khỏi công ty mẹ dưới `/admin`. Người khác nhận 404. */
export function POST(request: Request): Promise<Response> | Response {
  return handleAdminEntities(getDb(), request);
}

export function GET(): Response {
  return new Response('Không tìm thấy trang.', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
