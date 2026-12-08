import type { Metadata } from 'next';
import { getDb } from '../../db/server.ts';
import { recentClosedIssues } from '../../reader/data.ts';
import { formatVnDay } from '../../reader/format.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Bản tin' };

/** `/issues` — lưu trữ các số đã chốt, mới trước (DESIGN v0.5 §6.4, planning E10-S5). */
export default function IssuesPage() {
  const issues = recentClosedIssues(getDb(), 200);
  return (
    <main className="wrap" data-page="issues">
      <header className="page-hero">
        <p className="eyebrow">Bản tin</p>
        <h1 className="display">Các số RIGHTLY Radar</h1>
        <p className="hero-stats">
          <span>{issues.length} số</span>
          <span>Mỗi sáng một số</span>
        </p>
      </header>
      {issues.length === 0 ? (
        <div className="empty">
          <p>Chưa có số nào được chốt.</p>
          <a href="/">Về Radar →</a>
        </div>
      ) : (
        <ol className="issue-list">
          {issues.map((issue) => (
            <li key={issue.issue_no}>
              <a href={`/issues/${issue.issue_no}`}>
                <span className="issue-no">Số {issue.issue_no}</span>
                <span className="issue-day">{formatVnDay(issue.day_vn)}</span>
                {issue.title_vi ? (
                  <span className="issue-intro-line">{issue.title_vi}</span>
                ) : issue.intro_vi ? (
                  <span className="issue-intro-line">{issue.intro_vi}</span>
                ) : null}
              </a>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
