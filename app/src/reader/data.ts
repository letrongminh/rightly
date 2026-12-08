import type { Db } from '../db/connect.ts';
import { demoPublicEnabled, filterPublicCards, flagsOfSource, sourceIdsOfRecordIds } from './public.ts';
import type { PublicFlags, SourceFlagRow } from './public.ts';
import { laneLabel, readingMinutes, tagLabel } from './format.ts';

/**
 * Truy vấn đọc cho app công khai (B2a). Chỉ đọc; không ghi.
 *
 * Nguồn của một thẻ suy ra từ `card.record_ids_json` (record_id bắt đầu bằng
 * source_id, xem `repo.sourceRecordId`). Thẻ dựa vào nhiều nguồn thì hiện khi
 * MỌI nguồn đều bật `publicDisplay` (D11).
 */

export interface CardRow {
  id: number;
  entity_id: string;
  story_id: string;
  headline_vi: string | null;
  body_vi: string | null;
  consequence_vi: string | null;
  record_ids_json: string;
  lane: string | null;
  tags_json: string;
  score: number | null;
  status: string;
  removed_at: string | null;
  published_at: string | null;
  created_at: string;
  text_origin: string | null;
  key_points_json: string | null;
}

export interface SourceRowView extends SourceFlagRow {
  tier: string;
  kind: string;
  provider_ref: string | null;
  updated_at: string;
  flags: PublicFlags;
  lane: string | null;
  connector: string | null;
  /** Nhóm nguồn (`spec.group`), ví dụ "ai-news"; null khi bản khai không khai. */
  group: string | null;
  legalPurpose: string | null;
  /** Tên ngắn cho dòng meta: `source.name` của bản khai, bỏ phần trong ngoặc ("VietnamWorks"). */
  shortName: string;
}

