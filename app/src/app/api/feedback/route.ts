import { getDb } from '../../../db/server.ts';
import { handleFeedbackPost, handleFeedbackState } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Trạng thái đăng nhập + phản hồi đã chọn (cho `/rightly-ui.js`). */
export function GET(request: Request): Response {
  return handleFeedbackState(getDb(), request);
}

/** Ghi "Đáng đọc" / "Không hợp" của người đã đăng nhập. */
export function POST(request: Request): Promise<Response> {
  return handleFeedbackPost(getDb(), request);
}
