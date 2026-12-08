import { getDb } from '../../../db/server.ts';
import { handleWatchPost } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Theo dõi / bỏ theo dõi một công ty (DESIGN.md §6.9). */
export function POST(request: Request): Promise<Response> {
  return handleWatchPost(getDb(), request);
}
