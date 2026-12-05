import { existsSync, readFileSync } from 'node:fs';
import {
  attributionIssues,
  hedgeIssues,
  nameIssues,
  negationIssues,
  numberIssues,
  quoteIssues,
  timeIssues,
} from './grounding.ts';
import type {
  ComposeCheckContext,
  ComposeIssue,
  ComposeOutput,
  ComposeRecord,
  ContentTemplate,
  Sentence,
} from './types.ts';

export interface VerifyCase {
  category: string;
  /** Tên kiểm phải bắt được ca này. */
  check: 'number' | 'name' | 'negation' | 'attribution' | 'time' | 'hedge' | 'quote';
  expect: 'bad' | 'good';
  recordIds: string[];
  entityName: string;
  text: string;
  refs: { recordId: string; field: string }[];
  negated?: boolean;
  why?: string;
}

export interface VerifyFixtures {
  version: string;
  note?: string;
  records: ComposeRecord[];
  cases: VerifyCase[];
}

export interface CategoryStat {
  category: string;
  check: string;
  bad: number;
  badCaught: number;
  good: number;
  goodPassed: number;
}

const TEMPLATE: ContentTemplate = {
  id: 'kiem_cheo',
  version: 1,
  section: 'verifier',
  applies_to: { event_types: ['*'], lanes: ['*'] },
  inputs: [],
  output: {},
  rules: [],
  voice: 'verify-bench',
  examples: [],
};

function sentenceOf(testCase: VerifyCase): Sentence {
  return {
    text: testCase.text,
    valueRefs: testCase.refs.map((ref) => ({ recordId: ref.recordId, field: ref.field })),
    entityRefs: ['e1'],
    negated: testCase.negated ?? false,
  };
}

function fakeContext(records: ComposeRecord[], sentence: Sentence, entityName: string): ComposeCheckContext {
  const output: ComposeOutput = {
    tieuDe: { text: '', valueRefs: [], entityRefs: [], negated: false },
    tomTat: [sentence],
    nhanDinh: [],
  };
  return {
    raw: null,
    output,
    shapeIssues: [],
    template: TEMPLATE,
    records,
    proposal: {
      id: null,
      sourceId: records[0]?.sourceId ?? 'bench',
      runId: 'bench',
      recordIds: records.map((record) => record.recordId),
      entityId: null,
      entityName,
      lane: null,
      tags: [],
      reason: null,
    },
    shortIds: new Map(records.map((record, index) => [record.recordId, `r${index + 1}`])),
    now: new Date('2026-12-05T03:00:00.000Z'),
    genericNames: ['AI'],
    maxEventAgeDays: 9999,
  };
}

function issuesFor(
  testCase: VerifyCase,
  records: ComposeRecord[],
  genericNames: string[],
): ComposeIssue[] {
  const sentence = sentenceOf(testCase);
  switch (testCase.check) {
    case 'number':
      return numberIssues(sentence, records);
    case 'name':
      return nameIssues(sentence, records, testCase.entityName, genericNames);
    case 'negation':
      return negationIssues(sentence, records);
    case 'attribution':
      return attributionIssues(sentence, records);
    case 'time':
      return timeIssues(sentence, records);
    case 'quote':
      return quoteIssues(sentence, records);
    case 'hedge':
      return hedgeIssues(fakeContext(records, sentence, testCase.entityName), sentence);
    default:
      throw new Error(`kiểm không hỗ trợ: ${String(testCase.check)}`);
  }
}

/** Chạy toàn bộ ca kiểm máy, trả về thống kê theo nhóm. */
export function runVerifyBench(fixtures: VerifyFixtures, genericNames: string[]): CategoryStat[] {
  const byId = new Map(fixtures.records.map((record) => [record.recordId, record]));
  const stats = new Map<string, CategoryStat>();
  for (const testCase of fixtures.cases) {
    const records = testCase.recordIds.map((id) => {
      const record = byId.get(id);
      if (!record) throw new Error(`verify-bench: thiếu bản ghi ${id} cho ca ${testCase.category}`);
      return record;
    });
    const issues = issuesFor(testCase, records, genericNames);
    const detected = issues.length > 0;
    const row =
      stats.get(testCase.category) ??
      {
        category: testCase.category,
        check: testCase.check,
        bad: 0,
        badCaught: 0,
        good: 0,
        goodPassed: 0,
      };
    if (testCase.expect === 'bad') {
      row.bad += 1;
      if (detected) row.badCaught += 1;
    } else {
      row.good += 1;
      if (!detected) row.goodPassed += 1;
    }
    stats.set(testCase.category, row);
  }
  return [...stats.values()];
}

export function loadVerifyFixtures(path: string): VerifyFixtures {
  if (!existsSync(path)) throw new Error(`không thấy bộ ca kiểm: ${path}`);
  const raw = JSON.parse(readFileSync(path, 'utf8')) as VerifyFixtures;
  if (!Array.isArray(raw.records) || !Array.isArray(raw.cases)) {
    throw new Error('verify-bench: tệp phải có records và cases');
  }
  return raw;
}