/** "VietnamWorks (tin tuyển dụng)" → "VietnamWorks"; "X (Twitter) qua Apify" → "X". */
export function shortSourceName(name: string | undefined | null, fallback: string): string {
  if (!name) return fallback;
  const short = name.replace(/\s*\(.*$/, '').replace(/\s+qua\s+.*$/i, '').trim();
  return short.length > 0 ? short : fallback;
}

export interface SourceRecordRow {
  record_id: string;
  source_id: string;
  url: string | null;
  title: string | null;
  quote: string | null;
  published_at: string | null;
  link_status: string;
  /** Tên tổ chức của bản ghi (với tin qua The Batch: tên trang gốc, vd. "Google", "GitHub"). */
  org_name?: string | null;
  /** Bài tổng hợp đã dẫn tới trang gốc này (The Batch); NULL với nguồn đọc thẳng. */
  discovered_via?: string | null;
}

/**
 * Tên nguồn hiện cho người đọc. Tin đọc qua bài tổng hợp (The Batch) ghi theo
 * TRANG GỐC đã viết từ đó (CPO 08/12/2026), không ghi tên bài tổng hợp.
 */
export function recordSourceName(
  record: Pick<SourceRecordRow, 'source_id' | 'org_name' | 'discovered_via'> | undefined,
  sourceMap: Map<string, { shortName: string }>,
): string | null {
  if (!record) return null;
  if (record.discovered_via && record.org_name && record.org_name.trim().length > 0) return record.org_name.trim();
  return sourceMap.get(record.source_id)?.shortName ?? record.source_id;
}

export interface CardKeyPointSpan {
  /** Nguyên văn đoạn nguồn, đã định vị lại trong trường `field` của bản ghi. */
  evidence: string;
  sourceName: string | null;
  url: string | null;
  date: string | null;
}

export interface CardKeyPoint {
  text: string;
  spans: CardKeyPointSpan[];
}

export interface CardView extends CardRow {
  sourceIds: string[];
  sourceId: string | null;
  sourceName: string;
  sourceUrl: string | null;
  sourceQuote: string | null;
  sourceDate: string | null;
  /** Tên thực thể của thẻ (bảng `entity`); null nếu thực thể không còn. */
  entityName: string | null;
  tags: string[];
  tagLabels: string[];
  /** 3–6 ý chính kèm đoạn chứng; rỗng khi thẻ chưa có hoặc chưa đủ 3 ý. */
  keyPoints: CardKeyPoint[];
}

export interface ReaderSnapshot {
  sources: SourceRowView[];
  sourceMap: Map<string, SourceRowView>;
  cards: CardView[];
  visible: CardView[];
  hidden: CardView[];
  hiddenBySource: Record<string, number>;
  demoPublic: boolean;
}

const CARD_COLUMNS = `id, entity_id, story_id, headline_vi, body_vi, consequence_vi,
  record_ids_json, lane, tags_json, score, status, removed_at, published_at,
  created_at, text_origin, key_points_json`;

function parseJsonArray(text: string): unknown[] {
  try {
    const value = JSON.parse(text) as unknown;
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

/** Đọc `card.key_points_json`; bỏ ý không có đoạn chứng mở được. */
function parseKeyPoints(
  value: string | null,
  records: Map<string, SourceRecordRow>,
  sourceMap: Map<string, SourceRowView>,
): CardKeyPoint[] {
  if (!value) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value) as unknown;
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out: CardKeyPoint[] = [];
  for (const item of parsed) {
    if (item === null || typeof item !== 'object') continue;
    const text = (item as { text?: unknown }).text;
    const spans = (item as { spans?: unknown }).spans;
    if (typeof text !== 'string' || text.trim().length === 0 || !Array.isArray(spans)) continue;
    const mapped: CardKeyPointSpan[] = [];
    for (const span of spans) {
      if (span === null || typeof span !== 'object') continue;
      const recordId =
        (span as { record_id?: unknown }).record_id ?? (span as { recordId?: unknown }).recordId;
      const evidence = (span as { evidence?: unknown }).evidence;
      if (typeof evidence !== 'string' || evidence.trim().length === 0) continue;
      const record = typeof recordId === 'string' ? records.get(recordId) : undefined;
      const sourceId = record?.source_id ?? null;
      mapped.push({
        evidence,
        sourceName: sourceId ? recordSourceName(record, sourceMap) : null,
        url: record?.url ?? null,
        date: record?.published_at ?? null,
      });
    }
    if (mapped.length === 0) continue;
    out.push({ text: text.trim(), spans: mapped });
  }
  return out;
}

export function loadSources(db: Db): SourceRowView[] {
  const rows = db
    .prepare(
      `SELECT id, name, tier, kind, provider_ref, config_json, updated_at
         FROM source
        WHERE archived_at IS NULL
        ORDER BY name COLLATE NOCASE, id`,
    )
    .all() as Array<{
    id: string;
    name: string;
    tier: string;
    kind: string;
    provider_ref: string | null;
    config_json: string;
    updated_at: string;
  }>;

  return rows.map((row) => {
    let config: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(row.config_json) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        config = parsed as Record<string, unknown>;
      }
    } catch {
      config = {};
    }
    const spec =
      config.spec && typeof config.spec === 'object' && !Array.isArray(config.spec)
        ? (config.spec as Record<string, unknown>)
        : {};
    const source =
      config.source && typeof config.source === 'object' && !Array.isArray(config.source)
        ? (config.source as Record<string, unknown>)
        : {};
    const legal =
      spec.legal && typeof spec.legal === 'object' && !Array.isArray(spec.legal)
        ? (spec.legal as Record<string, unknown>)
        : {};
    return {
      id: row.id,
      name: row.name,
      tier: row.tier,
      kind: row.kind,
      provider_ref: row.provider_ref,
      config_json: row.config_json,
      updated_at: row.updated_at,
      flags: flagsOfSource(row),
      lane: typeof source.lane === 'string' ? source.lane : null,
      connector: typeof spec.connector === 'string' ? spec.connector : null,
      group: typeof spec.group === 'string' ? spec.group : null,
      legalPurpose: typeof legal.purpose === 'string' ? legal.purpose : null,
      shortName: shortSourceName(typeof source.name === 'string' ? source.name : null, row.name),
    };
  });
}

