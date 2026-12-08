import type { Db } from '../db/connect.ts';
import type { CardView, ReaderSnapshot, SourceRecordRow } from './data.ts';
import { TIME_ZONE, laneLabel, tagLabel } from './format.ts';

/**
 * Duyệt Radar kiểu AlphaSignal (DESIGN v0.5 §6.1, §6.5, §6.10; planning/E10).
 * Mọi số đếm chỉ tính tin công khai (`snapshot.visible`), không bịa số.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Ngày dùng để xếp tin: ngày của nguồn, thiếu thì ngày đăng. */
export function cardDate(card: CardView): string {
  return card.sourceDate ?? card.published_at ?? '';
}

export function byLatest(a: CardView, b: CardView): number {
  return cardDate(b).localeCompare(cardDate(a)) || b.id - a.id;
}

/** Số người chọn "Đáng đọc" cho mỗi thẻ (chỉ thẻ có ≥ 1). */
export function worthCounts(db: Db): Map<number, number> {
  const rows = db
    .prepare(`SELECT card_id, count(*) AS n FROM card_feedback WHERE value = 'worth' GROUP BY card_id`)
    .all() as Array<{ card_id: number; n: number }>;
  return new Map(rows.map((row) => [row.card_id, row.n]));
}

/** Tab ĐÁNG ĐỌC: nhiều "Đáng đọc" trước, bằng nhau thì mới trước. */
export function sortByWorth(cards: CardView[], counts: Map<number, number>): CardView[] {
  return [...cards].sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || byLatest(a, b));
}

/* ---------- công ty ---------- */

export interface CompanySummary {
  id: string;
  name: string;
  count: number;
  recent: number;
  first: string;
  latest: string;
}

function summarize(groups: Map<string, CardView[]>, nameOf: (key: string, cards: CardView[]) => string, now: Date) {
  const out: CompanySummary[] = [];
  for (const [key, cards] of groups) {
    const dates = cards.map(cardDate).filter(Boolean).sort();
    out.push({
      id: key,
      name: nameOf(key, cards),
      count: cards.length,
      recent: cards.filter((card) => {
        const at = Date.parse(cardDate(card));
        return Number.isFinite(at) && now.getTime() - at <= 30 * DAY_MS;
      }).length,
      first: dates[0] ?? '',
      latest: dates[dates.length - 1] ?? '',
    });
  }
  return out.sort((a, b) => b.recent - a.recent || b.count - a.count || b.latest.localeCompare(a.latest) || a.name.localeCompare(b.name));
}

/** Các công ty có tin công khai, nhiều tin trong 30 ngày trước. */
export function companyIndex(cards: CardView[], now: Date): CompanySummary[] {
  const groups = new Map<string, CardView[]>();
  for (const card of cards) {
    if (!card.entityName) continue;
    const list = groups.get(card.entity_id) ?? [];
    list.push(card);
    groups.set(card.entity_id, list);
  }
  return summarize(groups, (_key, list) => list[0]?.entityName ?? '', now);
}

export interface EntityInfo {
  id: string;
  kind: string;
  name: string;
  domain: string | null;
  /** Công ty mẹ khi đây là sản phẩm đã gộp; NULL với công ty thường. */
  parent_id: string | null;
}

export function entityInfo(db: Db, id: string): EntityInfo | null {
  const row = db
    .prepare(`SELECT id, kind, name, domain, parent_id FROM entity WHERE id = ? AND merged_into IS NULL`)
    .get(id) as EntityInfo | undefined;
  return row ?? null;
}

export const ENTITY_KIND_LABELS: Record<string, string> = {
  company: 'Công ty',
  product: 'Sản phẩm',
  topic: 'Chủ đề',
};

/** Công ty chung chủ đề với một công ty (nhiều chủ đề chung trước). */
export function relatedCompanies(cards: CardView[], entityId: string, limit = 6): CompanySummary[] {
  const own = new Set(cards.filter((card) => card.entity_id === entityId).flatMap((card) => card.tags));
  if (own.size === 0) return [];
  const shared = new Map<string, number>();
  for (const card of cards) {
    if (card.entity_id === entityId || !card.entityName) continue;
    const hits = card.tags.filter((tag) => own.has(tag)).length;
    if (hits > 0) shared.set(card.entity_id, (shared.get(card.entity_id) ?? 0) + hits);
  }
  const index = companyIndex(
    cards.filter((card) => shared.has(card.entity_id)),
    new Date(),
  );
  return index
    .sort((a, b) => (shared.get(b.id) ?? 0) - (shared.get(a.id) ?? 0) || b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/* ---------- chủ đề ---------- */

export interface TopicSummary extends CompanySummary {
  label: string;
}

export function topicIndex(cards: CardView[], now: Date): TopicSummary[] {
  const groups = new Map<string, CardView[]>();
  for (const card of cards) {
    for (const tag of card.tags) {
      const list = groups.get(tag) ?? [];
      list.push(card);
      groups.set(tag, list);
    }
  }
  return summarize(groups, (key) => tagLabel(key), now).map((item) => ({ ...item, label: item.name }));
}

/** Chủ đề của một nhóm tin, nhiều tin trước. */
export function topicsOf(cards: CardView[]): Array<{ tag: string; label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const card of cards) for (const tag of card.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag, count]) => ({ tag, label: tagLabel(tag), count }));
}

