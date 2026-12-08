import type { Db } from '../db/connect.ts';
import { foldVi, searchCards } from '../db/search.ts';
import { tagLabel } from './format.ts';
import { topCompanyId } from '../company/lineage.ts';
import type { CardView, ReaderSnapshot } from './data.ts';

/**
 * Lưu, Theo dõi, Tìm của người đọc (DESIGN.md §6.9, migration 011).
 * Mọi truy vấn lọc theo `reader_id` của phiên; không bao giờ nhận reader_id từ client.
 */

export const MAX_SAVED = 200;
export const MAX_WATCH = 200;

/* ---------- Lưu ---------- */

/** Mã tin đã lưu, mới lưu trước. */
export function savedCardIds(db: Db, readerId: string): number[] {
  return (
    db
      .prepare(`SELECT card_id FROM saved_card WHERE reader_id = ? ORDER BY saved_at DESC, card_id DESC LIMIT ?`)
      .all(readerId, MAX_SAVED) as { card_id: number }[]
  ).map((row) => row.card_id);
}

function cardExists(db: Db, cardId: number): boolean {
  return db.prepare(`SELECT 1 FROM card WHERE id = ?`).get(cardId) !== undefined;
}

/** Bật/tắt Lưu một tin. Thẻ không tồn tại → false. */
export function setSaved(db: Db, readerId: string, cardId: number, on: boolean, now: Date): boolean {
  if (!Number.isInteger(cardId) || cardId <= 0 || !cardExists(db, cardId)) return false;
  if (!on) {
    db.prepare(`DELETE FROM saved_card WHERE reader_id = ? AND card_id = ?`).run(readerId, cardId);
    return true;
  }
  db.prepare(
    `INSERT INTO saved_card (reader_id, card_id, saved_at) VALUES (?, ?, ?)
     ON CONFLICT(reader_id, card_id) DO NOTHING`,
  ).run(readerId, cardId, now.toISOString());
  return true;
}

/**
 * Gộp danh sách lưu trong trình duyệt (lúc mới đăng nhập) vào tài khoản. Bỏ mã không tồn tại;
 * thứ tự trong trình duyệt (mới trước) thành thời điểm lưu giảm dần; không vượt MAX_SAVED.
 */
export function mergeSaved(db: Db, readerId: string, cardIds: number[], now: Date): number {
  const have = new Set(savedCardIds(db, readerId));
  let added = 0;
  const merge = db.transaction(() => {
    cardIds.forEach((cardId, index) => {
      if (have.size + added >= MAX_SAVED) return;
      if (!Number.isInteger(cardId) || cardId <= 0 || have.has(cardId) || !cardExists(db, cardId)) return;
      const at = new Date(now.getTime() - index * 1000).toISOString();
      db.prepare(`INSERT OR IGNORE INTO saved_card (reader_id, card_id, saved_at) VALUES (?, ?, ?)`).run(
        readerId,
        cardId,
        at,
      );
      have.add(cardId);
      added += 1;
    });
  });
  merge();
  return added;
}

/* ---------- Theo dõi (công ty và chủ đề, CPO 08/12/2026) ---------- */

export function watchedEntityIds(db: Db, readerId: string): string[] {
  const rows = db
    .prepare(
      `SELECT entity_id FROM watch_item
        WHERE reader_id = ? AND kind = 'company' AND status = 'active' AND entity_id IS NOT NULL
        ORDER BY created_at DESC, id DESC`,
    )
    .all(readerId) as { entity_id: string }[];
  // Sản phẩm đã gộp → theo dõi công ty mẹ (dữ liệu cũ còn mã sản phẩm cũng vậy).
  return [...new Set(rows.map((row) => topCompanyId(db, row.entity_id)))];
}

/** Mã chủ đề (`card.tags_json` / `/topics/<mã>`) đang theo dõi. */
export function watchedTopicIds(db: Db, readerId: string): string[] {
  return (
    db
      .prepare(
        `SELECT query FROM watch_item
          WHERE reader_id = ? AND kind = 'topic' AND status = 'active' AND query IS NOT NULL
          ORDER BY created_at DESC, id DESC`,
      )
      .all(readerId) as { query: string }[]
  ).map((row) => row.query);
}

