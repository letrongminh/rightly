import { getDb } from '../../../db/server.ts';
import { handleBeacon } from '../../../reader/beacon.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Beacon đo đọc: POST từ script sau khi trang hiện ≥ 5 giây; HEAD/bot bị bỏ. */
export async function POST(request: Request): Promise<Response> {
  return handleBeacon(getDb(), request);
}

export function HEAD(): Response {
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}
