import type { Db } from '../db/connect.ts';
import { foldVi } from '../db/search.ts';
import type { CardView, ReaderSnapshot } from './data.ts';
import { formatDate, laneLabel, tagLabel } from './format.ts';
import { byLatest, cardDate } from './browse.ts';
import { MAX_QUERY_CHARS, MAX_RESULTS, searchVisible } from './library.ts';
import { listClusters } from '../demand/trend.ts';
import { DEMAND_KIND_LABELS } from '../demand/page-data.ts';
import type { DemandKind } from '../demand/types.ts';

/**
 * Ô tìm ⌘K dạng bảng lệnh có tab (planning/doc-nhu-san-pham-tin-ai.md việc 6):
 * - chưa gõ: "Đang nóng" = công ty/chủ đề nhiều tin nhất 7 ngày gần đây (tính từ DB) + 5 tin mới nhất;
 * - gõ chữ: kết quả chia nhóm Tin / Công ty / Chủ đề;
 * - gõ URL: tìm thẻ có bản ghi nguồn cùng link (chuẩn hoá bỏ www, "/" cuối, utm_*).
 * Chỉ đọc, chỉ tính tin còn công khai (`snapshot.visible`, D11).
 */

export type SearchTab = 'all' | 'news' | 'companies' | 'topics';
export const SEARCH_TABS: readonly SearchTab[] = ['all', 'news', 'companies', 'topics'];

export function parseSearchTab(raw: unknown): SearchTab {
  return SEARCH_TABS.includes(raw as SearchTab) ? (raw as SearchTab) : 'all';
}

export interface SearchNewsHit {
  id: number;
  title: string;
  entity: string | null;
  lane: string;
  date: string;
  href: string;
}

export interface SearchCompanyHit {
  id: string;
  name: string;
  count: number;
  href: string;
}

export interface SearchTopicHit {
  tag: string;
  label: string;
  count: number;
  href: string;
}

export interface SearchDemandHit {
  id: string;
  label: string;
  kind: DemandKind;
  /** Nhãn loại bằng tiếng Việt để ô tìm hiện dòng meta. */
  kindLabel: string;
  count: number;
  href: string;
}

export interface SearchGroups {
  news: SearchNewsHit[];
  companies: SearchCompanyHit[];
  topics: SearchTopicHit[];
  demand: SearchDemandHit[];
}

export interface SearchLinkInfo {
  /** Link người đọc dán, giữ nguyên để hiện lại. */
  url: string;
  /** RIGHTLY có thẻ nào dựa vào bản ghi nguồn cùng link này không. */
  matched: boolean;
  results: SearchNewsHit[];
}

export interface SearchPayload {
  q: string;
  tab: SearchTab;
  mode: 'empty' | 'text' | 'url';
  link?: SearchLinkInfo;
  hot?: { companies: SearchCompanyHit[]; topics: SearchTopicHit[]; news: SearchNewsHit[] };
  groups: SearchGroups;
  /** Hành vi cũ của `/api/search`: mảng tin khớp (trang `/search` và client cũ đọc khoá này). */
  results: SearchNewsHit[];
}

/* ---------- link nguồn ---------- */

/**
 * Chuẩn hoá link để so khớp: bỏ giao thức, `www.`, `/` cuối, mảnh `#…`, tham số `utm_*`;
 * bỏ cổng mặc định; tham số còn lại xếp theo tên cho ổn định. Trả null nếu không phải http(s).
 */
