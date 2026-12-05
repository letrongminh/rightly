import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';

/**
 * Gỡ / khôi phục thẻ (bia mộ, kien-truc/06 §3, §7; A0 §4.1).
 *
 * - Gỡ: `card.status = 'removed'`, ghi lý do + lúc, ghi `audit_log` (ai, từ → tới, lý do).
 * - Bia mộ: thẻ đã Gỡ KHÔNG BAO GIỜ được đăng lại. Mọi code đăng thẻ sau này gọi
 *   `assertCanPublish(db, entityId, storyId)` trước khi ghi `card`.
 * - Khôi phục chỉ bằng lệnh `worker card restore <id>`; cũng ghi `audit_log`.
 */

export interface CardRow {
  id: number;
  entity_id: string;
  story_id: string;
  status: 'published' | 'removed';
  removed_reason: string | null;
  removed_at: string | null;
  published_at: string | null;
  updated_at: string;
}

export interface CardChangeInput {
  actor: string;
  now?: Date;
}

export interface CardRemoveInput extends CardChangeInput {
  reason: string;
}

export interface CardChangeResult {
  cardId: number;
  entityId: string;
  storyId: string;
  from: 'published' | 'removed';
  to: 'published' | 'removed';
  reason: string | null;
}

function loadCard(db: Db, cardId: number): CardRow {
  const row = db
    .prepare(
      `SELECT id, entity_id, story_id, status, removed_reason, removed_at, published_at, updated_at
         FROM card WHERE id = ?`,
    )
    .get(cardId) as CardRow | undefined;
  if (!row) throw new Error(`Không có thẻ ${cardId}`);
  return row;
}

/** Thẻ của (thực thể, chuyện) đã bị Gỡ chưa. Dùng chung phạm vi (owner_key = ''). */
export function isTombstoned(db: Db, entityId: string, storyId: string): boolean {
  const row = db
    .prepare(
      `SELECT 1 AS found FROM card
        WHERE entity_id = ? AND story_id = ? AND owner_key = '' AND status = 'removed'
        LIMIT 1`,
    )
    .get(entityId, storyId) as { found: number } | undefined;
  return row !== undefined;
}

/**
 * Cổng bia mộ cho code đăng thẻ (B1b). Ném lỗi thay vì ghi đè thẻ đã Gỡ; người
 * dùng chỉ mở lại bằng `worker card restore`.
 */
export function assertCanPublish(db: Db, entityId: string, storyId: string): void {
  if (isTombstoned(db, entityId, storyId)) {
    throw new Error(
      `Thẻ ${entityId}/${storyId} đã bị Gỡ (bia mộ): không đăng lại; chỉ khôi phục bằng "worker card restore"`,
    );
  }
}

/** Gỡ một thẻ: bia mộ + lý do + audit. Thẻ đã Gỡ thì từ chối (không ghi đè lý do cũ). */
export function removeCard(db: Db, cardId: number, input: CardRemoveInput): CardChangeResult {
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (reason.length === 0) throw new Error('Gỡ thẻ cần lý do (--reason "<text>")');
  const actor = input.actor.trim();
  if (actor.length === 0) throw new Error('Gỡ thẻ cần người thao tác');
  const at = (input.now ?? new Date()).toISOString();

  return db.transaction((): CardChangeResult => {
    const card = loadCard(db, cardId);
    if (card.status === 'removed') {
      throw new Error(`Thẻ ${cardId} đã bị Gỡ từ ${card.removed_at ?? '?'}`);
    }
    db.prepare(
      `UPDATE card
          SET status = 'removed', removed_reason = ?, removed_at = ?, updated_at = ?
        WHERE id = ? AND status = 'published'`,
    ).run(reason, at, at, cardId);
    insertAudit(db, {
      ts: at,
      actor,
      action: 'card_remove',
      objectType: 'card',
      objectId: String(cardId),
      detail: {
        entityId: card.entity_id,
        storyId: card.story_id,
        from: card.status,
        to: 'removed',
        reason,
      },
    });
    return {
      cardId,
      entityId: card.entity_id,
      storyId: card.story_id,
      from: card.status,
      to: 'removed',
      reason,
    };
  }).immediate();
}

/** Khôi phục thẻ đã Gỡ: chỉ đường này mở lại bia mộ; audit giữ lý do cũ. */
export function restoreCard(db: Db, cardId: number, input: CardChangeInput): CardChangeResult {
  const actor = input.actor.trim();
  if (actor.length === 0) throw new Error('Khôi phục thẻ cần người thao tác');
  const at = (input.now ?? new Date()).toISOString();

  return db.transaction((): CardChangeResult => {
    const card = loadCard(db, cardId);
    if (card.status !== 'removed') {
      throw new Error(`Thẻ ${cardId} đang "${card.status}", chỉ khôi phục thẻ đã Gỡ`);
    }
    db.prepare(
      `UPDATE card
          SET status = 'published', removed_reason = NULL, removed_at = NULL, updated_at = ?
        WHERE id = ? AND status = 'removed'`,
    ).run(at, cardId);
    insertAudit(db, {
      ts: at,
      actor,
      action: 'card_restore',
      objectType: 'card',
      objectId: String(cardId),
      detail: {
        entityId: card.entity_id,
        storyId: card.story_id,
        from: 'removed',
        to: 'published',
        previousReason: card.removed_reason,
      },
    });
    return {
      cardId,
      entityId: card.entity_id,
      storyId: card.story_id,
      from: 'removed',
      to: 'published',
      reason: card.removed_reason,
    };
  }).immediate();
}
