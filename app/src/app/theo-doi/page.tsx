import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { Item } from '../components/Item.tsx';
import { currentReader } from '../components/Chrome.tsx';
import { loadSnapshot } from '../../reader/data.ts';
import { markWatchSeen, watchGroups, watchSeenAt } from '../../reader/library.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Theo dõi',
  robots: { index: false, follow: false },
};

/**
 * `/theo-doi` (kien-truc/09 §8.5, CPO 06/12/2026): các công ty người đọc bấm "Theo dõi",
 * mỗi công ty 3 tin mới nhất còn công khai, đếm tin mới từ lần mở trước. Báo chỉ trong app.
 * Mở trang này là đã xem: cập nhật `watch_seen` sau khi đếm.
 */
export default async function WatchPage() {
  const reader = await currentReader();
  if (!reader) {
    return (
      <main className="wrap" data-page="watch">
        <div className="page-head">
          <h1>Theo dõi</h1>
        </div>
        <div className="empty">
          <p>Đăng nhập để theo dõi công ty: tin mới về công ty đó sẽ gom ở đây.</p>
          <a href="/dang-nhap?next=/theo-doi">Đăng nhập →</a>
        </div>
      </main>
    );
  }
  const db = getDb();
  const seenAt = watchSeenAt(db, reader.id);
  const groups = watchGroups(db, reader.id, loadSnapshot(db), seenAt);
  markWatchSeen(db, reader.id, new Date());
  const fresh = groups.reduce((sum, group) => sum + group.fresh, 0);

  return (
    <main className="wrap" data-page="watch">
      <div className="page-head">
        <h1>Theo dõi</h1>
        <p className="sub">
          {groups.length === 0
            ? 'Chưa theo dõi công ty nào.'
            : `${groups.length} công ty${fresh > 0 ? ` · ${fresh} tin mới từ lần xem trước` : ''}`}
        </p>
      </div>
      {groups.length === 0 ? (
        <div className="empty">
          <p>Bấm "Theo dõi" dưới một tin để gom tin mới về công ty đó vào đây.</p>
          <a href="/">Về Radar →</a>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.entityId} className="lane-section" aria-labelledby={`w-${group.entityId}`}>
            <div className="section-head">
              <h2 className="section-title" id={`w-${group.entityId}`}>
                {group.name}
                {group.fresh > 0 ? <span className="fresh-count">{group.fresh} mới</span> : null}
              </h2>
              <button
                className="act watch-btn"
                type="button"
                data-watch
                data-entity-id={group.entityId}
                data-entity-name={group.name}
                aria-pressed="true"
              >
                Đang theo dõi
              </button>
            </div>
            {group.cards.length > 0 ? (
              <div className="feed cards">
                {group.cards.map((card) => (
                  <Item key={card.id} card={card} framed />
                ))}
              </div>
            ) : (
              <p className="note">Chưa có tin công khai nào về công ty này.</p>
            )}
          </section>
        ))
      )}
    </main>
  );
}
