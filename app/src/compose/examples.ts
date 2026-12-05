import { sha256Hex } from '../worker/common.ts';
import type { ContentTemplate, TemplateContext } from './types.ts';

export type TemplateExample = ContentTemplate['examples'][number];

/**
 * Tập tune/holdout của một khoá lựa chọn ví dụ. Cùng công thức với
 * `entryBenchSet` (băm `source|entity|ids`), nhưng nhận thẳng khoá đã ghép để
 * ví dụ không cần dựng `SelectionEntry`.
 */
export function selectionKeyBenchSet(
  selectionKey: string,
  tunePercent = 70,
): 'tune' | 'holdout' {
  const bucket = Number.parseInt(sha256Hex(selectionKey).slice(0, 8), 16) % 100;
  return bucket < tunePercent ? 'tune' : 'holdout';
}

function contextValue(context: TemplateContext, key: string): string[] {
  switch (key) {
    case 'event_type':
      return [context.eventType ?? '', ...(context.eventTypes ?? [])].filter(Boolean);
    case 'lane':
      return context.lane ? [context.lane] : [];
    case 'source_family':
      return context.sourceFamily ? [context.sourceFamily] : [];
    case 'evidence':
      return context.evidence ? [context.evidence] : [];
    case 'source_language':
      return context.sourceLanguage ? [context.sourceLanguage] : [];
    case 'output_language':
      return context.outputLanguage ? [context.outputLanguage] : [];
    case 'market':
      return context.market ? [context.market] : [];
    case 'output':
      return [];
    default:
      return [];
  }
}

function tagMatches(tag: string, context: TemplateContext, section: string): boolean {
  const separator = tag.indexOf(':');
  if (separator === -1) return false;
  const key = tag.slice(0, separator);
  const value = tag.slice(separator + 1);
  if (key === 'output') return value === section;
  return contextValue(context, key).includes(value);
}

function exampleChars(example: TemplateExample): number {
  return JSON.stringify({
    good: example.good ?? null,
    bad: example.bad ?? null,
    why_bad: example.why_bad ?? '',
  }).length;
}

/**
 * Chọn ví dụ cho prompt (07 §0.5 mục 7):
 * - chỉ ví dụ cùng section (tag `output:<section>`);
 * - bỏ ví dụ thuộc tập giữ khi đang đo holdout;
 * - xếp theo số tag khớp ngữ cảnh, rồi đa dạng nhóm nguồn/kiểu sự kiện;
 * - trần số ví dụ và tổng ký tự.
 */
export function selectExamples(
  examples: TemplateExample[],
  section: string,
  context: TemplateContext,
  limits: { max_examples?: number; max_example_chars?: number } = {},
): TemplateExample[] {
  const maxExamples = limits.max_examples ?? 4;
  const maxChars = limits.max_example_chars ?? 4000;
  const benchSet = context.benchSet ?? 'all';
  const candidates = examples
    .filter((example) => {
      const tags = example.tags ?? [];
      const outputTags = tags.filter((tag) => tag.startsWith('output:'));
      if (outputTags.length > 0 && !outputTags.some((tag) => tag === `output:${section}`)) {
        return false;
      }
      if (
        benchSet === 'holdout' &&
        example.selection_key &&
        selectionKeyBenchSet(example.selection_key) === 'holdout'
      ) {
        return false;
      }
      return true;
    })
    .map((example, index) => {
      const tags = example.tags ?? [];
      const score = tags.filter((tag) => tagMatches(tag, context, section)).length;
      return { example, score, index };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const picked: TemplateExample[] = [];
  const usedGroups = new Set<string>();
  let chars = 0;
  for (const { example } of candidates) {
    if (picked.length >= maxExamples) break;
    const size = exampleChars(example);
    if (picked.length > 0 && chars + size > maxChars) continue;
    const group =
      (example.tags ?? []).find((tag) => tag.startsWith('source_family:')) ??
      (example.tags ?? []).find((tag) => tag.startsWith('event_type:')) ??
      '';
    // Lượt đầu lấy ví dụ khớp nhất; các lượt sau ưu tiên nhóm chưa dùng.
    if (picked.length > 0 && usedGroups.has(group) && picked.length < 2) continue;
    picked.push(example);
    usedGroups.add(group);
    chars += size;
  }
  // Nếu bộ lọc đa dạng làm thiếu, lấp bằng ứng viên còn lại trong trần.
  if (picked.length < maxExamples) {
    for (const { example } of candidates) {
      if (picked.length >= maxExamples) break;
      if (picked.includes(example)) continue;
      const size = exampleChars(example);
      if (picked.length > 0 && chars + size > maxChars) continue;
      picked.push(example);
      chars += size;
    }
  }
  return picked;
}
