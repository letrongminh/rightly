import { getDb } from '../../../db/server.ts';
import { handlePersonalClausePost } from '../../../reader/personal-clause-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Viết nền câu nối cá nhân cho một tin (planning/tin-noi-ve-minh.md việc 3).
 * Cùng kiểm phiên / CSRF với `/api/follow`; chỉ người đã khai hồ sơ mới có.
 */
export function POST(request: Request): Promise<Response> {
  return handlePersonalClausePost(getDb(), request);
}