export function normalizeSourceUrl(raw: string | null | undefined): string | null {
  const text = String(raw ?? '').trim();
  if (text.length === 0) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const defaultPort =
    (url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443');
  const port = url.port && !defaultPort ? `:${url.port}` : '';
  const path = url.pathname.replace(/\/+$/, '');
  const params = [...url.searchParams.entries()]
    .filter(([key]) => !/^utm_/i.test(key))
    .sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  const query = params.length > 0 ? `?${params.map(([key, value]) => `${key}=${value}`).join('&')}` : '';
  return `${host}${port}${path}${query}`;
}

/**
 * Chuỗi gõ có phải link để tra bản ghi nguồn không: có `://`, bắt đầu bằng `www.`,
 * hoặc tên miền kèm đường dẫn (`openai.com/blog/…`). Tên miền trần như "google.com"
 * vẫn coi là chữ để còn tìm được công ty.
 */
export function isSourceUrlLike(raw: string | null | undefined): boolean {
  const text = String(raw ?? '').trim();
  if (text.length === 0 || /\s/.test(text)) return false;
  if (/^https?:\/\//i.test(text)) return true;
  if (/^www\.[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(text)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+[/?#]\S*$/i.test(text);
}

/** Thẻ còn công khai có bản ghi nguồn cùng link (sau chuẩn hoá), mới trước. */
export function findCardsBySourceUrl(db: Db, snapshot: ReaderSnapshot, rawUrl: string): CardView[] {
  const target = normalizeSourceUrl(rawUrl);
  if (!target) return [];
  const rows = db.prepare(`SELECT record_id, url FROM source_record WHERE url IS NOT NULL`).all() as Array<{
    record_id: string;
    url: string;
  }>;
  const recordIds = new Set<string>();
  for (const row of rows) {
    if (normalizeSourceUrl(row.url) === target) recordIds.add(row.record_id);
  }
  if (recordIds.size === 0) return [];
  const hits = snapshot.visible.filter((card) => {
    for (const recordId of parseRecordIds(card.record_ids_json)) {
      if (recordIds.has(recordId)) return true;
    }
    return false;
  });
  return hits.sort(byLatest);
}

function parseRecordIds(json: string): string[] {
  try {
    const value = JSON.parse(json) as unknown;
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

/* ---------- công ty, chủ đề ---------- */

function entityCounts(cards: CardView[]): Map<string, { name: string; count: number }> {
  const counts = new Map<string, { name: string; count: number }>();
  for (const card of cards) {
    if (!card.entityName) continue;
    const entry = counts.get(card.entity_id);
    if (entry) entry.count += 1;
    else counts.set(card.entity_id, { name: card.entityName, count: 1 });
  }
  return counts;
}

function topicCounts(cards: CardView[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const card of cards) {
    for (const tag of card.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return counts;
}

function companyHit(id: string, name: string, count: number): SearchCompanyHit {
  return { id, name, count, href: `/companies/${encodeURIComponent(id)}` };
}

function topicHit(tag: string, count: number): SearchTopicHit {
  return { tag, label: tagLabel(tag), count, href: `/topics/${encodeURIComponent(tag)}` };
}

/** Công ty có tin công khai, tên khớp câu gõ; nhiều tin trước. */
export function searchCompanies(snapshot: ReaderSnapshot, rawQuery: string, limit = 8): SearchCompanyHit[] {
  const folded = foldVi(rawQuery);
  if (folded.length === 0) return [];
  return [...entityCounts(snapshot.visible).entries()]
    .filter(([, entry]) => foldVi(entry.name).includes(folded))
    .sort((a, b) => b[1].count - a[1].count || a[1].name.localeCompare(b[1].name))
    .slice(0, limit)
    .map(([id, entry]) => companyHit(id, entry.name, entry.count));
}

/** Chủ đề có tin công khai, nhãn hay mã khớp câu gõ; nhiều tin trước. */
export function searchTopics(snapshot: ReaderSnapshot, rawQuery: string, limit = 8): SearchTopicHit[] {
  const folded = foldVi(rawQuery);
  if (folded.length === 0) return [];
  return [...topicCounts(snapshot.visible).entries()]
    .filter(([tag]) => foldVi(tag).includes(folded) || foldVi(tagLabel(tag)).includes(folded))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag, count]) => topicHit(tag, count));
}

/** Cụm nhu cầu còn sống có nhãn khớp câu gõ; nhiều tín hiệu trước. */
export function searchDemandClusters(
  db: Db,
  rawQuery: string,
  now: Date,
  limit = 6,
): SearchDemandHit[] {
  const folded = foldVi(rawQuery);
  if (folded.length === 0) return [];
  return listClusters(db, { now, quoteLimit: 0 })
    .filter((cluster) => cluster.count > 0 && foldVi(cluster.label).includes(folded))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'vi'))
    .slice(0, limit)
    .map((cluster) => ({
      id: cluster.id,
      label: cluster.label,
      kind: cluster.kind,
      kindLabel: DEMAND_KIND_LABELS[cluster.kind],
      count: cluster.count,
      href: `/demand/${encodeURIComponent(cluster.id)}`,
    }));
}

export interface HotPicks {
  companies: SearchCompanyHit[];
  topics: SearchTopicHit[];
  news: SearchNewsHit[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Đang nóng": công ty/chủ đề nhiều tin nhất trong `days` ngày gần đây + 5 tin mới nhất. */
export function hotPicks(snapshot: ReaderSnapshot, now: Date, days = 7, limit = 5): HotPicks {
  const since = now.getTime() - days * DAY_MS;
  const recent = snapshot.visible.filter((card) => {
    const at = Date.parse(cardDate(card));
    return Number.isFinite(at) && at >= since;
  });
  const companies = [...entityCounts(recent).entries()]
    .sort((a, b) => b[1].count - a[1].count || a[1].name.localeCompare(b[1].name))
    .slice(0, limit)
    .map(([id, entry]) => companyHit(id, entry.name, entry.count));
  const topics = [...topicCounts(recent).entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag, count]) => topicHit(tag, count));
  const news = [...snapshot.visible].sort(byLatest).slice(0, limit).map(newsHit);
  return { companies, topics, news };
}

function newsHit(card: CardView): SearchNewsHit {
  return {
    id: card.id,
    title: card.headline_vi ?? 'Không có tiêu đề',
    entity: card.entityName,
    lane: laneLabel(card.lane),
    date: formatDate(card.sourceDate),
    href: `/news/${card.id}`,
  };
}

/* ---------- dựng phản hồi ---------- */

function filterGroups(groups: SearchGroups, tab: SearchTab): SearchGroups {
  if (tab === 'news') return { news: groups.news, companies: [], topics: [], demand: [] };
  if (tab === 'companies') return { news: [], companies: groups.companies, topics: [], demand: [] };
  if (tab === 'topics') return { news: [], companies: [], topics: groups.topics, demand: [] };
  return groups;
}

export interface SearchInput {
  q: string;
  tab?: unknown;
  now?: Date;
}

/** Toàn bộ phản hồi của `/api/search`, tách khỏi HTTP để test được. */
export function buildSearchPayload(db: Db, snapshot: ReaderSnapshot, input: SearchInput): SearchPayload {
  const q = String(input.q ?? '').trim().slice(0, MAX_QUERY_CHARS);
  const tab = parseSearchTab(input.tab);
  const now = input.now ?? new Date();

  // Chưa gõ: "Đang nóng".
  if (q.length === 0) {
    const hot = hotPicks(snapshot, now);
    return {
      q,
      tab,
      mode: 'empty',
      hot,
      groups: filterGroups({ news: hot.news, companies: hot.companies, topics: hot.topics, demand: [] }, tab),
      results: [],
    };
  }

  // Dán link nguồn: tra bản ghi nguồn cùng link.
  if (isSourceUrlLike(q)) {
    const results = findCardsBySourceUrl(db, snapshot, q).slice(0, MAX_RESULTS).map(newsHit);
    return {
      q,
      tab,
      mode: 'url',
      link: { url: q, matched: results.length > 0, results },
      groups: filterGroups({ news: results, companies: [], topics: [], demand: [] }, tab),
      results,
    };
  }

  // Gõ chữ: tin (toàn văn + tên thực thể), công ty, chủ đề, nhu cầu.
  const groups: SearchGroups = {
    news: searchVisible(db, snapshot, q).map(newsHit),
    companies: searchCompanies(snapshot, q),
    topics: searchTopics(snapshot, q),
    demand: searchDemandClusters(db, q, now),
  };
  return { q, tab, mode: 'text', groups: filterGroups(groups, tab), results: groups.news };
}
