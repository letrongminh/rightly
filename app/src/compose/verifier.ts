import { maskPii } from '../select/select.ts';
import { sha256Hex } from '../worker/common.ts';
import { namesNeedingEvidence, numberMentions } from './grounding.ts';
import { allSentences, extractComposeJson } from './parse.ts';
import { TEXT_FIELDS } from './fields.ts';
import type {
  ComposeIssue,
  ComposeOutput,
  ComposeRecord,
  ContentTemplate,
  Sentence,
} from './types.ts';

export interface VerifierSentence {
  index: number;
  text: string;
  recordIds: string[];
  valueFields: { recordId: string; field: string }[];
  entityRefs: string[];
}

export interface VerifierPrompt {
  prompt: string;
  promptHash: string;
  /** Chữ đúng như prompt nhìn thấy, để đối chiếu offset. */
  fields: Map<string, Record<string, string>>;
  sentences: VerifierSentence[];
  /** Mã đầy đủ hay mã ngắn → mã ngắn, để chấp nhận cả hai dạng LLM trả về. */
  idAliases?: Map<string, string>;
}

export interface Verdict {
  index: number;
  record_id: string;
  field: string;
  start: number;
  end: number;
  evidence: string;
  verdict: 'supported' | 'unsupported' | 'contradicted';
}

const VERIFIER_FRAME = `Bạn là người kiểm chéo của RIGHTLY. Bạn đọc NGUỒN trước, rồi mới đọc các câu đã viết.
Bạn không tin lời dẫn của vai Viết; mỗi câu chỉ được coi là supported khi có đoạn nguồn nguyên văn làm chứng.
Với MỖI câu, chọn một trường chữ của một bản ghi được tham chiếu và trả về:
- start, end: vị trí ký tự trong đúng trường đó (tính từ 0, end không gồm ký tự cuối);
- evidence: đúng chuỗi con từ start đến end (nguyên văn);
- verdict: supported | unsupported | contradicted.
Mọi số và tên trong câu phải nằm trong đoạn chứng. Không có đoạn chứng hợp lệ thì câu là unsupported.
Trả về DUY NHẤT một khối JSON:
{"verdicts":[{"index":0,"record_id":"r1","field":"text","start":0,"end":12,"evidence":"…","verdict":"supported"}]}`;

