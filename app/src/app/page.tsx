import type { Metadata } from 'next';
import { getDb } from '../db/server.ts';
import { Item } from './components/Item.tsx';
import { latestClosedIssue, loadSnapshot } from '../reader/data.ts';
import type { CardView } from '../reader/data.ts';
import { LANE_LABELS, LANE_ORDER, laneClass, laneLabel, tagLabel } from '../reader/format.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'RIGHTLY Radar' },
};

interface RadarQuery {
  lane?: string;
  topic?: string;
}

function readParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') return value[0].trim();
  return null;
}

function countBy<T>(items: T[], keyOf: (item: T) => string | null): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = keyOf(item);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function byDateDesc(a: CardView, b: CardView): number {
  return String(b.published_at ?? '').localeCompare(String(a.published_at ?? '')) || b.id - a.id;
}

/** Radar `/` — tin chính trước, tin của số gần nhất, rồi chip làn/chủ đề, rồi tin trước. */
export default async function RadarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const lane = readParam(query.lane);
  const topic = readParam(query.topic);
  const activeLane = lane && (LANE_ORDER as readonly string[]).includes(lane) ? lane : null;
  const activeTopic = topic;

  const db = getDb();
  const snapshot = loadSnapshot(db);
  const latest = latestClosedIssue(db);
  const all = snapshot.visible;

  let lead: CardView | null = null;
  let items: CardView[] = [];
  let older: CardView[] = [];
  let filteredEmpty = false;

  if (activeLane || activeTopic) {
    const base = all.filter((card) => {
      if (activeLane && card.lane !== activeLane) return false;
      if (activeTopic && !card.tags.includes(activeTopic)) return false;
      return true;
    });
    lead = base[0] ?? null;
    items = base.slice(1, 9);
    older = [...base.slice(9)].sort(byDateDesc);
    filteredEmpty = base.length === 0;
  } else {
    lead = all[0] ?? null;
    if (latest) {
      const byId = new Map(all.map((card) => [card.id, card]));
      const issueRows = db
        .prepare(
          `SELECT card_id FROM issue_card WHERE issue_no = ? ORDER BY position ASC, card_id ASC`,
        )
        .all(latest.issue_no) as Array<{ card_id: number }>;
      items = issueRows
        .map((row) => byId.get(row.card_id))
        .filter((card): card is CardView => card !== undefined && card.id !== lead?.id);
    } else {
      items = all.slice(1, 9);
    }
    const used = new Set([lead?.id, ...items.map((card) => card.id)]);
    older = [...all.filter((card) => !used.has(card.id))].sort(byDateDesc).slice(0, 12);
  }

  const laneCounts = countBy(all, (card) => card.lane);
  const topicCounts = new Map<string, number>();
  for (const card of all) {
    for (const tag of card.tags) topicCounts.set(tag, (topicCounts.get(tag) ?? 0) + 1);
  }
  const topics = [...topicCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const hasAnything = all.length > 0;
  const filterLabel = activeLane
    ? `làn ${laneLabel(activeLane)}`
    : activeTopic
      ? `chủ đề ${tagLabel(activeTopic)}`
      : null;

  return (
    <main className="wrap" data-page="radar" data-issue={latest?.issue_no ?? undefined}>
      <h1 className="screen-label">
        Radar ·{' '}
        {new Intl.DateTimeFormat('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          weekday: 'long',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }).format(new Date())}
      </h1>
      {filterLabel ? (
        <div className="filter-status">
          <span>Đang xem {filterLabel}</span>
          <a href="/">Bỏ lọc</a>
        </div>
      ) : null}

      {!hasAnything ? (
        snapshot.hidden.length > 0 ? (
          <p className="note">Tin đang chờ duyệt hiển thị công khai theo nguồn</p>
        ) : (
          <div className="empty">
            <p>Chưa có tin mới hôm nay.{latest ? ` Số gần nhất: Số ${latest.issue_no}.` : ''}</p>
            {latest ? <a href={`/b/${latest.issue_no}`}>Đọc số {latest.issue_no} →</a> : null}
          </div>
        )
      ) : filteredEmpty ? (
        <div className="empty">
          <p>Chưa có tin cho {filterLabel}.</p>
          <a href="/">Bỏ lọc, xem Radar →</a>
        </div>
      ) : (
        <>
          <div className="feed">
            {lead ? <Item card={lead} lead /> : null}
            {items.map((card) => (
              <Item key={card.id} card={card} />
            ))}
          </div>

          <div className="filters" aria-label="Lọc tin">
            <h2 id="lanes">Làn</h2>
            <div className="chips" role="list" aria-labelledby="lanes">
              {LANE_ORDER.filter((laneId) => (laneCounts.get(laneId) ?? 0) > 0).map((laneId) => (
                <a
                  key={laneId}
                  className="chip"
                  role="listitem"
                  href={`/?lane=${laneId}`}
                  aria-current={activeLane === laneId ? 'true' : undefined}
                >
                  <span className={`dot ${laneClass(laneId)}`} aria-hidden="true" />
                  {LANE_LABELS[laneId]}
                  <span className="n">{laneCounts.get(laneId) ?? 0} tin</span>
                </a>
              ))}
            </div>
            <p className="lane-empty">
              <span className="dot lane-demand" aria-hidden="true" />
              {LANE_LABELS.demand} — Chưa có nguồn cho làn này
            </p>

            {topics.length > 0 ? (
              <>
                <h2 id="topics">Chủ đề</h2>
                <div className="chips" role="list" aria-labelledby="topics">
                  {topics.map(([tag, count]) => (
                    <a
                      key={tag}
                      className="chip"
                      role="listitem"
                      href={`/?topic=${encodeURIComponent(tag)}`}
                      aria-current={activeTopic === tag ? 'true' : undefined}
                    >
                      {tagLabel(tag)}
                      <span className="n">{count} tin</span>
                    </a>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          {older.length > 0 ? (
            <section aria-labelledby="older">
              <h2 className="section-title" id="older">
                Tin trước
              </h2>
              <div className="feed">
                {older.map((card) => (
                  <Item key={card.id} card={card} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
