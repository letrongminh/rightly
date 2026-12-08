import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';

/**
 * Quan hệ sản phẩm → công ty mẹ (planning/doc-nhu-san-pham-tin-ai.md việc 11).
 *
 * Mọi thao tác gộp/tách đi qua file này để:
 *  * một chỗ duy nhất đổi `entity.kind/parent_*`;
 *  * thẻ, đề xuất, Theo dõi được chuyển cùng một giao dịch;
 *  * mọi thay đổi có `audit_log` (điều #10).
 *
 * Sổ `entity_card_product` giữ thẻ nào đã chuyển từ sản phẩm nào. Không có sổ
 * này thì sau khi gộp, `card.entity_id` chỉ còn công ty mẹ và lệnh tách không
 * biết phải trả thẻ nào về sản phẩm.
 */

export type ParentRule = 'prefix' | 'quote' | 'manual' | 'knowledge' | 'knowledge+web';

export interface ParentDecisionInput {
  productId: string;
  parentId: string;
  rule: ParentRule;
  evidence: string;
  decidedBy: string;
  now: Date;
}

export interface MergeResult {
  productId: string;
  parentId: string;
  changed: boolean;
  cards: number;
  proposals: number;
  follows: number;
}

interface EntityRow {
  id: string;
  name: string;
  kind: string;
  parent_id: string | null;
  merged_into: string | null;
}

function entityRow(db: Db, id: string): EntityRow | null {
  const row = db
    .prepare('SELECT id, name, kind, parent_id, merged_into FROM entity WHERE id = ?')
    .get(id) as EntityRow | undefined;
  return row ?? null;
}

/** Công ty mẹ trực tiếp của một sản phẩm (NULL nếu là công ty, hoặc không có). */
export function parentIdOf(db: Db, entityId: string): string | null {
  const row = db.prepare('SELECT parent_id FROM entity WHERE id = ?').get(entityId) as
    | { parent_id: string | null }
    | undefined;
  return row?.parent_id ?? null;
}

/**
 * Công ty gốc của một thực thể: đi hết `merged_into` rồi `parent_id` (đề phòng
 * dữ liệu cũ có chuỗi sản phẩm lồng nhau). Không có quan hệ thì trả chính nó.
 */
export function topCompanyId(db: Db, entityId: string): string {
  let current = entityId;
  for (let i = 0; i < 32; i += 1) {
    const row = db.prepare('SELECT merged_into, parent_id FROM entity WHERE id = ?').get(current) as
      | { merged_into: string | null; parent_id: string | null }
      | undefined;
    if (!row) return current;
    const next = row.merged_into ?? row.parent_id;
    if (!next || next === current) return current;
    current = next;
  }
  return current;
}

export interface ProductChild {
  id: string;
  name: string;
  rule: string | null;
  evidence: string | null;
  decidedAt: string | null;
  /** Số tin công khai thuộc sản phẩm (theo sổ thẻ đã chuyển về công ty mẹ). */
  cards: number;
}

/** Các sản phẩm trực tiếp của một công ty, tên a→z. */
export function productChildren(db: Db, companyId: string): ProductChild[] {
  return db
    .prepare(
      `SELECT e.id, e.name, e.parent_rule AS rule, e.parent_evidence AS evidence,
              e.parent_decided_at AS decidedAt,
              (SELECT COUNT(*) FROM entity_card_product s
                 JOIN card c ON c.id = s.card_id
                WHERE s.product_id = e.id AND c.status = 'published') AS cards
         FROM entity e
        WHERE e.parent_id = ? AND e.merged_into IS NULL
        ORDER BY e.name COLLATE NOCASE`,
    )
    .all(companyId) as ProductChild[];
}

/** Mọi sản phẩm con, kể cả cháu (đi hết chuỗi parent_id). */
export function descendantProductIds(db: Db, companyId: string): string[] {
  return (
    db
      .prepare(
        `WITH RECURSIVE tree(id) AS (
           SELECT id FROM entity WHERE parent_id = ?
           UNION
           SELECT e.id FROM entity e JOIN tree t ON e.parent_id = t.id
         )
         SELECT id FROM tree`,
      )
      .all(companyId) as { id: string }[]
  ).map((row) => row.id);
}

