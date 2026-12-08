import type { Db } from '../db/connect.ts';
import type { SelectRecordInput } from './select.ts';

/**
 * Đọc bản ghi của MỘT lần chạy từ DB. Mặc định không lọc `is_latest`: bộ đo so
 * với lựa chọn tay phải thấy đúng nội dung của lần chạy đó, kể cả khi một lần
 * chạy sau đã thay bản mới hơn. `worker pipeline` truyền `latestOnly: true` khi
 * chạy lại dữ liệu cũ: bản đã bị lần chạy sau thay thì sự kiện trỏ sang bản mới,
 * chọn bản cũ sẽ sinh đề xuất không đăng được.
 */
export function loadRunRecords(
  db: Db,
  sourceId: string,
  runId: string,
  options: { latestOnly?: boolean } = {},
): SelectRecordInput[] {
  const latestFilter = options.latestOnly === true ? ' AND is_latest = 1' : '';
  const rows = db
    .prepare(
      `SELECT record_id, source_id, external_id, title, text, org_name, url,
              published_at, observed_at, starts_at, expires_at, deadline_at,
              metrics_json, attrs_json
         FROM source_record
        WHERE source_id = ? AND run_id = ?${latestFilter}
        ORDER BY record_id`,
    )
    .all(sourceId, runId) as {
    record_id: string;
    source_id: string;
    external_id: string | null;
    title: string | null;
    text: string | null;
    org_name: string | null;
    url: string | null;
    published_at: string | null;
    observed_at: string;
    starts_at: string | null;
    expires_at: string | null;
    deadline_at: string | null;
    metrics_json: string;
    attrs_json: string;
  }[];

  const eventTypes = eventTypesByRecord(
    db,
    rows.map((row) => row.record_id),
  );

  return rows.map((row) => ({
    recordId: row.record_id,
    sourceId: row.source_id,
    externalId: row.external_id,
    title: row.title,
    text: row.text,
    orgName: row.org_name,
    url: row.url,
    publishedAt: row.published_at,
    observedAt: row.observed_at,
    eventTypes: eventTypes.get(row.record_id) ?? [],
    metrics: jsonObject(row.metrics_json),
    attrs: jsonObject(row.attrs_json),
    dates: {
      published_at: row.published_at,
      observed_at: row.observed_at,
      starts_at: row.starts_at,
      expires_at: row.expires_at,
      deadline_at: row.deadline_at,
    },
  }));
}

function jsonObject(value: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** Kiểu sự kiện theo bản ghi, gộp cả `event.record_id` và `event_evidence`. */
export function eventTypesByRecord(db: Db, recordIds: string[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  if (recordIds.length === 0) return out;
  const placeholders = recordIds.map(() => '?').join(', ');
  const add = (recordId: string | null, eventType: string): void => {
    if (recordId === null) return;
    const list = out.get(recordId) ?? [];
    if (!list.includes(eventType)) list.push(eventType);
    out.set(recordId, list);
  };

  const direct = db
    .prepare(
      `SELECT record_id, event_type FROM event
        WHERE record_id IN (${placeholders})`,
    )
    .all(...recordIds) as { record_id: string | null; event_type: string }[];
  for (const row of direct) add(row.record_id, row.event_type);

  const linked = db
    .prepare(
      `SELECT ee.record_id AS record_id, e.event_type AS event_type
         FROM event_evidence ee
         JOIN event e ON e.event_id = ee.event_id
        WHERE ee.record_id IN (${placeholders})`,
    )
    .all(...recordIds) as { record_id: string; event_type: string }[];
  for (const row of linked) add(row.record_id, row.event_type);

  for (const list of out.values()) list.sort((a, b) => a.localeCompare(b));
  return out;
}

/** Mã bản ghi của lần chạy theo external_id (để so bộ đo với lựa chọn tay). */
export function recordIdsByExternal(
  db: Db,
  sourceId: string,
  runId: string,
  externalIds: string[],
): Map<string, string[]> {
  const out = new Map<string, string[]>();
  if (externalIds.length === 0) return out;
  const placeholders = externalIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT external_id, record_id FROM source_record
        WHERE source_id = ? AND run_id = ? AND external_id IN (${placeholders})
        ORDER BY record_id`,
    )
    .all(sourceId, runId, ...externalIds) as { external_id: string; record_id: string }[];
  for (const row of rows) {
    const list = out.get(row.external_id) ?? [];
    list.push(row.record_id);
    out.set(row.external_id, list);
  }
  return out;
}
