/**
 * Chia thẻ theo NHÓM nguồn (`spec.group`). AI News là một nhóm như vậy: Radar
 * hiển thị nó ở tab riêng, còn tab Mới nhất/Đáng đọc chỉ nói tín hiệu thị trường.
 * Một thẻ thuộc nhóm nếu BẤT KỲ bản ghi nào của thẻ đến từ nguồn trong nhóm.
 */
export interface GroupSource {
  id: string;
  group: string | null;
}

export interface GroupableCard {
  sourceIds: string[];
}

export const AI_NEWS_GROUP = 'ai-news';

/** Thẻ có ít nhất một nguồn thuộc tập id cho trước. */
export function isInGroup<T extends GroupableCard>(card: T, sourceIds: ReadonlySet<string>): boolean {
  return card.sourceIds.some((sourceId) => sourceIds.has(sourceId));
}

/** Tách thẻ thành "trong nhóm" và "ngoài nhóm", kèm tập id nguồn của nhóm. */
export function splitByGroup<T extends GroupableCard>(
  cards: readonly T[],
  sources: readonly GroupSource[],
  group: string,
): { inGroup: T[]; outOfGroup: T[]; groupSourceIds: Set<string> } {
  const groupSourceIds = new Set(
    sources.filter((source) => source.group === group).map((source) => source.id),
  );
  const inGroup: T[] = [];
  const outOfGroup: T[] = [];
  for (const card of cards) {
    if (isInGroup(card, groupSourceIds)) inGroup.push(card);
    else outOfGroup.push(card);
  }
  return { inGroup, outOfGroup, groupSourceIds };
}