/* ---------- hoạt động theo tháng ---------- */

export interface MonthBar {
  month: string;
  label: string;
  count: number;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit' });

function monthKey(date: Date): string {
  return MONTH_FORMATTER.format(date).slice(0, 7);
}

/** Số tin mỗi tháng trong `months` tháng gần nhất (tính tới tháng của `now`, giờ Việt Nam). */
export function monthlyActivity(cards: CardView[], now: Date, months = 12): MonthBar[] {  const [year, month] = monthKey(now).split('-').map(Number) as [number, number];
  const bars: MonthBar[] = [];
  for (let back = months - 1; back >= 0; back -= 1) {
    const total = year * 12 + (month - 1) - back;
    const y = Math.floor(total / 12);
    const m = (total % 12) + 1;
    bars.push({ month: `${y}-${String(m).padStart(2, '0')}`, label: `T${m}`, count: 0 });
  }
  const at = new Map(bars.map((bar) => [bar.month, bar]));
  for (const card of cards) {
    const time = Date.parse(cardDate(card));
    if (!Number.isFinite(time)) continue;
    const bar = at.get(monthKey(new Date(time)));
    if (bar) bar.count += 1;
  }
  return bars;
}

/** Tháng hợp lệ dạng `YYYY-MM` (lọc tháng trên trang Công ty). */
export function isValidMonth(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** Tin thuộc đúng một tháng `YYYY-MM` theo ngày của nguồn (giờ Việt Nam). */
export function cardsInMonth(cards: CardView[], month: string): CardView[] {
  if (!isValidMonth(month)) return cards;
  return cards.filter((card) => {
    const time = Date.parse(cardDate(card));
    return Number.isFinite(time) && monthKey(new Date(time)) === month;
  });
}

/* ---------- làn ---------- */

export function laneCounts(cards: CardView[]): Array<{ lane: string; label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const card of cards) if (card.lane) counts.set(card.lane, (counts.get(card.lane) ?? 0) + 1);
  return [...counts.entries()].map(([lane, count]) => ({ lane, label: laneLabel(lane), count }));
}

/* ---------- trang tin ---------- */

/** Mọi bản ghi nguồn của một thẻ, theo thứ tự trong `record_ids_json` (mục "N nguồn"). */
export function cardRecords(db: Db, card: CardView): SourceRecordRow[] {
  let ids: unknown;
  try {
    ids = JSON.parse(card.record_ids_json);
  } catch {
    return [];
  }
  if (!Array.isArray(ids)) return [];
  const wanted = [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))];
  if (wanted.length === 0) return [];
  const rows = db
    .prepare(
      `SELECT record_id, source_id, url, title, quote, published_at, link_status, org_name,
              json_extract(attrs_json, '$.discovered_via') AS discovered_via
         FROM source_record WHERE record_id IN (${wanted.map(() => '?').join(', ')})`,
    )
    .all(...wanted) as SourceRecordRow[];
  const byId = new Map(rows.map((row) => [row.record_id, row]));
  return wanted.map((id) => byId.get(id)).filter((row): row is SourceRecordRow => row !== undefined);
}

/** ĐỌC TIẾP: cùng chuyện, rồi cùng công ty, rồi mới nhất; không lặp, không gồm chính nó. */
export function nextReads(snapshot: ReaderSnapshot, card: CardView, limit = 3): CardView[] {
  const others = snapshot.visible.filter((other) => other.id !== card.id);
  const picked: CardView[] = [];
  const take = (list: CardView[]) => {
    for (const item of list) {
      if (picked.length >= limit) return;
      if (!picked.some((existing) => existing.id === item.id)) picked.push(item);
    }
  };
  take(others.filter((other) => other.story_id === card.story_id).sort(byLatest));
  take(others.filter((other) => other.entity_id === card.entity_id).sort(byLatest));
  take([...others].sort(byLatest));
  return picked;
}
