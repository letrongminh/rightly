import { getDb } from '../../../../db/server.ts';
import { handleProfileCompanies } from '../../../../reader/profile-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Tìm công ty cho ô "công ty quan tâm" của hồ sơ người đọc. */
export function GET(request: Request): Response {
  return handleProfileCompanies(getDb(), request);
}
