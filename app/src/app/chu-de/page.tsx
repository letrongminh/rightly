import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { TopicCell } from '../components/Browse.tsx';
import { loadSnapshot } from '../../reader/data.ts';
import { topicIndex } from '../../reader/browse.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Chủ đề' };

/** `/chu-de` (DESIGN v0.5 §6.10): mọi chủ đề có tin công khai. */
export default function TopicsPage() {
  const topics = topicIndex(loadSnapshot(getDb()).visible, new Date());
  return (
    <main className="wrap wide" data-page="topics">
      <header className="page-hero">
        <p className="eyebrow">Chủ đề</p>
        <h1 className="display">Thị trường đang nói về gì?</h1>
        <p className="hero-stats">
          <span>{topics.length} chủ đề</span>
          <span>RIGHTLY gom theo nội dung, không theo tên công ty</span>
        </p>
      </header>
      {topics.length === 0 ? (
        <div className="empty">
          <p>Chưa có chủ đề nào có tin công khai.</p>
          <a href="/">Về Radar →</a>
        </div>
      ) : (
        <div className="cell-grid">
          {topics.map((topic) => (
            <TopicCell key={topic.id} id={topic.id} label={topic.label} count={topic.count} latest={topic.latest} />
          ))}
        </div>
      )}
    </main>
  );
}
