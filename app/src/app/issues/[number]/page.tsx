import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDb } from '../../../db/server.ts';
import { Item } from '../../components/Item.tsx';
import {
  buildCardViews,
  getClosedIssue,
  issueBriefView,
  issueCardRows,
  loadSnapshot,
  removedIssueCards,
} from '../../../reader/data.ts';
import type { CardView } from '../../../reader/data.ts';
import { LANE_LABELS, LANE_ORDER, formatVnDay, laneClass, laneLabel } from '../../../reader/format.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface IssuePageProps {
  params: Promise<{ number: string }>;
}

export async function generateMetadata({ params }: IssuePageProps): Promise<Metadata> {
  const { number: so } = await params;
  const issueNo = Number(so);
  if (!Number.isInteger(issueNo) || issueNo <= 0) return { title: 'Số không tồn tại' };
  return { title: `Số ${issueNo}` };
}

/** `/issues/<số>` — chỉ tồn tại từ lúc số chốt; chưa chốt/không có → 404 (kien-truc/06 §7). */
export default async function IssuePage({ params }: IssuePageProps) {
  const { number: so } = await params;
  const issueNo = Number(so);
  const db = getDb();
  const issue = getClosedIssue(db, issueNo);
  if (!issue) notFound();

  const brief = issueBriefView(db, issue);
  const opening = brief.opening;
  const claim = brief.title && brief.title.trim().length > 0 ? brief.title : null;

  const snapshot = loadSnapshot(db);
  const { cards } = buildCardViews(db, issueCardRows(db, issueNo), snapshot.sources);
  const visible = cards.filter((card) => snapshot.visible.some((item) => item.id === card.id));
  const removedCount = removedIssueCards(db, issueNo);

  const lead = [...visible].sort(
    (a, b) => (b.score ?? -1) - (a.score ?? -1) || String(b.published_at ?? '').localeCompare(String(a.published_at ?? '')),
  )[0] ?? null;
  const rest = visible.filter((card) => card.id !== lead?.id);

  const groups: Array<{ lane: string; cards: CardView[] }> = [];
  for (const laneId of LANE_ORDER) {
    const laneCards = rest.filter((card) => card.lane === laneId);
    if (laneCards.length > 0) groups.push({ lane: laneId, cards: laneCards });
  }
  const knownLanes = new Set<string>(LANE_ORDER);
  const otherCards = rest.filter((card) => !card.lane || !knownLanes.has(card.lane));
  if (otherCards.length > 0) groups.push({ lane: 'event', cards: otherCards });

  return (
    <main className="wrap" data-page="issue" data-issue={issueNo}>
      <div className="issue-head">
        <h1 className={claim ? 'issue-claim' : undefined}>
          {claim ?? `RIGHTLY Radar — Số ${issueNo}`}
        </h1>
        <span className="day">
          Số {issueNo} · {formatVnDay(issue.day_vn)}
        </span>
      </div>
      {opening.length > 0 ? (
        <p className="issue-opening">
          {opening.map((sentence, index) => (
            <span
              key={`${sentence.kind}-${index}`}
              className={sentence.kind === 'pattern' ? 'issue-pattern' : undefined}
            >
              {sentence.text}{' '}
            </span>
          ))}
        </p>
      ) : issue.intro_vi ? (
        <p className="issue-intro">{issue.intro_vi}</p>
      ) : null}

      {lead ? (
        <div className="feed" style={{ marginTop: 12 }}>
          <Item card={lead} lead />
          {groups.map((group) => (
            <div key={group.lane}>
              <h2 className="lane-head">
                <span className={`dot ${laneClass(group.lane)}`} aria-hidden="true" />
                {LANE_LABELS[group.lane] ?? laneLabel(group.lane)}
              </h2>
              {group.cards.map((card) => (
                <Item key={card.id} card={card} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <p className="note">Số này chưa có tin hiển thị công khai theo nguồn.</p>
      )}

      {removedCount > 0 ? <p className="removed-note">{removedCount} tin đã được gỡ</p> : null}

      <div className="issue-foot">
        <button
          className="act"
          type="button"
          data-share
          data-share-url={`/issues/${issueNo}`}
          data-share-title={`RIGHTLY Radar — Số ${issueNo}`}
        >
          Chia sẻ số này
        </button>
        <a className="act" href="/">
          Về Radar →
        </a>
      </div>
    </main>
  );
}
