import { getDb } from '../../../../db/server.ts';
import { renderDemandMarkdown } from '../../../../demand/markdown.ts';
import { loadDemandDetail } from '../../../../demand/page-data.ts';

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
 * `/demand/<id>.md` và `/demand/<id>?format=md` (proxy chuyển sang đây):
 * bản Markdown của trang cụm nhu cầu cho agent. Cụm đã gộp → 308 sang bản
 * `.md` của cụm còn sống; mã lạ → 404.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id: raw } = await context.params;
  const view = loadDemandDetail(getDb(), decode(raw ?? ''));
  if (view.status === 'not-found') return new Response('Không tìm thấy nhu cầu.', { status: 404 });
  if (view.status === 'redirect') {
    return new Response(null, {
      status: 308,
      headers: {
        location: `${view.to}.md`,
        'cache-control': 'no-store',
      },
    });
  }
  const markdown = renderDemandMarkdown({
    cluster: view.cluster,
    sourceNames: view.sourceNames,
    cardLinks: view.cardLinks,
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
