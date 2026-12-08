import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { permanentRedirect } from 'next/navigation.js';
import { getDb } from '../../../db/server.ts';
import { TileGrid } from '../../components/Item.tsx';
import { ActivityChart, CompanyCell } from '../../components/Browse.tsx';
import { loadSnapshot } from '../../../reader/data.ts';
import {
  ENTITY_KIND_LABELS,
  byLatest,
  cardDate,
  cardsInMonth,
  entityInfo,
  isValidMonth,
  laneCounts,
  monthlyActivity,
  relatedCompanies,
  sortByWorth,
  topicsOf,
  worthCounts,
} from '../../../reader/browse.ts';
import { avatarTone, entityInitials, formatDate, laneClass } from '../../../reader/format.ts';
import { loadCompanyProfile } from '../../../company/describe.ts';
import { descendantProductIds, productChildren } from '../../../company/lineage.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const LINK_LABELS: Record<'web' | 'github' | 'x', string> = {
  web: 'Web',
  github: 'GitHub',
  x: 'X',
};

function decode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
}

function first(value: string | string[] | undefined): string | null {
  return typeof value === 'string' ? value : Array.isArray(value) ? (value[0] ?? null) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: ma } = await params;
  const info = entityInfo(getDb(), decode(ma));
  return { title: info ? info.name : 'Không tìm thấy công ty' };
}

/**
 * `/companies/<mã>` (DESIGN v0.5 §6.10, planning/doc-nhu-san-pham-tin-ai.md việc 7):
 * giới thiệu có nguồn (mỗi câu một link), link web/GitHub/X có thật, lọc theo tháng,
 * sắp xếp Mới nhất / Đáng đọc, HOẠT ĐỘNG, CHỦ ĐỀ, tin của công ty. Không có tin → 404.
 * Bản `.md` ở `/companies/<mã>.md` và `?format=md`.
 */