/** Số tin công khai đang gắn với một thực thể. */
export function publishedCardCount(db: Db, entityId: string): number {
  const row = db
    .prepare(`SELECT COUNT(*) AS n FROM card WHERE entity_id = ? AND status = 'published'`)
    .get(entityId) as { n: number };
  return row.n;
}

function assertNoCycle(db: Db, productId: string, parentId: string): void {
  if (productId === parentId) {
    throw new Error(`Không thể gộp "${productId}" vào chính nó`);
  }
  let current: string | null = parentId;
  for (let i = 0; i < 32 && current !== null; i += 1) {
    if (current === productId) {
      throw new Error(`Gộp "${productId}" vào "${parentId}" tạo vòng lặp cha–con`);
    }
    current = parentIdOf(db, current);
  }
}

/**
 * Gộp một sản phẩm vào công ty mẹ. Chạy lại trên sản phẩm đã gộp đúng cha là
 * no-op (trả `changed: false`) để bộ chọn có thể gọi lại mỗi lần phân giải tên.
 */
export function mergeEntityIntoParent(db: Db, input: ParentDecisionInput): MergeResult {
  const at = input.now.toISOString();
  const product = entityRow(db, input.productId);
  if (!product) throw new Error(`Không có thực thể ${input.productId}`);
  const parent = entityRow(db, input.parentId);
  if (!parent) throw new Error(`Không có công ty mẹ ${input.parentId}`);
  if (parent.merged_into !== null) {
    throw new Error(`Công ty mẹ ${input.parentId} đã được gộp vào ${parent.merged_into}`);
  }
  assertNoCycle(db, input.productId, input.parentId);

  if (product.parent_id === input.parentId) {
    return {
      productId: input.productId,
      parentId: input.parentId,
      changed: false,
      cards: 0,
      proposals: 0,
      follows: 0,
    };
  }
  if (product.parent_id !== null) {
    throw new Error(
      `"${product.name}" đã là sản phẩm của ${product.parent_id}; tách trước khi gộp sang công ty khác`,
    );
  }

  return db.transaction((): MergeResult => {
    const cards = db
      .prepare(`SELECT id FROM card WHERE entity_id = ?`)
      .all(input.productId) as { id: number }[];
    const insertLedger = db.prepare(
      `INSERT INTO entity_card_product (card_id, product_id, moved_at)
       VALUES (?, ?, ?)
       ON CONFLICT (card_id) DO UPDATE SET
         product_id = excluded.product_id,
         moved_at = excluded.moved_at`,
    );
    for (const card of cards) insertLedger.run(card.id, input.productId, at);

    db.prepare(
      `UPDATE entity
          SET kind = 'product',
              parent_id = ?,
              parent_rule = ?,
              parent_evidence = ?,
              parent_decided_by = ?,
              parent_decided_at = ?,
              updated_at = ?
        WHERE id = ?`,
    ).run(
      input.parentId,
      input.rule,
      input.evidence,
      input.decidedBy,
      at,
      at,
      input.productId,
    );

    const movedCards = db
      .prepare(`UPDATE card SET entity_id = ?, updated_at = ? WHERE entity_id = ?`)
      .run(input.parentId, at, input.productId).changes;

    const movedProposals = db
      .prepare(
        `UPDATE selection_proposal
            SET entity_id = ?, product_entity_id = ?
          WHERE entity_id = ?`,
      )
      .run(input.parentId, input.productId, input.productId).changes;

    // Theo dõi sản phẩm chuyển sang công ty mẹ; dòng trùng (đã theo dõi công ty
    // mẹ từ trước) bị bỏ qua rồi xoá để không vi phạm khoá chống trùng.
    const followsMoved = db
      .prepare(
        `UPDATE OR IGNORE watch_item SET entity_id = ?
          WHERE kind = 'company' AND entity_id = ?`,
      )
      .run(input.parentId, input.productId).changes;
    // Dòng trùng (người đọc đã theo dõi công ty mẹ từ trước) bị bỏ qua rồi xoá.
    db.prepare(`DELETE FROM watch_item WHERE kind = 'company' AND entity_id = ?`).run(
      input.productId,
    );

    insertAudit(db, {
      ts: at,
      actor: input.decidedBy,
      action: 'entity_parent_merge',
      objectType: 'entity',
      objectId: input.productId,
      detail: {
        product: product.name,
        parentId: input.parentId,
        parent: parent.name,
        rule: input.rule,
        evidence: input.evidence,
        cards: movedCards,
        proposals: movedProposals,
        followsMoved,
      },
    });

    return {
      productId: input.productId,
      parentId: input.parentId,
      changed: true,
      cards: movedCards,
      proposals: movedProposals,
      follows: followsMoved,
    };
  }).immediate();
}

