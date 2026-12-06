import { getDb } from '../../../db/server.ts';
import { handleSearch } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Ô tìm ⌘K: tin còn công khai khớp câu tìm. */
export function GET(request: Request): Response {
  return handleSearch(getDb(), request);
}