export function listCardRows(db: Db, options: { publishedOnly?: boolean } = {}): CardRow[] {
  const where = options.publishedOnly === false ? '' : "WHERE status = 'published'";
  return db
    .prepare(
      `SELECT ${CARD_COLUMNS}
         FROM card
         ${where}
        ORDER BY (score IS NULL), score DESC, published_at DESC, id DESC`,
    )
    .all() as CardRow[];
}

export function getCardRow(db: Db, id: number): CardRow | undefined {
  return db.prepare(`SELECT ${CARD_COLUMNS} FROM card WHERE id = ?`).get(id) as CardRow | undefined;
}

function loadRecords(db: Db, recordIds: string[]): Map<string, SourceRecordRow> {
  const map = new Map<string, SourceRecordRow>();
  const unique = [...new Set(recordIds)].filter((id) => id.length > 0);
  for (let start = 0; start < unique.length; start += 400) {
    const chunk = unique.slice(start, start + 400);
    const placeholders = chunk.map(() => '?').join(', ');
    const rows = db
      .prepare(
        `SELECT record_id, source_id, url, title, quote, published_at, link_status, org_name,
                json_extract(attrs_json, '$.discovered_via') AS discovered_via
           FROM source_record
          WHERE record_id IN (${placeholders})`,
      )
      .all(...chunk) as SourceRecordRow[];
    for (const row of rows) map.set(row.record_id, row);
  }
  return map;
}

function loadEntityNames(db: Db, entityIds: string[]): Map<string, string> {
  const map = new Map<string, string>();
  const unique = [...new Set(entityIds)].filter((id) => typeof id === 'string' && id.length > 0);
  for (let start = 0; start < unique.length; start += 400) {
    const chunk = unique.slice(start, start + 400);
    const rows = db
      .prepare(`SELECT id, name FROM entity WHERE id IN (${chunk.map(() => '?').join(', ')})`)
      .all(...chunk) as Array<{ id: string; name: string }>;
    for (const row of rows) map.set(row.id, row.name);
  }
  return map;
}

export function buildCardViews(
  db: Db,
  rows: CardRow[],
  sourcesInput?: SourceRowView[],
): { cards: CardView[]; sources: SourceRowView[]; sourceMap: Map<string, SourceRowView> } {
  const sources = sourcesInput ?? loadSources(db);
  const sourceMap = new Map(sources.map((source) => [source.id, source]));
  const allRecordIds: string[] = [];
  const parsedIds = new Map<number, string[]>();
  for (const row of rows) {
    const ids = parseJsonArray(row.record_ids_json).filter(
      (item): item is string => typeof item === 'string',
    );
    parsedIds.set(row.id, ids);
    allRecordIds.push(...ids);
  }
  const records = loadRecords(db, allRecordIds);
  const entityNames = loadEntityNames(db, rows.map((row) => row.entity_id));

  const cards = rows.map((row): CardView => {
    const sourceIds = sourceIdsOfRecordIds(row.record_ids_json);
    const ids = parsedIds.get(row.id) ?? [];
    const primaryRecordId = ids[0] ?? null;
    const primary = primaryRecordId ? records.get(primaryRecordId) : undefined;
    const linked = ids
      .map((id) => records.get(id))
      .find((record) => record !== undefined && typeof record.url === 'string' && record.url.length > 0);
    const primarySourceId = primary?.source_id ?? sourceIds[0] ?? null;
    const tags = parseJsonArray(row.tags_json).filter((item): item is string => typeof item === 'string');
    const keyPoints = parseKeyPoints(row.key_points_json, records, sourceMap);
    return {
      ...row,
      sourceIds,
      sourceId: primarySourceId,
      sourceName:
        (primary ? recordSourceName(primary, sourceMap) : null) ??
        (primarySourceId ? (sourceMap.get(primarySourceId)?.shortName ?? primarySourceId) : 'Không rõ nguồn'),
      sourceUrl: linked?.url ?? null,
      sourceQuote: linked?.quote ?? null,
      // Dòng meta là ngày của NGUỒN (DESIGN §6.3), không phải lúc RIGHTLY đăng thẻ:
      // thẻ đăng tự động ngày 05/12 cho tin thầu ngày 02/12 phải ghi 02/12.
      sourceDate: primary?.published_at ?? linked?.published_at ?? row.published_at ?? null,
      entityName: entityNames.get(row.entity_id) ?? null,
      tags,
      tagLabels: tags.map(tagLabel),
      // Dưới 3 ý thì khối không có nghĩa (Việc 5): ẩn hẳn thay vì hiện khối cụt.
      keyPoints: keyPoints.length >= 3 ? keyPoints : [],
    };
  });

  return { cards, sources, sourceMap };
}

