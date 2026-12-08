import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDb } from '../../../db/server.ts';
import { TileGrid } from '../../components/Item.tsx';
import { ActivityChart, CompanyCell } from '../../components/Browse.tsx';
import { loadSnapshot } from '../../../reader/data.ts';
import {
  ENTITY_KIND_LABELS,
  byLatest,
  cardDate,
  entityInfo,
  laneCounts,
  monthlyActivity,
  relatedCompanies,
  topicsOf,
  worthCounts,
} from '../../../reader/browse.ts';
import { avatarTone, entityInitials, formatDate, laneClass } from '../../../reader/format.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function decode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: ma } = await params;
  const info = entityInfo(getDb(), decode(ma));
  return { title: info ? info.name : 'Không tìm thấy công ty' };
}

/**
 * `/companies/<mã>` (DESIGN v0.5 §6.10): giới thiệu bằng số thật, Theo dõi, HOẠT ĐỘNG theo tháng,
 * CHỦ ĐỀ, CÔNG TY LIÊN QUAN, lưới tin có tab theo làn. Không có tin công khai → 404.
 */
export default async function CompanyPage({ params, searchParams }: Props) {
  const { id: ma } = await params;
  const query = await searchParams;
  const id = decode(ma);
  const db = getDb();
  const info = entityInfo(db, id);
  if (!info) notFound();
  const snapshot = loadSnapshot(db);
  const own = snapshot.visible.filter((card) => card.entity_id === id).sort(byLatest);
  if (own.length === 0) notFound();

  const now = new Date();
  const lanes = laneCounts(own);
  const laneParam = typeof query.lane === 'string' ? query.lane : null;
  const activeLane = lanes.some((lane) => lane.lane === laneParam) ? laneParam : null;
  const shown = activeLane ? own.filter((card) => card.lane === activeLane) : own;
  const dates = own.map(cardDate).filter(Boolean).sort();
  const topics = topicsOf(own);
  const related = relatedCompanies(snapshot.visible, id);
  const base = `/companies/${encodeURIComponent(id)}`;

  return (
    <main className="wrap wide" data-page="company">
      <p className="crumbs">
        <a href="/companies">Công ty</a> <span aria-hidden="true">/</span> {info.name}
      </p>
      <header className="profile-head">
        <span className={`avatar xl av-${avatarTone(id)}`} aria-hidden="true">
          {entityInitials(info.name)}
        </span>
        <div className="profile-text">
          <h1 className="display">{info.name}</h1>
          <p className="hero-stats">
            <span>{ENTITY_KIND_LABELS[info.kind] ?? info.kind}</span>
            {info.domain ? (
              <a href={`https://${info.domain}`} target="_blank" rel="noopener noreferrer">
                {info.domain} ↗
              </a>
            ) : null}
            <span>{own.length} tin trên Radar</span>
            <span>
              {dates.length > 1 && dates[0] !== dates[dates.length - 1]
                ? `${formatDate(dates[0])} → ${formatDate(dates[dates.length - 1])}`
                : `ngày ${formatDate(dates[0])}`}
            </span>
          </p>
        </div>
        <button
          className="btn watch-btn"
          type="button"
          data-watch
          data-entity-id={id}
          data-entity-name={info.name}
          aria-pressed="false"
        >
          Theo dõi
        </button>
      </header>

      <div className="profile-panels">
        <ActivityChart bars={monthlyActivity(own, now)} label={`Số tin về ${info.name} theo tháng`} />
        <section className="panel" aria-labelledby="topics">
          <h2 className="panel-title" id="topics">
            Chủ đề
          </h2>
          {topics.length > 0 ? (
            <div className="chips">
              {topics.map((topic) => (
                <a key={topic.tag} className="chip" href={`/topics/${encodeURIComponent(topic.tag)}`}>
                  {topic.label} <span className="n">{topic.count}</span>
                </a>
              ))}
            </div>
          ) : (
            <p className="note">Chưa gắn chủ đề.</p>
          )}
        </section>
      </div>

      <nav className="tabs section-tabs" aria-label="Lọc theo làn">
        <a href={base} aria-current={activeLane ? undefined : 'page'}>
          Tất cả <span className="n">{own.length}</span>
        </a>
        {lanes.map((lane) => (
          <a
            key={lane.lane}
            href={`${base}?lane=${encodeURIComponent(lane.lane)}`}
            aria-current={activeLane === lane.lane ? 'page' : undefined}
          >
            <span className={`dot ${laneClass(lane.lane)}`} aria-hidden="true" />
            {lane.label} <span className="n">{lane.count}</span>
          </a>
        ))}
      </nav>
      <TileGrid cards={shown} worth={worthCounts(db)} />

      {related.length > 0 ? (
        <section className="related-block" aria-labelledby="related">
          <h2 className="panel-title" id="related">
            Công ty liên quan <span className="panel-sub">cùng chủ đề</span>
          </h2>
          <div className="cell-grid">
            {related.map((company) => (
              <CompanyCell key={company.id} company={company} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
