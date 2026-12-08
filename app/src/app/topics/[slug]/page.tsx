import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDb } from '../../../db/server.ts';
import { TileGrid } from '../../components/Item.tsx';
import { ActivityChart, CompanyCell } from '../../components/Browse.tsx';
import { loadSnapshot } from '../../../reader/data.ts';
import { byLatest, cardDate, companyIndex, laneCounts, monthlyActivity, worthCounts } from '../../../reader/browse.ts';
import { formatDate, laneClass, tagLabel } from '../../../reader/format.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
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
  const { slug: nhan } = await params;
  return { title: tagLabel(decode(nhan)) };
}

/** `/topics/<nhãn>` (DESIGN v0.5 §6.10): số thật, HOẠT ĐỘNG, CÔNG TY HÀNG ĐẦU, lưới tin. Không có tin → 404. */
export default async function TopicPage({ params, searchParams }: Props) {
  const { slug: nhan } = await params;
  const query = await searchParams;
  const tag = decode(nhan);
  const db = getDb();
  const snapshot = loadSnapshot(db);
  const cards = snapshot.visible.filter((card) => card.tags.includes(tag)).sort(byLatest);
  if (!tag || cards.length === 0) notFound();

  const now = new Date();
  const label = tagLabel(tag);
  const lanes = laneCounts(cards);
  const laneParam = typeof query.lane === 'string' ? query.lane : null;
  const activeLane = lanes.some((lane) => lane.lane === laneParam) ? laneParam : null;
  const shown = activeLane ? cards.filter((card) => card.lane === activeLane) : cards;
  const companies = companyIndex(cards, now).slice(0, 8);
  const dates = cards.map(cardDate).filter(Boolean).sort();
  const base = `/topics/${encodeURIComponent(tag)}`;

  return (
    <main className="wrap wide" data-page="topic">
      <p className="crumbs">
        <a href="/topics">Chủ đề</a> <span aria-hidden="true">/</span> {label}
      </p>
      <header className="page-hero topic-hero">
        <div className="profile-text">
          <h1 className="display">{label}</h1>
          <p className="hero-stats">
            <span>{cards.length} tin</span>
            <span>{companies.length} công ty</span>
            <span>mới nhất {formatDate(dates[dates.length - 1])}</span>
            <a href={`/?topic=${encodeURIComponent(tag)}`}>Lọc Radar theo chủ đề này →</a>
          </p>
        </div>
        <button
          className="btn watch-btn"
          type="button"
          data-watch-topic
          data-topic-slug={tag}
          data-topic-name={label}
          aria-pressed="false"
        >
          Theo dõi
        </button>
      </header>

      <div className="profile-panels">
        <ActivityChart bars={monthlyActivity(cards, now)} label={`Số tin chủ đề ${label} theo tháng`} />
        <section className="panel" aria-labelledby="top-companies">
          <h2 className="panel-title" id="top-companies">
            Công ty hàng đầu
          </h2>
          {companies.length > 0 ? (
            <div className="cell-list">
              {companies.map((company) => (
                <CompanyCell key={company.id} company={company} />
              ))}
            </div>
          ) : (
            <p className="note">Chưa có công ty.</p>
          )}
        </section>
      </div>

      <nav className="tabs section-tabs" aria-label="Lọc theo làn">
        <a href={base} aria-current={activeLane ? undefined : 'page'}>
          Tất cả <span className="n">{cards.length}</span>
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
    </main>
  );
}
