import type { ComposeIssue, ComposeOutput, Sentence, ValueRef } from './types.ts';

export function extractComposeJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = (fenced?.[1] ?? text).trim();
  try {
    return JSON.parse(candidate) as unknown;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as unknown;
      } catch {
        /* rơi xuống bad_json */
      }
    }
    throw new Error('bad_json');
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function shapeIssue(message: string, offendingText?: string): ComposeIssue {
  return { check: 'shape', message, offendingText };
}

function readValueRefs(
  value: unknown,
  path: string,
  shortIds: Set<string>,
  issues: ComposeIssue[],
): ValueRef[] {
  if (value === undefined) {
    issues.push(shapeIssue(`${path}: thiếu value_refs`));
    return [];
  }
  if (!Array.isArray(value)) {
    issues.push(shapeIssue(`${path}.value_refs phải là mảng`));
    return [];
  }
  const refs: ValueRef[] = [];
  for (const item of value) {
    if (!isObject(item) || typeof item.record_id !== 'string' || typeof item.field !== 'string') {
      issues.push(shapeIssue(`${path}.value_refs: mỗi mục phải có record_id và field`));
      continue;
    }
    if (!shortIds.has(item.record_id)) {
      issues.push(shapeIssue(`${path}.value_refs: record_id "${item.record_id}" không có trong DATA`));
      continue;
    }
    refs.push({ recordId: item.record_id, field: item.field });
  }
  return refs;
}

function readEntityRefs(value: unknown, path: string, issues: ComposeIssue[]): string[] {
  if (value === undefined) {
    issues.push(shapeIssue(`${path}: thiếu entity_refs`));
    return [];
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    issues.push(shapeIssue(`${path}.entity_refs phải là mảng chuỗi`));
    return [];
  }
  return value as string[];
}

function readSentence(
  value: unknown,
  path: string,
  shortIds: Set<string>,
  issues: ComposeIssue[],
): Sentence | null {
  if (typeof value === 'string') {
    issues.push(shapeIssue(`${path}: câu phải là object có tham chiếu, không phải chuỗi`, value));
    return null;
  }
  if (!isObject(value)) {
    issues.push(shapeIssue(`${path}: câu phải là object`));
    return null;
  }
  const text = typeof value.text === 'string' ? value.text.trim() : '';
  if (text.length === 0) {
    issues.push(shapeIssue(`${path}.text rỗng`));
    return null;
  }
  return {
    text,
    valueRefs: readValueRefs(value.value_refs, path, shortIds, issues),
    entityRefs: readEntityRefs(value.entity_refs, path, issues),
    negated: value.negated === true,
  };
}

function readSentenceList(
  value: unknown,
  path: string,
  shortIds: Set<string>,
  issues: ComposeIssue[],
): Sentence[] {
  if (value === undefined) {
    issues.push(shapeIssue(`${path}: thiếu`));
    return [];
  }
  if (typeof value === 'string') {
    issues.push(shapeIssue(`${path}: phải là mảng câu có tham chiếu, không phải chuỗi`));
    return [];
  }
  if (!Array.isArray(value) || value.length === 0) {
    issues.push(shapeIssue(`${path}: phải là mảng không rỗng`));
    return [];
  }
  const out: Sentence[] = [];
  value.forEach((item, index) => {
    const sentence = readSentence(item, `${path}[${index}]`, shortIds, issues);
    if (sentence) out.push(sentence);
  });
  return out;
}

export interface NormalizedOutput {
  output: ComposeOutput | null;
  issues: ComposeIssue[];
}

/**
 * Đọc mảng `y_chinh` một cách DỄ TÍNH: thiếu hay hỏng một ý chỉ làm ý đó bị
 * bỏ (warning), không chặn cả thẻ. Ý chính hỏng không phải lỗi của tin.
 */
export function readKeyPoints(
  value: unknown,
  shortIds: Map<string, string>,
  issues: ComposeIssue[] = [],
): Sentence[] {
  if (value === undefined || value === null) return [];
  const ids = new Set(shortIds.values());
  if (!Array.isArray(value)) {
    issues.push({
      check: 'y_chinh',
      message: 'y_chinh phải là mảng câu; bỏ toàn bộ ý chính',
      warning: true,
    });
    return [];
  }
  const local: ComposeIssue[] = [];
  const bullets: Sentence[] = [];
  value.forEach((item, index) => {
    const sentence = readSentence(item, `y_chinh[${index}]`, ids, local);
    if (sentence) bullets.push(sentence);
  });
  for (const item of local) {
    issues.push({ ...item, check: 'y_chinh', warning: true });
  }
  return bullets;
}

/**
 * Đọc khuôn ra có tham chiếu. Khuôn sai/thiếu tham chiếu → issue `shape`
 * (blocking); vẫn trả phần đọc được để bộ kiểm khác chạy và in lỗi cụ thể.
 */
export function normalizeOutput(
  raw: unknown,
  shortIds: Map<string, string>,
): NormalizedOutput {
  const issues: ComposeIssue[] = [];
  const ids = new Set(shortIds.values());
  if (!isObject(raw)) {
    return { output: null, issues: [shapeIssue('JSON trả về không phải object')] };
  }

  const rawTitle = raw.tieu_de;
  let title: Sentence | null = null;
  if (Array.isArray(rawTitle)) {
    issues.push(shapeIssue('tieu_de: phải là một câu, không phải mảng'));
    title = rawTitle.length > 0 ? readSentence(rawTitle[0], 'tieu_de[0]', ids, issues) : null;
  } else {
    title = readSentence(rawTitle, 'tieu_de', ids, issues);
  }
  const tomTat = readSentenceList(raw.tom_tat, 'tom_tat', ids, issues);
  const nhanDinh = readSentenceList(raw.nhan_dinh, 'nhan_dinh', ids, issues);
  const yChinh = readKeyPoints(raw.y_chinh, shortIds, issues);

  if (!title || tomTat.length === 0 || nhanDinh.length === 0) {
    return { output: null, issues };
  }
  return { output: { tieuDe: title, tomTat, nhanDinh, yChinh }, issues };
}

export function joinSentences(sentences: Sentence[]): string {
  return sentences.map((sentence) => sentence.text).join(' ').replace(/\s+/g, ' ').trim();
}

export function allSentences(output: ComposeOutput): Sentence[] {
  return [output.tieuDe, ...output.tomTat, ...output.nhanDinh];
}