export default async function CompanyPage({ params, searchParams }: Props) {
  const { id: ma } = await params;
  const query = await searchParams;
  const id = decode(ma);
  const db = getDb();
  const info = entityInfo(db, id);
  if (!info) notFound();
  // Trang sản phẩm đã gộp → 308 về công ty mẹ (địa chỉ cũ vẫn dùng được).
  if (info.parent_id !== null) permanentRedirect(`/companies/${encodeURIComponent(info.parent_id)}`);

  const snapshot = loadSnapshot(db);
  const products = productChildren(db, id);
  // Tin của công ty gồm tin của mọi sản phẩm con (sau khi gộp, tin đã nằm ở công ty).
  const ownIds = new Set([id, ...descendantProductIds(db, id)]);
  const own = snapshot.visible.filter((card) => ownIds.has(card.entity_id)).sort(byLatest);
  if (own.length === 0) notFound();

  const now = new Date();
  const lanes = laneCounts(own);
  const laneParam = first(query.lane);
  const activeLane = lanes.some((lane) => lane.lane === laneParam) ? laneParam : null;
  const monthParam = first(query.month);
  const activeMonth = isValidMonth(monthParam) ? monthParam : null;
  const sortParam = first(query.sort);
  const byWorth = sortParam === 'worth';
  const profile = loadCompanyProfile(db, id);
  const links =
    profile && profile.links.length > 0
      ? profile.links
      : info.domain
        ? [{ kind: 'web' as const, url: `https://${info.domain}` }]
        : [];
  const months = monthlyActivity(own, now).filter((bar) => bar.count > 0);
  const worth = worthCounts(db);

  const base = `/companies/${encodeURIComponent(id)}`;
  const href = (next: { month?: string | null; lane?: string | null; sort?: string | null }): string => {
    const params = new URLSearchParams();
    if (next.month) params.set('month', next.month);
    if (next.lane) params.set('lane', next.lane);
    if (next.sort) params.set('sort', next.sort);
    const search = params.toString();
    return search ? `${base}?${search}` : base;
  };

  const inMonth = activeMonth ? cardsInMonth(own, activeMonth) : own;
  const inLane = activeLane ? inMonth.filter((card) => card.lane === activeLane) : inMonth;
  const shown = byWorth ? sortByWorth(inLane, worth) : inLane;
  const dates = own.map(cardDate).filter(Boolean).sort();
  const topics = topicsOf(own);
  const related = relatedCompanies(snapshot.visible, id);
  const sentences = profile?.sentences ?? [];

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
          <p className="hero-stats company-links">
            <span>{ENTITY_KIND_LABELS[info.kind] ?? info.kind}</span>
            {links.map((link) => (
              <a
                key={`${link.kind}:${link.url}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {LINK_LABELS[link.kind]} ↗
              </a>
            ))}
            <span>{own.length} tin trên Radar</span>
            <span>
              {dates.length > 1 && dates[0] !== dates[dates.length - 1]
                ? `${formatDate(dates[0])} → ${formatDate(dates[dates.length - 1])}`
                : `ngày ${formatDate(dates[0])}`}
            </span>
            <a href={`${base}.md`} rel="alternate" type="text/markdown">
              .md cho agent
            </a>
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

      <section className="company-about" aria-labelledby="about">
        <h2 className="panel-title" id="about">
          Giới thiệu <span className="panel-sub">mỗi câu có nguồn</span>
        </h2>
        {sentences.length > 0 ? (
          <p className="company-desc">
            {sentences.map((sentence, index) => (
              <span key={`${sentence.url}:${index}`}>
                {sentence.text}{' '}
                <a
                  className="src"
                  href={sentence.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Mở trang nguồn của câu này"
                >
                  nguồn
                </a>
                {index < sentences.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
        ) : (
          <p className="note">Đang thu thập thêm nguồn cho phần giới thiệu.</p>
        )}
        {sentences.length > 0 && sentences.length < 5 ? (
          <p className="note">
            Mới có {sentences.length} câu đạt kiểm nguồn. Đang thu thập thêm nguồn.
          </p>
        ) : null}
      </section>

      {products.length > 0 ? (
        <section className="panel company-products" aria-labelledby="products">
          <h2 className="panel-title" id="products">
            Sản phẩm <span className="panel-sub">tin trên Radar</span>
          </h2>
          <div className="chips">
            {products.map((product) => (
              <span key={product.id} className="chip" title={product.evidence ?? product.rule ?? ''}>
                {product.name} <span className="n">{product.cards}</span>
              </span>
            ))}
          </div>
        </section>
      ) : null}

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

      {months.length > 1 ? (
        <nav className="chips month-strip" aria-label="Lọc tin theo tháng">
          <a
            className="chip"
            href={href({ lane: activeLane, sort: byWorth ? 'worth' : null })}
            aria-current={activeMonth ? undefined : 'page'}
          >
            Tất cả <span className="n">{own.length}</span>
          </a>
          {months.map((bar) => (
            <a
              key={bar.month}
              className="chip"
              href={href({ month: bar.month, lane: activeLane, sort: byWorth ? 'worth' : null })}
              aria-current={activeMonth === bar.month ? 'page' : undefined}
              title={bar.month}
            >
              {bar.label} <span className="n">{bar.count}</span>
            </a>
          ))}
        </nav>
      ) : null}

      <nav className="tabs section-tabs" aria-label="Lọc và sắp xếp tin">
        <a
          href={href({ month: activeMonth })}
          aria-current={!activeLane && !byWorth ? 'page' : undefined}
        >
          Tất cả <span className="n">{inMonth.length}</span>
        </a>
        {lanes.map((lane) => (
          <a
            key={lane.lane}
            href={href({
              month: activeMonth,
              lane: lane.lane,
              sort: byWorth ? 'worth' : null,
            })}
            aria-current={activeLane === lane.lane ? 'page' : undefined}
          >
            <span className={`dot ${laneClass(lane.lane)}`} aria-hidden="true" />
            {lane.label} <span className="n">{lane.count}</span>
          </a>
        ))}
        <a
          href={href({
            month: activeMonth,
            lane: activeLane,
            sort: byWorth ? null : 'worth',
          })}
          aria-current={byWorth ? 'page' : undefined}
        >
          Đáng đọc
        </a>
      </nav>
      {shown.length > 0 ? (
        <TileGrid cards={shown} worth={worth} />
      ) : (
        <p className="note">Không có tin nào trong bộ lọc này.</p>
      )}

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
