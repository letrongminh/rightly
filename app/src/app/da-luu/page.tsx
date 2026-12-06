import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { Item } from '../components/Item.tsx';
import { loadSnapshot } from '../../reader/data.ts';
import { parseSavedIds } from '../../reader/saved.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tin đã lưu',
  robots: { index: false, follow: false },
};

/**
 * `/da-luu` (kien-truc/09 §8, CPO 06/12/2026): danh sách Lưu nằm trong trình duyệt
 * (`rightly-saved-v1`); /rightly-ui.js mở trang này kèm `?ids=`. Máy chủ chỉ dựng các tin
 * còn công khai (D11, chưa Gỡ) theo đúng thứ tự đã lưu; tin đã gỡ thì đếm và báo.
 */
export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ids = parseSavedIds((await searchParams).ids);
  const snapshot = loadSnapshot(getDb());
  const byId = new Map(snapshot.visible.map((card) => [card.id, card]));
  const cards = ids.map((id) => byId.get(id)).filter((card) => card !== undefined);
  const missing = ids.length - cards.length;

  return (
    <main className="wrap" data-page="saved">
      <div className="page-head">
        <h1>Tin đã lưu</h1>
        <p className="sub">Lưu trong trình duyệt này, không gửi về máy chủ.</p>
      </div>
      {cards.length > 0 ? (
        <div className="feed cards" style={{ marginTop: 16 }}>
          {cards.map((card) => (
            <Item key={card.id} card={card} framed />
          ))}
        </div>
      ) : (
        <div className="empty" data-saved-empty>
          <p>Chưa có tin nào được lưu. Bấm "Lưu" dưới một tin để đọc lại sau.</p>
          <a href="/">Về Radar →</a>
        </div>
      )}
      {missing > 0 ? (
        <p className="removed-note">{missing} tin đã lưu không còn trên Radar (đã gỡ hoặc nguồn tạm ẩn).</p>
      ) : null}
    </main>
  );
}
