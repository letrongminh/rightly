import type { Db } from '../db/connect.ts';
import { readerOfSession, sameOrigin, SESSION_COOKIE } from './session.ts';
import { cookieOf } from './session-http.ts';
import {
  SEGMENT_OPTIONS,
  loadReaderProfile,
  saveReaderProfile,
  searchProfileCompanies,
} from './profile.ts';
import type { ProfileInput } from './profile.ts';

/**
 * HTTP cho hộp hồ sơ người đọc: `/api/profile` (GET/POST) và
 * `/api/profile/companies?q=` (GET). Cùng luật phiên và chống gửi chéo trang
 * với `/api/follow` (session-http.ts): POST đòi Origin cùng host khi có Origin.
 */

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function redirect(location: string): Response {
  return new Response(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store' },
  });
}

function splitList(raw: unknown): string[] {
  return String(raw ?? '')
    .split(/[,\n;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function handleProfileGet(db: Db, request: Request, now = new Date()): Response {
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ error: 'login' }, 401);
  return json({
    signedIn: true,
    profile: loadReaderProfile(db, reader.id),
    segment_options: SEGMENT_OPTIONS,
  });
}

/**
 * POST `/api/profile`: JSON `{product, segments, companies}` (mã công ty) hoặc form
 * thường (ô `product`, nhiều ô `segments`, `segments_extra`, nhiều ô `companies`,
 * `company_add`). Form xong quay về `/profile?saved=1`.
 */
export async function handleProfilePost(db: Db, request: Request, now = new Date()): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ error: 'login' }, 401);
  const type = (request.headers.get('content-type') ?? '').toLowerCase();
  let input: ProfileInput | null = null;
  let formPost = false;

  if (type.includes('application/json')) {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'json' }, 400);
    }
    const row = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const segments = Array.isArray(row.segments)
      ? row.segments.filter((item): item is string => typeof item === 'string')
      : splitList(row.segments);
    const companies = Array.isArray(row.companies)
      ? row.companies.filter((item): item is string => typeof item === 'string')
      : splitList(row.companies);
    input = {
      product: typeof row.product === 'string' ? row.product : '',
      segments,
      companies,
    };
  } else {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return json({ error: 'form' }, 400);
    }
    formPost = true;
    input = {
      product: String(form.get('product') ?? ''),
      segments: [
        ...form.getAll('segments').map((value) => String(value)),
        ...splitList(form.get('segments_extra')),
      ],
      companies: [
        ...form.getAll('companies').map((value) => String(value)),
        ...splitList(form.get('company_add')),
      ],
    };
  }

  const saved = saveReaderProfile(db, reader.id, input, now);
  if (formPost) return redirect('/profile?saved=1');
  return json({
    ok: true,
    profile: saved.profile,
    filled: { product: saved.product, segments: saved.segments, companies: saved.companies },
  });
}

/** GET `/api/profile/companies?q=` — tìm công ty có tin công khai để thêm vào hồ sơ. */
export function handleProfileCompanies(db: Db, request: Request, now = new Date()): Response {
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ error: 'login' }, 401);
  const q = new URL(request.url).searchParams.get('q') ?? '';
  return json({ q: q.slice(0, 80), companies: searchProfileCompanies(db, q) });
}
