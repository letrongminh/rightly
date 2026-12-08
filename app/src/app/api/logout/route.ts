import { getDb } from '../../../db/server.ts';
import { handleLogout } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function POST(request: Request): Response {
  return handleLogout(getDb(), request);
}
