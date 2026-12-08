import type { IssueBriefView } from '../../reader/data.ts';
import { formatVnDay } from '../../reader/format.ts';

/**
 * Khối "Số hôm nay" trên Radar (planning/doc-nhu-san-pham-tin-ai.md mục 4,
 * DESIGN v0.5): dòng số + ngày, tiêu đề số là một luận điểm, phần mở ngắn
 * (tối đa 3 câu tin + 1 câu mẫu hình), rồi mục lục các tin kèm phút đọc.
 *
 * Chỉ hiện chữ đã đạt kiểm nguồn: câu mở gắn với tin đã bị gỡ được bỏ ở
 * `issueBriefView`; không có tiêu đề thì hiện "Số #<n>", không chữ mẫu.
 */
export function IssueBrief({ view, today }: { view: IssueBriefView; today: string }) {
  const title = view.title && view.title.trim().length > 0 ? view.title : `Số #${view.issueNo}`;
  const notToday = view.dayVn !== today;
  return (
    <section className="brief" aria-labelledby="brief-title" data-issue={view.issueNo}>
      <p className="brief-kicker">
        {notToday ? <span className="brief-badge">Số mới nhất</span> : null}
        <span className="brief-no">Số #{view.issueNo}</span>
        <span className="brief-sep" aria-hidden="true">·</span>
        <span>{formatVnDay(view.dayVn)}</span>
      </p>

      <h2 className="brief-title" id="brief-title">
        <a href={`/issues/${view.issueNo}`}>{title}</a>
      </h2>

      {view.opening.length > 0 ? (
        <p className="brief-opening">
          {view.opening.map((sentence, index) => (
            <span
              key={`${sentence.kind}-${index}`}
              className={sentence.kind === 'pattern' ? 'brief-pattern' : undefined}
            >
              {sentence.text}{' '}
            </span>
          ))}
        </p>
      ) : null}

      {view.entries.length > 0 ? (
        <ol className="brief-toc">
          {view.entries.map((entry) => (
            <li key={entry.id}>
              <span className="brief-index" aria-hidden="true">
                {String(entry.position).padStart(2, '0')}
              </span>
              <a className="brief-link" href={`/news/${entry.id}`}>
                {entry.title.length > 0 ? entry.title : `Tin #${entry.id}`}
              </a>
              <span className="brief-company">{entry.entityName ?? ''}</span>
              <span className="brief-minutes">{entry.minutes} phút</span>
            </li>
          ))}
        </ol>
      ) : null}

      <a className="brief-more" href={`/issues/${view.issueNo}`}>
        Đọc cả số <span aria-hidden="true">→</span>
      </a>
    </section>
  );
}