function watchCount(db: Db, readerId: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM watch_item WHERE reader_id = ?`).get(readerId) as { n: number }).n;
}

/** Bật/tắt Theo dõi một thực thể. Thực thể không tồn tại hay vượt trần → false. */
export function setWatch(db: Db, readerId: string, entityId: string, on: boolean, now: Date): boolean {
  if (typeof entityId !== 'string' || entityId.length === 0 || entityId.length > 200) return false;
  const entity = db.prepare(`SELECT id FROM entity WHERE id = ?`).get(entityId);
  if (!entity) return false;
  // Theo dõi một sản phẩm cũ = theo dõi công ty mẹ.
  entityId = topCompanyId(db, entityId);
  if (!on) {
    db.prepare(`DELETE FROM watch_item WHERE reader_id = ? AND kind = 'company' AND entity_id = ?`).run(
      readerId,
      entityId,
    );
    return true;
  }
  const count = watchCount(db, readerId);
  const exists = db
    .prepare(`SELECT 1 FROM watch_item WHERE reader_id = ? AND kind = 'company' AND entity_id = ?`)
    .get(readerId, entityId);
  if (!exists && count >= MAX_WATCH) return false;
  db.prepare(
    `INSERT OR IGNORE INTO watch_item (reader_id, kind, entity_id, origin, status, created_at)
     VALUES (?, 'company', ?, 'manual', 'active', ?)`,
  ).run(readerId, entityId, now.toISOString());
  return true;
}

/** Chủ đề có tin công khai hay không (mã xuất hiện trong `card.tags_json`). */
function topicExists(db: Db, topic: string): boolean {
  const needle = `%${JSON.stringify(topic)}%`;
  return (
    db
      .prepare(`SELECT 1 FROM card WHERE status = 'published' AND tags_json LIKE ? LIMIT 1`)
      .get(needle) !== undefined
  );
}

/**
 * Bật/tắt Theo dõi một chủ đề: `watch_item` kind='topic', `query` = mã chủ đề (`/topics/<mã>`),
 * origin='manual' (CPO 08/12/2026). Chủ đề không có tin công khai hay vượt trần → false.
 */
export function setWatchTopic(db: Db, readerId: string, topic: string, on: boolean, now: Date): boolean {
  if (typeof topic !== 'string' || topic.length === 0 || topic.length > 200) return false;
  if (!on) {
    db.prepare(`DELETE FROM watch_item WHERE reader_id = ? AND kind = 'topic' AND query = ?`).run(readerId, topic);
    return true;
  }
  if (!topicExists(db, topic)) return false;
  const exists = db
    .prepare(`SELECT 1 FROM watch_item WHERE reader_id = ? AND kind = 'topic' AND query = ?`)
    .get(readerId, topic);
  if (!exists && watchCount(db, readerId) >= MAX_WATCH) return false;
  db.prepare(
    `INSERT OR IGNORE INTO watch_item (reader_id, kind, entity_id, query, origin, status, created_at)
     VALUES (?, 'topic', NULL, ?, 'manual', 'active', ?)`,
  ).run(readerId, topic, now.toISOString());
  return true;
}

export function watchSeenAt(db: Db, readerId: string): string | null {
  const row = db.prepare(`SELECT seen_at FROM watch_seen WHERE reader_id = ?`).get(readerId) as
    | { seen_at: string }
    | undefined;
  return row?.seen_at ?? null;
}

export function markWatchSeen(db: Db, readerId: string, now: Date): void {
  db.prepare(
    `INSERT INTO watch_seen (reader_id, seen_at) VALUES (?, ?)
     ON CONFLICT(reader_id) DO UPDATE SET seen_at = excluded.seen_at`,
  ).run(readerId, now.toISOString());
}

export interface WatchGroup {
  /** 'company' hoặc 'topic'. */
  kind: 'company' | 'topic';
  /** Mã thực thể (công ty) hay mã chủ đề (`card.tags_json`). */
  id: string;
  name: string;
  /** Trang để mở nhóm: `/companies/<mã>` hay `/topics/<mã>`. */
  href: string;
  cards: CardView[];
  /** Số tin công khai đăng sau lần mở trang Theo dõi gần nhất. */
  fresh: number;
}

function byPublishedDesc(a: CardView, b: CardView): number {
  return String(b.published_at ?? '').localeCompare(String(a.published_at ?? '')) || b.id - a.id;
}

/**
 * Nhóm tin theo công ty và chủ đề đang theo dõi (chỉ tin công khai trong snapshot), mới trước.
 * Công ty trước, rồi chủ đề; mỗi nhóm tối đa `perGroup` tin.
 */
export function watchGroups(
  db: Db,
  readerId: string,
  snapshot: ReaderSnapshot,
  seenAt: string | null,
  perGroup = 3,
): WatchGroup[] {
  const groups: WatchGroup[] = [];

  for (const entityId of watchedEntityIds(db, readerId)) {
    const row = db.prepare(`SELECT name FROM entity WHERE id = ?`).get(entityId) as { name: string } | undefined;
    if (!row) continue;
    const all = snapshot.visible.filter((card) => card.entity_id === entityId).sort(byPublishedDesc);
    const fresh = seenAt ? all.filter((card) => String(card.published_at ?? '') > seenAt).length : 0;
    groups.push({
      kind: 'company',
      id: entityId,
      name: row.name,
      href: `/companies/${encodeURIComponent(entityId)}`,
      cards: all.slice(0, perGroup),
      fresh,
    });
  }

  for (const topic of watchedTopicIds(db, readerId)) {
    const all = snapshot.visible.filter((card) => card.tags.includes(topic)).sort(byPublishedDesc);
    const fresh = seenAt ? all.filter((card) => String(card.published_at ?? '') > seenAt).length : 0;
    groups.push({
      kind: 'topic',
      id: topic,
      name: tagLabel(topic),
      href: `/topics/${encodeURIComponent(topic)}`,
      cards: all.slice(0, perGroup),
      fresh,
    });
  }

  return groups;
}

/** Tổng tin mới trên các công ty và chủ đề đang theo dõi (chấm ở đầu trang), không đếm trùng thẻ. */
export function watchFreshCount(db: Db, readerId: string, snapshot: ReaderSnapshot): number {
  const seenAt = watchSeenAt(db, readerId);
  if (!seenAt) return 0;
  const entities = new Set(watchedEntityIds(db, readerId));
  const topics = new Set(watchedTopicIds(db, readerId));
  if (entities.size === 0 && topics.size === 0) return 0;
  const fresh = new Set<number>();
  for (const card of snapshot.visible) {
    if (String(card.published_at ?? '') <= seenAt) continue;
    if (entities.has(card.entity_id) || card.tags.some((tag) => topics.has(tag))) fresh.add(card.id);
  }
  return fresh.size;
}

/* ---------- Tìm ---------- */

export const MAX_QUERY_CHARS = 120;
export const MAX_RESULTS = 20;

/**
 * Tìm tin trên Radar: toàn văn (fts_card_vi, BM25) + tên thực thể khớp. Chỉ trả tin CÒN CÔNG KHAI
 * (trong `snapshot.visible`: đã đăng, chưa Gỡ, mọi nguồn bật publicDisplay — D11), không bao giờ
 * trả thẻ đã gỡ hay nguồn bị tắt dù chỉ mục toàn văn còn dòng của nó.
 */
export function searchVisible(db: Db, snapshot: ReaderSnapshot, rawQuery: string): CardView[] {
  const query = String(rawQuery ?? '').trim().slice(0, MAX_QUERY_CHARS);
  if (query.length < 2) return [];
  const visible = new Map(snapshot.visible.map((card) => [card.id, card]));
  const out: CardView[] = [];
  const seen = new Set<number>();
  const push = (card: CardView | undefined): void => {
    if (!card || seen.has(card.id) || out.length >= MAX_RESULTS) return;
    seen.add(card.id);
    out.push(card);
  };
  // Tên công ty khớp trước: gõ "APIZ" thì tin về APIZ lên đầu.
  const folded = foldVi(query);
  for (const card of snapshot.visible) {
    if (card.entityName && foldVi(card.entityName).includes(folded)) push(card);
  }
  let hits: Array<{ cardId: number }> = [];
  try {
    hits = searchCards(db, query, 'vi', 100);
  } catch {
    hits = [];
  }
  for (const hit of hits) push(visible.get(Number(hit.cardId)));
  // Dự phòng khi chỉ mục toàn văn thiếu dòng: khớp chuỗi trên tiêu đề và tóm tắt.
  if (out.length < MAX_RESULTS) {
    for (const card of snapshot.visible) {
      const text = foldVi(`${card.headline_vi ?? ''} ${card.body_vi ?? ''}`);
      if (text.includes(folded)) push(card);
    }
  }
  return out;
}
