import { getDb } from '../../../../db/server.ts';
import { handleDemoLogin } from '../../../../reader/session-http.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Vào bằng tài khoản demo (chỉ khi bản demo có mật khẩu; Google OAuth là B2b). */
export function POST(request: Request): Promise<Response> {
  return handleDemoLogin(getDb(), request);
}
