import { getDb } from '../../../db/server.ts';
import { handleWatchPost } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Theo dõi / bỏ theo dõi một công ty (kien-truc/09 §8.5). */
export function POST(request: Request): Promise<Response> {
  return handleWatchPost(getDb(), request);
}
