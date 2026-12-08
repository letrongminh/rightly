import type { CompanySummary, MonthBar } from '../../reader/browse.ts';
import { avatarTone, entityInitials, formatDate } from '../../reader/format.ts';

/** Phần dùng chung của trang công ty và chủ đề (DESIGN v0.5 §6.10). */

/** HOẠT ĐỘNG: cột theo tháng, mỗi cột có nhãn số thật (0 thì để trống). */
export function ActivityChart({ bars, label }: { bars: MonthBar[]; label: string }) {
  const max = Math.max(1, ...bars.map((bar) => bar.count));
  const total = bars.reduce((sum, bar) => sum + bar.count, 0);
  return (
    <section className="panel" aria-labelledby="activity">
      <h2 className="panel-title" id="activity">
        Hoạt động <span className="panel-sub">{total} tin · 12 tháng</span>
      </h2>
      <ol className="activity" aria-label={label}>
        {bars.map((bar) => (
          <li key={bar.month} aria-label={`${bar.label}/${bar.month.slice(0, 4)}: ${bar.count} tin`}>
            <span className="bar-n" aria-hidden="true">
              {bar.count > 0 ? bar.count : ''}
            </span>
            <span className="bar" style={{ height: `${Math.round((bar.count / max) * 100)}%` }} aria-hidden="true" />
            <span className="bar-label" aria-hidden="true">
              {bar.label}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Ô một công ty trong lưới `/companies` hay "Công ty liên quan". */
export function CompanyCell({ company }: { company: CompanySummary }) {
  return (
    <a className="company-cell" href={`/companies/${encodeURIComponent(company.id)}`}>
      <span className={`avatar av-${avatarTone(company.id)}`} aria-hidden="true">
        {entityInitials(company.name)}
      </span>
      <span className="company-text">
        <span className="company-name">{company.name}</span>
        <span className="company-sub">
          {company.count} tin · mới nhất {formatDate(company.latest)}
        </span>
      </span>
    </a>
  );
}

/** Ô một chủ đề trong lưới `/topics`. */
export function TopicCell({ id, label, count, latest }: { id: string; label: string; count: number; latest: string }) {
  return (
    <a className="company-cell topic-cell" href={`/topics/${encodeURIComponent(id)}`}>
      <span className="topic-hash" aria-hidden="true">
        #
      </span>
      <span className="company-text">
        <span className="company-name">{label}</span>
        <span className="company-sub">
          {count} tin · mới nhất {formatDate(latest)}
        </span>
      </span>
    </a>
  );
}
