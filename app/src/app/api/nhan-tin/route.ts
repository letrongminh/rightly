import { getDb } from '../../../db/server.ts';
import { handleSubscribe, handleSubscribeState } from '../../../reader/subscribe.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Form "Nhận tin mỗi ngày": POST nhận form thường hoặc fetch JSON. */
export function POST(request: Request): Promise<Response> {
  return handleSubscribe(getDb(), request);
}

/** Trình duyệt này đã đăng ký chưa (theo cookie rightly_sub httpOnly). */
export function GET(request: Request): Response {
  return handleSubscribeState(getDb(), request);
}