/** Ghi sổ thẻ vừa đăng thuộc sản phẩm nào (gọi trong giao dịch đăng tin). */
export function recordCardProduct(
  db: Db,
  cardId: number,
  productId: string | null | undefined,
  now: Date,
): void {
  if (!productId) return;
  db.prepare(
    `INSERT INTO entity_card_product (card_id, product_id, moved_at)
     VALUES (?, ?, ?)
     ON CONFLICT (card_id) DO NOTHING`,
  ).run(cardId, productId, now.toISOString());
}

export interface SplitResult {
  productId: string;
  parentId: string;
  cards: number;
  proposals: number;
}

/**
 * Tách một sản phẩm khỏi công ty mẹ: sản phẩm trở lại `kind='company'`, thẻ đã
 * chuyển về công ty mẹ quay lại sản phẩm, đề xuất cũng vậy.
 */
export function splitEntityFromParent(
  db: Db,
  productId: string,
  by: string,
  now: Date,
): SplitResult {
  const at = now.toISOString();
  const product = entityRow(db, productId);
  if (!product) throw new Error(`Không có thực thể ${productId}`);
  if (product.parent_id === null) {
    throw new Error(`"${product.name}" không phải sản phẩm đã gộp; không có gì để tách`);
  }
  const parentId = product.parent_id;

  return db.transaction((): SplitResult => {
    const cards = db
      .prepare(`SELECT card_id FROM entity_card_product WHERE product_id = ?`)
      .all(productId) as { card_id: number }[];
    const moveBack = db.prepare(
      `UPDATE card SET entity_id = ?, updated_at = ? WHERE id = ? AND entity_id = ?`,
    );
    let moved = 0;
    for (const card of cards) {
      moved += moveBack.run(productId, at, card.card_id, parentId).changes;
    }
    db.prepare(`DELETE FROM entity_card_product WHERE product_id = ?`).run(productId);

    const proposals = db
      .prepare(
        `UPDATE selection_proposal
            SET entity_id = ?, product_entity_id = NULL
          WHERE product_entity_id = ?`,
      )
      .run(productId, productId).changes;

    db.prepare(
      `UPDATE entity
          SET kind = 'company',
              parent_id = NULL,
              parent_rule = NULL,
              parent_evidence = NULL,
              parent_decided_by = NULL,
              parent_decided_at = NULL,
              updated_at = ?
        WHERE id = ?`,
    ).run(at, productId);

    insertAudit(db, {
      ts: at,
      actor: by,
      action: 'entity_split',
      objectType: 'entity',
      objectId: productId,
      detail: { product: product.name, parentId, cards: moved, proposals },
    });

    return { productId, parentId, cards: moved, proposals };
  }).immediate();
}

/** Gộp tay từ /admin hoặc CLI: người thật quyết định, bằng chứng do người nhập. */
export function setEntityParent(
  db: Db,
  productId: string,
  parentId: string,
  by: string,
  evidence: string,
  now: Date,
): MergeResult {
  return mergeEntityIntoParent(db, {
    productId,
    parentId,
    rule: 'manual',
    evidence,
    decidedBy: by,
    now,
  });
}
