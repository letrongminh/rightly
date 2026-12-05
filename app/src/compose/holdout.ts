import { sha256Hex } from '../worker/common.ts';
import type { SelectionEntry, SelectionFile } from '../select/bench.ts';

export type BenchSet = 'tune' | 'holdout' | 'all';

/**
 * Chia bộ đo một cách tất định: băm `source|entity|ids` (khoá người chọn đã
 * chốt trong `config/selection/*.json`) rồi rơi vào `tune` hay `holdout`.
 * Không phụ thuộc thứ tự tệp hay thời điểm chạy; đổi bộ chọn tay thì mục đó
 * đổi bộ theo — đúng ý "holdout là phần người chưa tinh chỉnh trên đó".
 */
export function entryBenchSet(source: string, entry: SelectionEntry, tunePercent = 70): BenchSet {
  const key = [source, entry.entity, entry.ids.map(String).join(',')].join('|');
  const bucket = Number.parseInt(sha256Hex(key).slice(0, 8), 16) % 100;
  return bucket < tunePercent ? 'tune' : 'holdout';
}

export function selectionEntryInSet(
  selection: SelectionFile,
  entry: SelectionEntry,
  set: BenchSet,
): boolean {
  if (set === 'all') return true;
  return entryBenchSet(selection.source, entry) === set;
}

/** Đếm số mục mỗi bộ để in ra ở CLI. */
export function countSelectionSets(selections: SelectionFile[]): Record<BenchSet, number> {
  const out: Record<BenchSet, number> = { tune: 0, holdout: 0, all: 0 };
  for (const selection of selections) {
    for (const entry of selection.entries ?? []) {
      out[entryBenchSet(selection.source, entry)] += 1;
      out.all += 1;
    }
  }
  return out;
}

export function parseBenchSet(value: string | undefined): BenchSet {
  if (value === undefined) return 'all';
  if (value === 'tune' || value === 'holdout' || value === 'all') return value;
  throw new Error(`--set không hợp lệ: ${value} (chọn tune | holdout | all)`);
}
