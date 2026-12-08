import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { Item } from '../components/Item.tsx';
import { loadSnapshot } from '../../reader/data.ts';
import { MAX_QUERY_CHARS, searchVisible } from '../../reader/library.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tìm',
  robots: { index: false, follow: true },
};

/**
 * `/search?q=` — tìm tin trên Radar, dựng phía máy chủ (chạy cả khi không có JS).
 * Có JS thì ⌘K / Ctrl+K / nút tìm ở đầu trang mở ô tìm nổi gọi `/api/search`.
 * Chỉ trả tin còn công khai (D11), không bao giờ tin đã Gỡ.
 */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = (await searchParams).q;
  const query = String(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '')).slice(0, MAX_QUERY_CHARS);
  const db = getDb();
  const results = query.trim().length >= 2 ? searchVisible(db, loadSnapshot(db), query) : [];

  return (
    <main className="wrap" data-page="search">
      <div className="page-head">
        <h1>Tìm trên Radar</h1>
      </div>
      <form className="search-form" method="get" action="/search" role="search">
        <label className="sr-only" htmlFor="search-q">
          Tìm công ty, sản phẩm, chủ đề
        </label>
        <input
          id="search-q"
          className="search-input"
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Tìm công ty, sản phẩm, chủ đề…"
          maxLength={MAX_QUERY_CHARS}
          autoComplete="off"
        />
        <button className="btn primary" type="submit">
          Tìm
        </button>
      </form>
      {query.trim().length >= 2 ? (
        results.length > 0 ? (
          <>
            <p className="sub" style={{ margin: '12px 0' }}>
              {results.length} tin khớp “{query.trim()}”
            </p>
            <div className="feed cards">
              {results.map((card) => (
                <Item key={card.id} card={card} framed />
              ))}
            </div>
          </>
        ) : (
          <div className="empty">
            <p>Không có tin nào khớp “{query.trim()}”.</p>
            <a href="/">Về Radar →</a>
          </div>
        )
      ) : (
        <p className="note">Gõ ít nhất 2 ký tự.</p>
      )}
    </main>
  );
}
