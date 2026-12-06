import { getDb } from '../../../db/server.ts';
import { handleSavedPost } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Lưu / bỏ Lưu, hay gộp danh sách lưu trong trình duyệt vào tài khoản (kien-truc/09 §8.5). */
export function POST(request: Request): Promise<Response> {
  return handleSavedPost(getDb(), request);
}