export interface SnapshotOptions {
  demoPublic?: boolean;
  env?: NodeJS.ProcessEnv;
}

export function loadSnapshot(db: Db, options: SnapshotOptions = {}): ReaderSnapshot {
  const sources = loadSources(db);
  const sourceMap = new Map(sources.map((source) => [source.id, source]));
  const { cards } = buildCardViews(db, listCardRows(db), sources);
  const demoPublic = options.demoPublic ?? demoPublicEnabled(options.env ?? process.env);
  const filtered = filterPublicCards(cards, sourceMap, { demoPublic });
  return {
    sources,
    sourceMap,
    cards,
    visible: filtered.visible,
    hidden: filtered.hidden,
    hiddenBySource: filtered.hiddenBySource,
    demoPublic,
  };
}

export interface IssueRow {
  issue_no: number;
  day_vn: string;
  closed_at: string | null;
  sent_at: string | null;
  created_at: string;
  /** Câu mở số do vai Publisher viết (migration 010); NULL = không hiện. */
  intro_vi: string | null;
  /** Tiêu đề số là một luận điểm (migration 014); NULL = hiện "Số #<n>". */
  title_vi: string | null;
  /** Phần mở số: mảng JSON câu đã đạt kiểm (migration 014); NULL = không hiện. */
  opening_json: string | null;
}

/** Một câu trong phần mở số: câu về một tin (`item`) hay câu mẫu hình (`pattern`). */
export interface OpeningSentence {
  kind: 'item' | 'pattern';
  cardId: number | null;
  text: string;
}

export interface IssueBriefEntry {
  id: number;
  position: number;
  title: string;
  entityName: string | null;
  minutes: number;
}

export interface IssueBriefView {
  issueNo: number;
  dayVn: string;
  title: string | null;
  opening: OpeningSentence[];
  entries: IssueBriefEntry[];
}

