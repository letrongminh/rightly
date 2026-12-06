import type { Metadata } from 'next';
import { getDb } from '../db/server.ts';
import { Item } from './components/Item.tsx';
import { latestClosedIssue, loadSnapshot, recentClosedIssues } from '../reader/data.ts';
import type { CardView } from '../reader/data.ts';
import { LANE_LABELS, LANE_ORDER, formatDate, laneClass, laneLabel, tagLabel } from '../reader/format.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'RIGHTLY Radar' },
};

const DAY_MS = 24 * 60 * 60 * 1000;
const PER_LANE = 3;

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
    older = [...all.filter((card) => !used.has(card.id))].sort(byDateDesc);
  }

  const laneCounts = countBy(all, (card) => card.lane);
  const topicCounts = new Map<string, number>();
  for (const card of all) {
    for (const tag of card.tags) topicCounts.set(tag, (topicCounts.get(tag) ?? 0) + 1);
  }
  const topicLatest = new Map<string, string>();
  for (const card of all) {
    for (const tag of card.tags) {
      const at = card.sourceDate ?? card.published_at ?? '';
      if (at > (topicLatest.get(tag) ?? '')) topicLatest.set(tag, at);
    }
  }
  const topics = [...topicCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const now = Date.now();
  const fresh = all.filter((card) => {
    const at = card.published_at ? Date.parse(card.published_at) : Number.NaN;
    return Number.isFinite(at) && now - at <= DAY_MS;
  }).length;
  const issueCount = (lead ? 1 : 0) + items.length;
  const laneGroups = LANE_ORDER.map((laneId) => ({
    laneId,
    total: laneCounts.get(laneId) ?? 0,
    cards: older.filter((card) => card.lane === laneId).slice(0, PER_LANE),
  })).filter((group) => group.total > 0);
  const recent = recentClosedIssues(db, 5);

  const hasAnything = all.length > 0;
  const filterLabel = activeLane
    ? `làn ${laneLabel(activeLane)}`
    : activeTopic
      ? `chủ đề ${tagLabel(activeTopic)}`
      : null;

  const dateLabel = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  const topicStrip = topics.length > 0 ? (
    <section className="topic-strip" aria-labelledby="topics">
      <h2 className="section-title" id="topics">
        Chủ đề đang nóng
      </h2>
      <p className="section-note">RIGHTLY gom theo nội dung, không theo tên công ty.</p>
      <div className="topic-row" role="list">
        {topics.slice(0, 8).map(([tag, count]) => (
          <a key={tag} className="topic-card" role="listitem" href={`/?topic=${encodeURIComponent(tag)}`}>
            <span className="topic-name">{tagLabel(tag)}</span>
            <span className="topic-sub">
              {count} tin · mới nhất {formatDate(topicLatest.get(tag) ?? null)}
            </span>
          </a>
        ))}
      </div>
    </section>
  ) : null;

  return (
    <div className="wrap wide radar-grid">
      {/* data-page/data-issue phải nằm trên <main>: beacon đọc `main[data-page]` (rightly-ui.js). */}
      <main className="radar-main" data-page="radar" data-issue={latest?.issue_no ?? undefined}>
        <p className="screen-label">Radar · {dateLabel}</p>
        {!filterLabel && hasAnything ? (
          <>
            <h1 className="market-title">Thị trường đang có gì?</h1>
            <p className="market-state">
              {latest ? `${issueCount} tin trong Số ${latest.issue_no}` : `${issueCount} tin nổi bật`}
              {fresh > 0 ? ` · ${fresh} tin mới trong 24 giờ` : ''}
              {` · ${all.length} tin trên Radar`}
            </p>
          </>
        ) : (
          <h1 className="sr-only">Radar</h1>
        )}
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
        ) : filterLabel ? (
          <div className="feed cards">
            {lead ? <Item card={lead} lead framed /> : null}
            {[...items, ...older].map((card) => (
              <Item key={card.id} card={card} framed />
            ))}
          </div>
        ) : (
          <>
            <div className="feed cards">
              {lead ? <Item card={lead} lead framed /> : null}
              {items.map((card) => (
                <Item key={card.id} card={card} framed />
              ))}
            </div>

            {topicStrip ? <div className="rail-dup">{topicStrip}</div> : null}

            {laneGroups.map((group) =>
              group.cards.length > 0 ? (
                <section key={group.laneId} className="lane-section" aria-labelledby={`lane-${group.laneId}`}>
                  <div className="section-head">
                    <h2 className="section-title" id={`lane-${group.laneId}`}>
                      <span className={`dot ${laneClass(group.laneId)}`} aria-hidden="true" />
                      {LANE_LABELS[group.laneId]}
                    </h2>
                    <a className="see-all" href={`/?lane=${group.laneId}`}>
                      Xem tất cả {group.total} tin <span aria-hidden="true">›</span>
                    </a>
                  </div>
                  <div className="feed cards">
                    {group.cards.map((card) => (
                      <Item key={card.id} card={card} framed />
                    ))}
                  </div>
                </section>
              ) : null,
            )}
            <p className="lane-empty">
              <span className="dot lane-demand" aria-hidden="true" />
              {LANE_LABELS.demand}: chưa có nguồn cho làn này
            </p>
          </>
        )}
      </main>

      <aside className="rail" aria-label="Cột phụ">
        {recent.length > 0 ? (
          <section className="rail-box" aria-labelledby="recent-issues">
            <h2 id="recent-issues">Số gần đây</h2>
            <ul>
              {recent.map((issue) => (
                <li key={issue.issue_no}>
                  <a href={`/b/${issue.issue_no}`}>
                    <span className="rail-title">
                      Số {issue.issue_no} · {formatDate(issue.closed_at)}
                    </span>
                    {issue.intro_vi ? <span className="rail-sub">{issue.intro_vi}</span> : null}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {topics.length > 0 ? (
          <section className="rail-box" aria-labelledby="rail-topics">
            <h2 id="rail-topics">Chủ đề đang nóng</h2>
            <ul>
              {topics.slice(0, 6).map(([tag, count]) => (
                <li key={tag}>
                  <a href={`/?topic=${encodeURIComponent(tag)}`}>
                    <span className="rail-title">{tagLabel(tag)}</span>
                    <span className="rail-sub">
                      {count} tin · mới nhất {formatDate(topicLatest.get(tag) ?? null)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
