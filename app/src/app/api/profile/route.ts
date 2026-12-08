import { getDb } from '../../../db/server.ts';
import { handleProfileGet, handleProfilePost } from '../../../reader/profile-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Hồ sơ người đọc: đọc và ghi (planning/tin-noi-ve-minh.md việc 2). */
export function GET(request: Request): Response {
  return handleProfileGet(getDb(), request);
}

export function POST(request: Request): Promise<Response> {
  return handleProfilePost(getDb(), request);
}