function clip(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

function fieldsOf(record: ComposeRecord): Record<string, string> {
  const out: Record<string, string> = {};
  const entries: [string, string | null | undefined][] = [
    ['title', record.title],
    ['text', record.text],
    ['quote', record.quote],
    ['org_name', record.orgName],
  ];
  for (const [field, value] of entries) {
    if (typeof value === 'string' && value.length > 0) {
      out[field] = clip(maskPii(value), 2000);
    }
  }
  return out;
}

function sentenceRefIds(sentence: Sentence): string[] {
  return [...new Set(sentence.valueRefs.map((ref) => ref.recordId))];
}

export function buildVerifierPrompt(input: {
  template: ContentTemplate;
  records: ComposeRecord[];
  output: ComposeOutput;
  shortIds: Map<string, string>;
}): VerifierPrompt {
  const ordered = [...input.records].sort((a, b) => a.recordId.localeCompare(b.recordId));
  const fields = new Map<string, Record<string, string>>();
  const recordsPayload = ordered.map((record) => {
    const shortId = input.shortIds.get(record.recordId) ?? record.recordId;
    const recordFields = fieldsOf(record);
    fields.set(shortId, recordFields);
    // Chỉ đưa mã ngắn: đưa cả mã đầy đủ thì LLM trả mã đầy đủ và mọi câu bị chặn (bench 05/12/2026).
    return { id: shortId, fields: recordFields };
  });
  const allShortIds = ordered.map(
    (record) => input.shortIds.get(record.recordId) ?? record.recordId,
  );
  const sentencesPayload: VerifierSentence[] = allSentences(input.output).map((sentence, index) => {
    const refs = sentenceRefIds(sentence).map(
      (recordId) => input.shortIds.get(recordId) ?? recordId,
    );
    return {
      index,
      text: sentence.text,
      recordIds: refs.length > 0 ? refs : allShortIds,
      valueFields: sentence.valueRefs.map((ref) => ({
        recordId: ref.recordId,
        field: ref.field,
      })),
      entityRefs: sentence.entityRefs,
    };
  });
  // Nguồn đặt TRƯỚC chữ đã viết (07 §5.1).
  const data = {
    template: {
      id: input.template.id,
      version: input.template.version,
      rules: input.template.rules,
    },
    sources: recordsPayload,
    sentences: sentencesPayload.map((sentence) => ({
      index: sentence.index,
      text: sentence.text,
      record_ids: sentence.recordIds
        .map((recordId) => input.shortIds.get(recordId) ?? recordId)
        .sort((a, b) => a.localeCompare(b)),
    })),
  };
  const prompt = `${VERIFIER_FRAME}

Template kiểm chéo: ${input.template.id}@${input.template.version}
Luật:
${input.template.rules.map((rule) => `- ${rule}`).join('\n')}

<<<DATA
${JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')}
DATA>>>`;
  const idAliases = new Map<string, string>();
  for (const record of ordered) {
    const shortId = input.shortIds.get(record.recordId) ?? record.recordId;
    idAliases.set(record.recordId, shortId);
    idAliases.set(shortId, shortId);
  }
  return {
    prompt,
    promptHash: sha256Hex(prompt),
    fields,
    sentences: sentencesPayload,
    idAliases,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function issue(message: string, offendingText?: string): ComposeIssue {
  return offendingText === undefined
    ? { check: 'verifier', message }
    : { check: 'verifier', message, offendingText };
}

/** Khớp nguyên token: "1" không khớp trong "2016" (Claude review B1d2). */
function hasToken(hay: string, needle: string): boolean {
  if (needle.length === 0) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'u').test(hay);
}

function numberInSpan(mention: { raw: string; value: number; kind: 'digit' | 'word' }, span: string): boolean {
  const lower = span.toLowerCase();
  if (hasToken(lower, mention.raw.toLowerCase())) return true;
  if (mention.kind === 'word') {
    return new RegExp(`(^|[^\\p{L}\\p{N}])${String(mention.value).replace('.', '\\.')}([^\\p{L}\\p{N}]|$)`, 'u').test(
      span,
    );
  }
  const forms = new Set<string>([
    String(mention.value),
    mention.raw.replace(/[.,]/gu, ''),
  ]);
  return [...forms].some((form) => hasToken(lower, form.toLowerCase()));
}

/**
 * Kiểm phán quyết của LLM kiểm chéo: đoạn chứng phải là chuỗi con nguyên văn
 * đúng trường, offset khớp chữ, và mọi số/tên trong câu nằm trong đoạn chứng.
 * Câu không có đoạn chứng hợp lệ → `unsupported` (07 §0.4 mục 1).
 */
export function validateVerdicts(
  raw: unknown,
  prompt: VerifierPrompt,
  genericNames: string[],
  entityName = '',
): { issues: ComposeIssue[]; verdicts: Verdict[] } {
  const issues: ComposeIssue[] = [];
  const byIndex = new Map<number, Verdict>();
  const rawVerdicts =
    isObject(raw) && Array.isArray(raw.verdicts) ? (raw.verdicts as unknown[]) : [];
  if (rawVerdicts.length === 0) {
    return { issues: [issue('LLM kiểm chéo không trả phán quyết nào')], verdicts: [] };
  }

  for (const item of rawVerdicts) {
    if (!isObject(item)) {
      issues.push(issue('mỗi phán quyết phải là object'));
      continue;
    }
    const index = Number(item.index);
    const verdict = String(item.verdict ?? '');
    if (!Number.isInteger(index) || index < 0 || index >= prompt.sentences.length) {
      issues.push(issue(`index không hợp lệ: ${String(item.index)}`));
      continue;
    }
    if (!['supported', 'unsupported', 'contradicted'].includes(verdict)) {
      issues.push(issue(`verdict không hợp lệ ở câu ${index}: ${verdict}`));
      continue;
    }
    const sentence = prompt.sentences[index];
    if (!sentence) continue;
    const rawRecordId = String(item.record_id ?? '');
    const recordId = prompt.idAliases?.get(rawRecordId) ?? rawRecordId;
    if (!sentence.recordIds.includes(recordId)) {
      issues.push(
        issue(
          `câu ${index}: record_id "${recordId}" không được câu tham chiếu`,
          recordId,
        ),
      );
      continue;
    }
    const fields = prompt.fields.get(recordId);
    const field = String(item.field ?? '');
    if (!fields || !(TEXT_FIELDS as readonly string[]).includes(field) || !fields[field]) {
      issues.push(issue(`câu ${index}: trường "${field}" không có trong bản ghi ${recordId}`, field));
      continue;
    }
    const text = fields[field] as string;
    const evidence = typeof item.evidence === 'string' ? item.evidence : null;
    let start = Number(item.start);
    let end = Number(item.end);
    // LLM đếm vị trí ký tự kém: nếu đoạn chứng là chuỗi con NGUYÊN VĂN của trường thì
    // code tự định vị (vẫn chặt: phải khớp từng ký tự). Đoạn chứng ngắn hơn 8 ký tự không
    // được tự định vị, tránh khớp tình cờ.
    if (evidence !== null && evidence.length >= 8 && text.slice(start, end) !== evidence) {
      const at = text.indexOf(evidence);
      if (at >= 0) {
        start = at;
        end = at + evidence.length;
      }
    }
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      end <= start ||
      end > text.length
    ) {
      issues.push(issue(`câu ${index}: offset ${start}–${end} nằm ngoài trường ${recordId}.${field}`));
      continue;
    }
    const span = text.slice(start, end);
    if (evidence === null || evidence !== span) {
      issues.push(
        issue(
          `câu ${index}: evidence không khớp đoạn chứng ${recordId}.${field}[${start},${end}]`,
          evidence ?? '',
        ),
      );
      continue;
    }
    byIndex.set(index, {
      index,
      record_id: recordId,
      field,
      start,
      end,
      evidence: span,
      verdict: verdict as Verdict['verdict'],
    });
  }

  for (const sentence of prompt.sentences) {
    const verdict = byIndex.get(sentence.index);
    if (!verdict) {
      issues.push(issue(`câu ${sentence.index} không có đoạn chứng hợp lệ → unsupported`, sentence.text));
      continue;
    }
    if (verdict.verdict !== 'supported') {
      issues.push(
        issue(
          `câu ${sentence.index} bị kiểm chéo đánh ${verdict.verdict}`,
          sentence.text,
        ),
      );
      continue;
    }
    const span = verdict.evidence;
    const missingNumbers = numberMentions(sentence.text).filter(
      (mention) => !numberInSpan(mention, span),
    );
    if (missingNumbers.length > 0) {
      issues.push(
        issue(
          `câu ${sentence.index}: số "${missingNumbers[0]?.raw ?? ''}" không nằm trong đoạn chứng`,
          sentence.text,
        ),
      );
      continue;
    }
    const missingNames = namesNeedingEvidence(sentence.text, genericNames).filter(
      (name) =>
        // Tên thực thể chuẩn đến từ lựa chọn, không phải bịa trong câu.
        !(entityName.length > 0 && entityName.toLowerCase().includes(name.toLowerCase())) &&
        !span.toLowerCase().includes(name.toLowerCase()),
    );
    if (missingNames.length > 0) {
      issues.push(
        issue(
          `câu ${sentence.index}: tên "${missingNames[0] ?? ''}" không nằm trong đoạn chứng`,
          sentence.text,
        ),
      );
    }
  }

  return { issues, verdicts: [...byIndex.values()] };
}

/** Đọc JSON phán quyết từ chữ LLM; lỗi đọc → issue verifier. */
export function parseVerdicts(
  text: string,
  prompt: VerifierPrompt,
  genericNames: string[],
  entityName = '',
): { issues: ComposeIssue[]; verdicts: Verdict[] } {
  let raw: unknown;
  try {
    raw = extractComposeJson(text);
  } catch {
    return { issues: [issue('JSON kiểm chéo không đọc được')], verdicts: [] };
  }
  return validateVerdicts(raw, prompt, genericNames, entityName);
}
