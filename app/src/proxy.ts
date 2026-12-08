import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server.js';

/**
 * Khoá mật khẩu cho bản demo trên máy chủ (CPO 05/12/2026: "demo có mật khẩu").
 *
 * - `RIGHTLY_DEMO_PASSWORD` có giá trị → mọi trang và API đòi HTTP Basic
 *   (tên `rightly`), trả `X-Robots-Tag: noindex` để máy tìm kiếm không lập chỉ mục.
 * - `RIGHTLY_DEMO_PUBLIC=1` (coi mọi nguồn là công khai) mà KHÔNG có mật khẩu thì
 *   chỉ phục vụ localhost; truy cập từ ngoài nhận 503. Cờ công khai từng nguồn
 *   (D11, điều #8) vẫn do người bật; bản demo không được lộ ra ngoài khi chưa khoá.
 */
const USER = 'rightly';

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function isLocalHost(request: NextRequest): boolean {
  const host = (request.headers.get('host') ?? '').replace(/:\d+$/u, '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/**
 * Bản `.md` cho agent của trang Công ty và trang Nhu cầu: `/companies/<mã>.md`,
 * `/companies/<mã>?format=md`, `/demand/<id>.md`, `/demand/<id>?format=md`
 * chuyển sang route handler Markdown (tránh trùng `page.tsx` với `route.ts`
 * trong cùng thư mục).
 */
function passOrRewrite(request: NextRequest): NextResponse {
  const url = new URL(request.url);
  const dotted = url.pathname.match(/^\/companies\/([^/]+)\.md$/);
  if (dotted) {
    const target = new URL(`/api/company-md/${dotted[1]}`, url.origin);
    target.search = url.search;
    return NextResponse.rewrite(target);
  }
  if (/^\/companies\/[^/]+$/.test(url.pathname) && url.searchParams.get('format') === 'md') {
    const id = url.pathname.split('/').pop() ?? '';
    const target = new URL(`/api/company-md/${id}`, url.origin);
    const search = new URLSearchParams(url.search);
    search.delete('format');
    target.search = search.toString();
    return NextResponse.rewrite(target);
  }
  const demandDotted = url.pathname.match(/^\/demand\/([^/]+)\.md$/);
  if (demandDotted) {
    const target = new URL(`/api/demand-md/${demandDotted[1]}`, url.origin);
    target.search = url.search;
    return NextResponse.rewrite(target);
  }
  if (/^\/demand\/[^/]+$/.test(url.pathname) && url.searchParams.get('format') === 'md') {
    const id = url.pathname.split('/').pop() ?? '';
    const target = new URL(`/api/demand-md/${id}`, url.origin);
    const search = new URLSearchParams(url.search);
    search.delete('format');
    target.search = search.toString();
    return NextResponse.rewrite(target);
  }
  return NextResponse.next();
}

export function proxy(request: NextRequest): NextResponse {
  const password = process.env.RIGHTLY_DEMO_PASSWORD ?? '';
  if (password.length === 0) {
    if (process.env.RIGHTLY_DEMO_PUBLIC === '1' && !isLocalHost(request)) {
      return new NextResponse('Bản demo chưa đặt mật khẩu: chỉ mở trên localhost.', { status: 503 });
    }
    return passOrRewrite(request);
  }
  const header = request.headers.get('authorization') ?? '';
  if (header.startsWith('Basic ')) {
    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const separator = decoded.indexOf(':');
    const user = separator >= 0 ? decoded.slice(0, separator) : '';
    const given = separator >= 0 ? decoded.slice(separator + 1) : '';
    if (safeEqual(user, USER) && safeEqual(given, password)) {
      const response = passOrRewrite(request);
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }
  }
  return new NextResponse('Cần đăng nhập để xem bản demo RIGHTLY.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="RIGHTLY demo", charset="UTF-8"',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export const config = {
  // Mọi đường dẫn trừ tài nguyên tĩnh đã băm của Next.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
