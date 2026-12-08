import type { Metadata } from 'next';
import { getDb } from '../db/server.ts';
import { TileGrid } from './components/Item.tsx';
import { latestClosedIssue, loadSnapshot, issueBriefView } from '../reader/data.ts';
import { byLatest, cardDate, sortByWorth, topicIndex, worthCounts } from '../reader/browse.ts';
import { AI_NEWS_GROUP, isInGroup, splitByGroup } from '../reader/groups.ts';
import { LANE_LABELS, LANE_ORDER, formatDate, laneClass, laneLabel, tagLabel, vnIsoDay } from '../reader/format.ts';
import { subscribeFormHtml } from '../reader/subscribe-form.ts';
import { IssueBrief } from './components/IssueBrief.tsx';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'RIGHTLY Radar' },
};

const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 30;

function readParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') return value[0].trim();
  return null;
}

/** Đường dẫn Radar giữ các tham số đang chọn, đổi một vài tham số. */
function radarHref(current: Record<string, string | null>, change: Record<string, string | null>): string {
  const merged = { ...current, ...change };
  const params = new URLSearchParams();
  for (const key of ['tab', 'sort', 'lane', 'topic', 'view', 'page']) {
    const value = merged[key];
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/?${query}` : '/';
}

/**
 * Radar `/` (DESIGN v0.5 §6.5, học AlphaSignal): tiêu đề serif, dòng số thật,
 * tab MỚI NHẤT / ĐÁNG ĐỌC, hàng LỌC (làn, chủ đề), lưới thẻ hay danh sách, "Xem thêm".
 */
export default async function RadarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const lane = readParam(query.lane);
  const activeLane = lane && (LANE_ORDER as readonly string[]).includes(lane) ? lane : null;
  const activeTopic = readParam(query.topic);
  const aiNewsTab = readParam(query.tab) === 'ai-news';
  const sort = readParam(query.sort) === 'worth' ? 'worth' : null;
  const list = readParam(query.view) === 'list';
  const refParam = readParam(query.ref);
  const subscribeRef = refParam && /^[A-Za-z0-9_-]{4,32}$/.test(refParam) ? refParam : null;
  const pageNo = Math.max(1, Math.min(1000, Number.parseInt(readParam(query.page) ?? '1', 10) || 1));
  const current = {
    tab: aiNewsTab ? 'ai-news' : null,
    sort: sort,
    lane: activeLane,
    topic: activeTopic,
    view: list ? 'list' : null,
    page: null,
  };

  const db = getDb();
  const snapshot = loadSnapshot(db);
  const latest = latestClosedIssue(db);
  const all = snapshot.visible;
  const worth = worthCounts(db);
  const now = new Date();

  // AI News là nhóm nguồn riêng (`spec.group = "ai-news"`), không phải tín hiệu
  // thị trường: tab Mới nhất/Đáng đọc KHÔNG trộn tin AI News, tab AI News chỉ có
  // tin của nhóm này. Trang công ty/chủ đề/tìm kiếm vẫn thấy tin như thường.
  const split = splitByGroup(all, snapshot.sources, AI_NEWS_GROUP);
  const aiNewsAll = split.inGroup;
  const marketAll = split.outOfGroup;
  const pool = aiNewsTab ? aiNewsAll : marketAll;

  const filtered = pool.filter((card) => {
    if (activeLane && card.lane !== activeLane) return false;
    if (activeTopic && !card.tags.includes(activeTopic)) return false;
    return true;
  });
  const ordered = aiNewsTab
    ? [...filtered].sort(byLatest)
    : sort === 'worth'
      ? sortByWorth(filtered, worth)
      : [...filtered].sort(byLatest);
  const shown = ordered.slice(0, pageNo * PAGE_SIZE);
  const hasMore = ordered.length > shown.length;

  const fresh = all.filter((card) => {
    const at = Date.parse(cardDate(card));
    return Number.isFinite(at) && now.getTime() - at <= DAY_MS;
  }).length;
  const laneTotals = new Map<string, number>();
  for (const card of pool) if (card.lane) laneTotals.set(card.lane, (laneTotals.get(card.lane) ?? 0) + 1);
  const topics = topicIndex(pool, now);
  const filtering = Boolean(activeLane || activeTopic);

  const dateLabel = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(now);

  const subscribeSlot = (
    <div
      className="sub-slot"
      dangerouslySetInnerHTML={{ __html: subscribeFormHtml({ ref: subscribeRef }) }}
    />
  );

  // Khối "Số hôm nay" chỉ ở trang đầu, khi không lọc (planning mục 4).
  const brief =
    latest && pageNo === 1 && !activeLane && !activeTopic && !aiNewsTab
      ? issueBriefView(db, latest)
      : null;
  const briefSlot = brief ? <IssueBrief view={brief} today={vnIsoDay(now)} /> : null;

  // Lý do thật khi tab AI News trống — không bịa "chưa có tin" chung chung.
  const aiNewsHiddenCount = snapshot.hidden.filter((card) => isInGroup(card, split.groupSourceIds)).length;
  const aiNewsEmptyReason =
    split.groupSourceIds.size === 0
      ? 'Chưa có nguồn AI News nào đang bật hiển thị công khai.'
      : aiNewsHiddenCount > 0
        ? `${aiNewsHiddenCount} tin AI News đang bị ẩn theo điều kiện hiển thị công khai.`
        : 'Các nguồn AI News đã khai nhưng chưa có tin nào được duyệt và đăng.';

  return (
    <main className="wrap wide radar" data-page="radar" data-issue={latest?.issue_no ?? undefined}>
      <header className="page-hero">
        <p className="eyebrow">Radar · {dateLabel}</p>
        <h1 className="display">Thị trường đang có gì?</h1>
        {all.length > 0 ? (
          <p className="hero-stats">
            <span>{all.length} tin trên Radar</span>
            {fresh > 0 ? <span>{fresh} mới trong 24 giờ</span> : null}
            {latest ? (
              <a href={`/issues/${latest.issue_no}`}>
                Đọc Số {latest.issue_no} · {formatDate(latest.day_vn)} <span aria-hidden="true">→</span>
              </a>
            ) : null}
          </p>
        ) : null}
      </header>

      {all.length === 0 && !aiNewsTab ? (
        snapshot.hidden.length > 0 ? (
          <>
            <p className="note">Tin đang chờ duyệt hiển thị công khai theo nguồn</p>
            {briefSlot}
            {subscribeSlot}
          </>
        ) : (
          <>
            <div className="empty">
              <p>Chưa có tin mới hôm nay.{latest ? ` Số gần nhất: Số ${latest.issue_no}.` : ''}</p>
              {latest ? <a href={`/issues/${latest.issue_no}`}>Đọc số {latest.issue_no} →</a> : null}
            </div>
            {briefSlot}
            {subscribeSlot}
          </>
        )
      ) : (
        <>
          <div className="feed-bar">
            <nav className="tabs" aria-label="Sắp xếp">
              <a
                href={radarHref(current, { tab: null, sort: null, page: null })}
                aria-current={!sort && !aiNewsTab ? 'page' : undefined}
              >
                Mới nhất
              </a>
              <a
                href={radarHref(current, { tab: null, sort: 'worth', page: null })}
                aria-current={!aiNewsTab && sort ? 'page' : undefined}
              >
                Đáng đọc
              </a>
              <a
                href={radarHref(current, {
                  tab: 'ai-news',
                  sort: null,
                  lane: null,
                  topic: null,
                  page: null,
                })}
                aria-current={aiNewsTab ? 'page' : undefined}
              >
                AI News {aiNewsAll.length > 0 ? <span className="n">{aiNewsAll.length}</span> : null}
              </a>
            </nav>
            <div className="view-toggle" role="group" aria-label="Kiểu xem">
              <a href={radarHref(current, { view: null })} aria-current={list ? undefined : 'true'} aria-label="Xem dạng lưới">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="4" y="4" width="6.5" height="6.5" />
                  <rect x="13.5" y="4" width="6.5" height="6.5" />
                  <rect x="4" y="13.5" width="6.5" height="6.5" />
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" />
                </svg>
              </a>
              <a href={radarHref(current, { view: 'list' })} aria-current={list ? 'true' : undefined} aria-label="Xem dạng danh sách">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </a>
            </div>
          </div>

          {briefSlot}

          {subscribeSlot}

          {aiNewsTab ? null : (
            <div className="filter-row" aria-label="Lọc">
              <span className="filter-label">Lọc</span>
              {LANE_ORDER.filter((laneId) => (laneTotals.get(laneId) ?? 0) > 0).map((laneId) => (
                <a
                  key={laneId}
                  className="chip"
                  href={radarHref(current, { lane: activeLane === laneId ? null : laneId })}
                  aria-current={activeLane === laneId ? 'true' : undefined}
                >
                  <span className={`dot ${laneClass(laneId)}`} aria-hidden="true" />
                  {LANE_LABELS[laneId]} <span className="n">{laneTotals.get(laneId)}</span>
                </a>
              ))}
              {topics.length > 0 ? (
                <details className="chip-menu">
                  <summary className="chip" aria-current={activeTopic ? 'true' : undefined}>
                    {activeTopic ? tagLabel(activeTopic) : 'Chủ đề'} <span aria-hidden="true">▾</span>
                  </summary>
                  <div className="chip-menu-panel">
                    {topics.map((topic) => (
                      <a
                        key={topic.id}
                        href={radarHref(current, { topic: activeTopic === topic.id ? null : topic.id })}
                        aria-current={activeTopic === topic.id ? 'true' : undefined}
                      >
                        <span>{topic.label}</span>
                        <span className="n">{topic.count}</span>
                      </a>
                    ))}
                  </div>
                </details>
              ) : null}
              {filtering ? (
                <a className="clear-filter" href={radarHref(current, { lane: null, topic: null })}>
                  Bỏ lọc
                </a>
              ) : null}
            </div>
          )}

          {!aiNewsTab && filtering ? (
            <p className="filter-status" role="status">
              {ordered.length} tin
              {activeLane ? ` · làn ${laneLabel(activeLane)}` : ''}
              {activeTopic ? ` · chủ đề ${tagLabel(activeTopic)}` : ''}
            </p>
          ) : null}

          {ordered.length === 0 ? (
            aiNewsTab ? (
              <div className="empty">
                <p>Chưa có tin AI News.</p>
                <p className="note">{aiNewsEmptyReason}</p>
              </div>
            ) : (
              <div className="empty">
                <p>Chưa có tin cho bộ lọc này.</p>
                <a href="/">Bỏ lọc, xem Radar →</a>
              </div>
            )
          ) : (
            <TileGrid cards={shown} worth={worth} list={list} />
          )}

          {hasMore ? (
            <div className="more-row">
              <a className="btn" href={radarHref(current, { page: String(pageNo + 1) })}>
                Xem thêm {Math.min(PAGE_SIZE, ordered.length - shown.length)} tin
              </a>
            </div>
          ) : null}

          {!aiNewsTab && !filtering ? (
            <p className="lane-empty">
              <span className="dot lane-demand" aria-hidden="true" />
              {LANE_LABELS.demand}: chưa có nguồn cho làn này
            </p>
          ) : null}
        </>
      )}
    </main>
  );
}
