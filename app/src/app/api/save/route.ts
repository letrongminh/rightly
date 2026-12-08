import { getDb } from '../../../db/server.ts';
import { handleSavedPost } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Lưu / bỏ Lưu, hay gộp danh sách lưu trong trình duyệt vào tài khoản (DESIGN.md §6.9). */
export function POST(request: Request): Promise<Response> {
  return handleSavedPost(getDb(), request);
}
