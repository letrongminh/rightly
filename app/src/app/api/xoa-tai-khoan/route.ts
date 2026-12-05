import { getDb } from '../../../db/server.ts';
import { handleAccountDelete } from '../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Xoá tài khoản người đọc và dữ liệu gắn với tài khoản (prd/06 điều #4). */
export function POST(request: Request): Response {
  return handleAccountDelete(getDb(), request);
}
