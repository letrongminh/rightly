import type { Db } from '../db/connect.ts';
import type { SelectConfig } from '../worker/config.ts';
import { foldName } from './resolve.ts';
import { loadRunRecords, recordIdsByExternal } from './records.ts';
import type { SelectConfigFiles, SelectRecordInput } from './select.ts';
import { selectRecords } from './select.ts';
import type { Llm } from './select.ts';

/** Mục lựa chọn tay trong `config/selection/<nguồn>.json`. */
export interface SelectionEntry {
  entity: string;
  name: string;
  lane?: string;
  ids: string[];
  tags?: string[];
  opp?: unknown;
}

export interface SelectionFile {
  source: string;
  run: string;
  entries?: SelectionEntry[];
  topics?: unknown[];
}

export interface BenchRow {
  sourceId: string;
  runId: string;
  records: number;
  human: number;
  llm: number;
  intersection: number;
  /** |H∩L| / |H|; 1 khi người không chọn tin nào (không có gì để bỏ sót). */
  recall: number;
  /** |L\H| / |L|; 0 khi LLM không chọn gì. */
  falsePublish: number;
  entityEvaluated: number;
  entityAgree: number;
  /** Tỉ lệ khớp tên thực thể trên H∩L; null khi không có gì để so. */
  entityAgreement: number | null;
  quarantined: number;
  quarantineReasons: Record<string, number>;
  tokensIn: number;
  tokensOut: number;
  promptVersion: string | null;
  error: string | null;
  /** Nguồn bị bỏ khỏi bộ đo (vd `feed_off`: nguồn không lên thẻ). */
  skipped: string | null;
  /** Cặp tên người gắn / tên LLM lệch nhau, để xem khi chỉnh prompt. */
  entityMismatches: { human: string; llm: string }[];
}

export interface BenchThresholds {
  minRecall: number;
  maxFalsePublish: number;
}

export interface BenchTotals {
  sources: number;
  human: number;
  llm: number;
  intersection: number;
  recall: number;
  falsePublish: number;
  entityEvaluated: number;
  entityAgree: number;
  entityAgreement: number | null;
  quarantined: number;
  tokensIn: number;
  tokensOut: number;
  pass: boolean;
  errors: number;
}

export interface BenchOptions {
  selections: SelectionFile[];
  llm: Llm;
  select: SelectConfig;
  /** Phần token giữ cho compose; bộ đo select cũng không được ăn vào phần này. */
  compose?: { reserveTokens?: number };
  now: Date;
  packId?: string;
  modelVersion?: string;
  /** Nhập dữ liệu lần chạy nếu DB chưa có bản ghi (CLI truyền import-data). */
  ensureImported?: (sourceId: string, runId: string) => void;
  config?: SelectConfigFiles;
  log?: (message: string) => void;
}

export interface BenchReport {
  generatedAt: string;
  thresholds: BenchThresholds;
  rows: BenchRow[];
  totals: BenchTotals;
}

function emptyRow(selection: SelectionFile): BenchRow {
  return {
    sourceId: selection.source,
    runId: selection.run,
    records: 0,
    human: 0,
    llm: 0,
    intersection: 0,
    recall: 0,
    falsePublish: 0,
    entityEvaluated: 0,
    entityAgree: 0,
    entityAgreement: null,
    quarantined: 0,
    quarantineReasons: {},
    tokensIn: 0,
    tokensOut: 0,
    promptVersion: null,
    error: null,
    skipped: null,
    entityMismatches: [],
  };
}

function ratio(numerator: number, denominator: number, empty: number): number {
  return denominator === 0 ? empty : numerator / denominator;
}

/**
 * Chạy `select` trên đúng lần chạy mà người đã chọn tay, rồi so:
 * H = bản ghi của các `ids` người chọn, L = đề xuất `publish: true` của LLM.
 * Chỉ đọc DB + gọi `llm` được truyền vào (không tự gọi mạng).
 */
