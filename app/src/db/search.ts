import type { Db } from './connect.ts';

export type SearchLang = 'vi' | 'en';

export const VEC_DIM = 768;

/**
 * Gập tiếng Việt: NFD, bỏ dấu kết hợp, đ→d, Đ→D, chữ thường, gộp khoảng trắng.
 * Dùng cho cột `folded` của fts_card_vi và cho câu truy vấn, để gõ "duoc" ra "được".
 */
export function foldVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tách token chữ/số theo Unicode; mọi ký tự cú pháp FTS5 bị bỏ trước khi vào MATCH. */
function tokensOf(text: string): string[] {
  return text
    .split(/[^\p{L}\p{N}]+/u)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
}

/** Bọc một token thành chuỗi FTS5 an toàn (không bao giờ để cú pháp người dùng lọt vào). */
function quoteFtsToken(token: string): string {
  return `"${token.replace(/"/g, '""')}"`;
}

function matchExpression(text: string, column: string | null): string | null {
  const tokens = tokensOf(text);
  if (tokens.length === 0) return null;
  return tokens
    .map((token) => (column === null ? quoteFtsToken(token) : `${column} : ${quoteFtsToken(token)}`))
    .join(' AND ');
}

/**
 * Ghi/cập nhật toàn văn của một thẻ. rowid = card.id; tiếng Việt có thêm cột gập.
 * Bảng FTS5 không có upsert tự nhiên, dùng INSERT OR REPLACE theo rowid.
 */
export function indexCardText(
  db: Db,
  input: { cardId: number; lang: SearchLang; headline: string; body: string },
): void {
  const rowid = BigInt(input.cardId);
  if (input.lang === 'vi') {
    db.prepare(
      `INSERT OR REPLACE INTO fts_card_vi (rowid, headline, body, folded)
       VALUES (?, ?, ?, ?)`,
    ).run(rowid, input.headline, input.body, foldVi(`${input.headline} ${input.body}`));
    return;
  }

  db.prepare(
    `INSERT OR REPLACE INTO fts_card_en (rowid, headline, body)
     VALUES (?, ?, ?)`,
  ).run(rowid, input.headline, input.body);
}

/** Xoá toàn văn của thẻ khỏi cả hai bảng ngôn ngữ. */
export function removeCardText(db: Db, cardId: number): void {
  const rowid = BigInt(cardId);
  db.prepare('DELETE FROM fts_card_vi WHERE rowid = ?').run(rowid);
  db.prepare('DELETE FROM fts_card_en WHERE rowid = ?').run(rowid);
}

/**
 * Tìm toàn văn bằng BM25 (điểm nhỏ hơn = khớp hơn).
 * Tiếng Việt tìm trên cột `folded` bằng câu truy vấn đã gập.
 */
export function searchCards(
  db: Db,
  query: string,
  lang: SearchLang,
  limit: number,
): Array<{ cardId: number; score: number }> {
  const safeLimit = Math.max(1, Math.trunc(limit));
  if (lang === 'vi') {
    const match = matchExpression(foldVi(query), 'folded');
    if (match === null) return [];
    return db
      .prepare(
        `SELECT rowid AS cardId, bm25(fts_card_vi) AS score
         FROM fts_card_vi
         WHERE fts_card_vi MATCH ?
         ORDER BY score, rowid
         LIMIT ?`,
      )
      .all(match, safeLimit) as Array<{ cardId: number; score: number }>;
  }

  const match = matchExpression(query, null);
  if (match === null) return [];
  return db
    .prepare(
      `SELECT rowid AS cardId, bm25(fts_card_en) AS score
       FROM fts_card_en
       WHERE fts_card_en MATCH ?
       ORDER BY score, rowid
       LIMIT ?`,
    )
    .all(match, safeLimit) as Array<{ cardId: number; score: number }>;
}

function assertEmbedding(embedding: Float32Array): void {
  if (!(embedding instanceof Float32Array) || embedding.length !== VEC_DIM) {
    throw new Error(`Embedding phải là Float32Array ${VEC_DIM} chiều (nhận ${embedding.length})`);
  }
}

/**
 * Ghi/cập nhật vector của một thẻ. vec0 không có upsert: xoá rồi chèn trong một giao dịch.
 * better-sqlite3 bind số JS thành REAL, còn vec0 đòi INTEGER cho khoá chính → dùng BigInt.
 */
export function upsertCardVector(
  db: Db,
  input: { cardId: number; ownerTenantId?: string | null; embedding: Float32Array },
): void {
  assertEmbedding(input.embedding);
  const tx = db.transaction(() => {
    const rowid = BigInt(input.cardId);
    db.prepare('DELETE FROM vec_card_eg2_768 WHERE card_id = ?').run(rowid);
    db.prepare(
      `INSERT INTO vec_card_eg2_768 (card_id, owner_key, embedding)
       VALUES (?, ?, ?)`,
    ).run(rowid, input.ownerTenantId ?? '', input.embedding);
  });
  tx.immediate();
}

export function deleteCardVector(db: Db, cardId: number): void {
  db.prepare('DELETE FROM vec_card_eg2_768 WHERE card_id = ?').run(BigInt(cardId));
}

/**
 * KNN chính xác trên phần dùng chung (owner_key = '') và, nếu có, phần của tenant.
 * Hai phần truy vấn riêng nên không bao giờ trả dòng của tenant khác; gộp theo khoảng cách.
 */
export function knnCards(
  db: Db,
  input: { embedding: Float32Array; k: number; ownerTenantId?: string | null },
): Array<{ cardId: number; distance: number }> {
  assertEmbedding(input.embedding);
  const k = Math.trunc(input.k);
  if (k <= 0) return [];

  const partitions = input.ownerTenantId ? ['', input.ownerTenantId] : [''];
  const stmt = db.prepare(
    `SELECT card_id AS cardId, distance
     FROM vec_card_eg2_768
     WHERE owner_key = ? AND embedding MATCH ? AND k = ?
     ORDER BY distance`,
  );

  const merged: Array<{ cardId: number; distance: number }> = [];
  for (const partition of partitions) {
    const rows = stmt.all(partition, input.embedding, k) as Array<{
      cardId: number;
      distance: number;
    }>;
    merged.push(...rows);
  }

  merged.sort((a, b) => a.distance - b.distance || a.cardId - b.cardId);
  return merged.slice(0, k);
}