/** Đọc `opening_json`; chữ hỏng hay mục lạ thì bỏ, không làm hỏng trang. */
export function parseOpening(json: string | null | undefined): OpeningSentence[] {
  if (!json) return [];
  let value: unknown;
  try {
    value = JSON.parse(json) as unknown;
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const out: OpeningSentence[] = [];
  for (const item of value) {
    if (item === null || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const kind = record.kind;
    const text = typeof record.text === 'string' ? record.text.trim() : '';
    if ((kind !== 'item' && kind !== 'pattern') || text.length === 0) continue;
    const cardId = Number.isInteger(record.card_id) ? Number(record.card_id) : null;
    if (kind === 'item' && cardId === null) continue;
    out.push({ kind, cardId: kind === 'item' ? cardId : null, text });
  }
  return out;
}

const ISSUE_COLUMNS = 'issue_no, day_vn, closed_at, sent_at, created_at, intro_vi, title_vi, opening_json';

/** Số đã chốt mới nhất (Radar dùng cho mục "Số gần nhất"). */
export function latestClosedIssue(db: Db): IssueRow | null {
  const row = db
    .prepare(
      `SELECT ${ISSUE_COLUMNS}
         FROM issue
        WHERE closed_at IS NOT NULL
        ORDER BY issue_no DESC
        LIMIT 1`,
    )
    .get() as IssueRow | undefined;
  return row ?? null;
}

/** Các số đã chốt gần nhất, mới trước (cột phụ "Số gần đây"). */
export function recentClosedIssues(db: Db, limit = 5): IssueRow[] {
  return db
    .prepare(
      `SELECT ${ISSUE_COLUMNS}
         FROM issue
        WHERE closed_at IS NOT NULL
        ORDER BY issue_no DESC
        LIMIT ?`,
    )
    .all(limit) as IssueRow[];
}

/** Số công khai: chỉ tồn tại khi đã chốt; chưa chốt/không có → null (trang trả 404). */
export function getClosedIssue(db: Db, issueNo: number): IssueRow | null {
  if (!Number.isInteger(issueNo) || issueNo <= 0) return null;
  const row = db
    .prepare(
      `SELECT ${ISSUE_COLUMNS}
         FROM issue
        WHERE issue_no = ? AND closed_at IS NOT NULL`,
    )
    .get(issueNo) as IssueRow | undefined;
  return row ?? null;
}

/**
 * Dữ liệu khối "Số hôm nay" và đầu trang số: tiêu đề, phần mở, mục lục tin.
 * Tin bị gỡ hay nguồn không được hiện công khai thì bỏ khỏi mục lục và bỏ luôn
 * câu mở gắn với tin đó (câu mở giữ đúng sự thật của tin còn hiện).
 */
export function issueBriefView(db: Db, issue: IssueRow, options: SnapshotOptions = {}): IssueBriefView {
  const sources = loadSources(db);
  const sourceMap = new Map(sources.map((source) => [source.id, source]));
  const cards = buildCardViews(db, issueCardRows(db, issue.issue_no), sources).cards;
  const demoPublic = options.demoPublic ?? demoPublicEnabled(options.env ?? process.env);
  const { visible } = filterPublicCards(
    cards.filter((card) => card.status === 'published'),
    sourceMap,
    { demoPublic },
  );
  const visibleIds = new Set(visible.map((card) => card.id));

  const positions = new Map<number, number>();
  for (const row of db
    .prepare('SELECT card_id, position FROM issue_card WHERE issue_no = ?')
    .all(issue.issue_no) as { card_id: number; position: number }[]) {
    positions.set(row.card_id, row.position);
  }

  const entries: IssueBriefEntry[] = visible
    .map((card) => ({
      id: card.id,
      position: positions.get(card.id) ?? 0,
      title: card.headline_vi ?? '',
      entityName: card.entityName,
      minutes: readingMinutes(
        [card.headline_vi, card.body_vi, card.consequence_vi, card.sourceQuote].filter(Boolean).join(' '),
      ),
    }))
    .sort((a, b) => a.position - b.position);

  const parsed = parseOpening(issue.opening_json);
  const items = parsed.filter(
    (sentence) => sentence.kind === 'item' && sentence.cardId !== null && visibleIds.has(sentence.cardId),
  );
  const pattern = parsed.find((sentence) => sentence.kind === 'pattern');
  // Không còn câu về tin nào thì không hiện câu mẫu hình (nó nói về các tin đã nêu).
  const opening = items.length > 0 ? [...items, ...(pattern ? [pattern] : [])] : [];

  return {
    issueNo: issue.issue_no,
    dayVn: issue.day_vn,
    title: issue.title_vi,
    opening,
    entries,
  };
}

export function issueCardRows(db: Db, issueNo: number): CardRow[] {
  return db
    .prepare(
      `SELECT ${CARD_COLUMNS
        .split(',')
        .map((column) => `c.${column.trim()}`)
        .join(', ')}
         FROM issue_card ic
         JOIN card c ON c.id = ic.card_id
        WHERE ic.issue_no = ?
        ORDER BY ic.position ASC, c.id ASC`,
    )
    .all(issueNo) as CardRow[];
}

export function removedIssueCards(db: Db, issueNo: number): number {
  const row = db
    .prepare(
      `SELECT count(*) AS n
         FROM issue_card ic
         JOIN card c ON c.id = ic.card_id
        WHERE ic.issue_no = ? AND c.status = 'removed'`,
    )
    .get(issueNo) as { n: number };
  return row.n;
}

/** Thẻ cùng chuyện (cùng `story_id`), đã lọc công khai. */
export function sameStoryCards(
  snapshot: ReaderSnapshot,
  storyId: string,
  excludeId: number,
  limit = 4,
): CardView[] {
  return snapshot.visible.filter((card) => card.story_id === storyId && card.id !== excludeId).slice(0, limit);
}

export function cardLaneLabel(lane: string | null): string {
  return laneLabel(lane);
}