export async function runBench(db: Db, options: BenchOptions): Promise<BenchReport> {
  const packId = options.packId ?? 'tu-van-ai';
  const thresholds: BenchThresholds = {
    minRecall: options.select.bench.minRecall,
    maxFalsePublish: options.select.bench.maxFalsePublish,
  };
  const rows: BenchRow[] = [];

  for (const selection of options.selections) {
    const row = emptyRow(selection);
    rows.push(row);
    const entries = Array.isArray(selection.entries) ? selection.entries : [];
    if (entries.length === 0) {
      row.error = 'no_entries';
      continue;
    }

    try {
      let records: SelectRecordInput[] = loadRunRecords(db, selection.source, selection.run);
      if (records.length === 0) {
        options.ensureImported?.(selection.source, selection.run);
        records = loadRunRecords(db, selection.source, selection.run);
      }
      row.records = records.length;
      if (records.length === 0) {
        row.error = 'no_records';
        continue;
      }

      const externalIds = [...new Set(entries.flatMap((entry) => entry.ids.map(String)))];
      const idMap = recordIdsByExternal(db, selection.source, selection.run, externalIds);
      const humanNameByRecord = new Map<string, string>();
      const human = new Set<string>();
      for (const entry of entries) {
        for (const externalId of entry.ids.map(String)) {
          for (const recordId of idMap.get(externalId) ?? []) {
            human.add(recordId);
            if (!humanNameByRecord.has(recordId)) humanNameByRecord.set(recordId, entry.name);
          }
        }
      }
      row.human = human.size;

      const result = await selectRecords(
        db,
        { sourceId: selection.source, runId: selection.run, records },
        {
          llm: options.llm,
          packId,
          now: options.now,
          select: options.select,
          compose: options.compose,
          modelVersion: options.modelVersion,
          config: options.config,
          log: options.log,
        },
      );

      if (result.stoppedReason === 'feed_off') {
        row.skipped = 'feed_off';
        continue;
      }
      row.tokensIn = result.tokensIn;
      row.tokensOut = result.tokensOut;
      row.promptVersion = result.promptVersion;
      row.quarantined = result.quarantined.length;
      for (const card of result.quarantined) {
        const key = card.reason;
        row.quarantineReasons[key] = (row.quarantineReasons[key] ?? 0) + 1;
      }

      const llmIds = new Set<string>();
      for (const proposal of result.selected) {
        for (const recordId of proposal.recordIds) llmIds.add(recordId);
      }
      row.llm = llmIds.size;
      let intersection = 0;
      for (const id of llmIds) if (human.has(id)) intersection += 1;
      row.intersection = intersection;
      row.recall = ratio(intersection, human.size, 1);
      row.falsePublish = ratio(llmIds.size - intersection, llmIds.size, 0);

      for (const proposal of result.selected) {
        if (!proposal.recordIds.some((id) => human.has(id))) continue;
        row.entityEvaluated += 1;
        const names = proposal.recordIds
          .map((id) => humanNameByRecord.get(id))
          .filter((name): name is string => name !== undefined);
        const foldedEntity = foldName(proposal.entityName);
        if (names.some((name) => foldName(name) === foldedEntity)) row.entityAgree += 1;
        else row.entityMismatches.push({ human: names[0] ?? '', llm: proposal.entityName });
      }
      row.entityAgreement = row.entityEvaluated === 0 ? null : row.entityAgree / row.entityEvaluated;
    } catch (error) {
      row.error = error instanceof Error ? error.message : String(error);
    }
  }

  const usable = rows.filter((row) => row.error === null && row.skipped === null);
  const sum = (pick: (row: BenchRow) => number): number =>
    usable.reduce((total, row) => total + pick(row), 0);
  const human = sum((row) => row.human);
  const llm = sum((row) => row.llm);
  const intersection = sum((row) => row.intersection);
  const entityEvaluated = sum((row) => row.entityEvaluated);
  const entityAgree = sum((row) => row.entityAgree);
  const recall = ratio(intersection, human, 1);
  const falsePublish = ratio(llm - intersection, llm, 0);
  const totals: BenchTotals = {
    sources: usable.length,
    human,
    llm,
    intersection,
    recall,
    falsePublish,
    entityEvaluated,
    entityAgree,
    entityAgreement: entityEvaluated === 0 ? null : entityAgree / entityEvaluated,
    quarantined: sum((row) => row.quarantined),
    tokensIn: sum((row) => row.tokensIn),
    tokensOut: sum((row) => row.tokensOut),
    pass:
      rows.every((row) => row.error === null) &&
      recall >= thresholds.minRecall &&
      falsePublish <= thresholds.maxFalsePublish,
    errors: rows.filter((row) => row.error !== null).length,
  };

  return {
    generatedAt: options.now.toISOString(),
    thresholds,
    rows,
    totals,
  };
}
