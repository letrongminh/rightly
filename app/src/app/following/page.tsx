import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { Item } from '../components/Item.tsx';
import { currentReader } from '../components/Chrome.tsx';
import { loadSnapshot } from '../../reader/data.ts';
import { markWatchSeen, watchGroups, watchSeenAt } from '../../reader/library.ts';
import { loadReaderProfile, profileIsEmpty } from '../../reader/profile.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Theo dõi',
  robots: { index: false, follow: false },
};

/**
 * `/following` (DESIGN.md §6.9, CPO 06/12/2026): các công ty người đọc bấm "Theo dõi",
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
          <p>Đăng nhập để theo dõi công ty và chủ đề: tin mới sẽ gom ở đây.</p>
          <a href="/login?next=/following">Đăng nhập →</a>
        </div>
      </main>
    );
  }
  const db = getDb();
  const seenAt = watchSeenAt(db, reader.id);
  const groups = watchGroups(db, reader.id, loadSnapshot(db), seenAt);
  const profileEmpty = profileIsEmpty(loadReaderProfile(db, reader.id));
  markWatchSeen(db, reader.id, new Date());
  const fresh = groups.reduce((sum, group) => sum + group.fresh, 0);
  const companies = groups.filter((group) => group.kind === 'company').length;
  const topics = groups.filter((group) => group.kind === 'topic').length;
  const summary = [companies > 0 ? `${companies} công ty` : '', topics > 0 ? `${topics} chủ đề` : '']
    .filter(Boolean)
    .join(' · ');

  return (
    <main className="wrap" data-page="watch">
      <div className="page-head">
        <h1>Theo dõi</h1>
        <p className="sub">
          {groups.length === 0
            ? 'Chưa theo dõi công ty hay chủ đề nào.'
            : `${summary}${fresh > 0 ? ` · ${fresh} tin mới từ lần xem trước` : ''}`}
        </p>
      </div>
      {profileEmpty ? (
        <p className="note profile-invite">
          Khai sản phẩm và nhóm khách để Radar chọn tin hợp hơn. <a href="/profile">Khai hồ sơ →</a>
        </p>
      ) : null}
      {groups.length === 0 ? (
        <div className="empty">
          <p>
            Bấm "Theo dõi" dưới một tin để gom tin mới về công ty đó, hay trên trang một chủ đề để gom tin
            mới của chủ đề vào đây.
          </p>
          <a href="/">Về Radar →</a>
        </div>
      ) : (
        groups.map((group) => (
          <section key={`${group.kind}-${group.id}`} className="lane-section" aria-labelledby={`w-${group.kind}-${group.id}`}>
            <div className="section-head">
              <h2 className="section-title" id={`w-${group.kind}-${group.id}`}>
                <a href={group.href}>{group.name}</a>
                {group.fresh > 0 ? <span className="fresh-count">{group.fresh} mới</span> : null}
              </h2>
              {group.kind === 'company' ? (
                <button
                  className="act watch-btn"
                  type="button"
                  data-watch
                  data-entity-id={group.id}
                  data-entity-name={group.name}
                  aria-pressed="true"
                >
                  Đang theo dõi
                </button>
              ) : (
                <button
                  className="act watch-btn"
                  type="button"
                  data-watch-topic
                  data-topic-slug={group.id}
                  data-topic-name={group.name}
                  aria-pressed="true"
                >
                  Đang theo dõi
                </button>
              )}
            </div>
            {group.cards.length > 0 ? (
              <div className="feed cards">
                {group.cards.map((card) => (
                  <Item key={card.id} card={card} framed />
                ))}
              </div>
            ) : (
              <p className="note">
                {group.kind === 'company'
                  ? 'Chưa có tin công khai nào về công ty này.'
                  : 'Chưa có tin công khai nào trong chủ đề này.'}
              </p>
            )}
          </section>
        ))
      )}
    </main>
  );
}
