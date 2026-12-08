import { getDb } from '../../../db/server.ts';
import { handleCancelGet, handleCancelPost } from '../../../reader/subscribe.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET chỉ hiện nút xác nhận; POST mới xoá dòng đăng ký. */
export function GET(request: Request): Response {
  return handleCancelGet(getDb(), request);
}

export function POST(request: Request): Promise<Response> {
  return handleCancelPost(getDb(), request);
}
