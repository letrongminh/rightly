import { getDb } from '../../../../db/server.ts';
import { loadSnapshot } from '../../../../reader/data.ts';
import { byLatest, entityInfo } from '../../../../reader/browse.ts';
import { loadCompanyProfile } from '../../../../company/describe.ts';
import { renderCompanyMarkdown } from '../../../../company/markdown.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function decode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
}

/**
 * `/companies/<id>.md` và `/companies/<id>?format=md` (proxy chuyển sang đây):
 * bản Markdown của trang Công ty cho agent. Không có tin công khai → 404 như trang.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id: raw } = await context.params;
  const id = decode(raw ?? '');
  const db = getDb();
  const info = entityInfo(db, id);
  if (!info) return new Response('Không tìm thấy công ty.', { status: 404 });
  // Bản .md của sản phẩm đã gộp dùng công ty mẹ: 308 sang địa chỉ mới.
  if (info.parent_id !== null) {
    return new Response(null, {
      status: 308,
      headers: { location: `/companies/${encodeURIComponent(info.parent_id)}.md`, 'cache-control': 'no-store' },
    });
  }
  const cards = loadSnapshot(db)
    .visible.filter((card) => card.entity_id === id)
    .sort(byLatest);
  if (cards.length === 0) return new Response('Không có tin công khai về công ty này.', { status: 404 });
  const profile = loadCompanyProfile(db, id);
  const markdown = renderCompanyMarkdown({
    id: info.id,
    name: info.name,
    links: profile?.links ?? (info.domain ? [{ kind: 'web', url: `https://${info.domain}` }] : []),
    profile,
    cards,
    generatedAt: new Date(),
  });
  return new Response(markdown, {
    status: 200,
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'private, no-store',
      'x-robots-tag': 'noindex',
    },
  });
}
