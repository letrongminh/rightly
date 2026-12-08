import { maskPii } from '../select/select.ts';
import { sha256Hex } from '../worker/common.ts';
import { numberMentions } from './grounding.ts';
import { namesNeedingEvidence } from './grounding.ts';
import { allSentences, extractComposeJson } from './parse.ts';
import { TEXT_FIELDS, textFieldEntries } from './fields.ts';
import type {
  ComposeIssue,
  ComposeOutput,
  ComposeRecord,
  ContentTemplate,
  Sentence,
} from './types.ts';

export interface VerifierSpan {
  recordId: string;
  field: string;
  start: number;
  end: number;
  evidence: string;
}

export interface VerifierSentence {
  index: number;
  text: string;
  recordIds: string[];
  valueFields: { recordId: string; field: string }[];
  entityRefs: string[];
  /** Ý chính (`y_chinh`): câu không đạt chỉ bị bỏ, không chặn cả thẻ. */
  keyPoint?: boolean;
}

export interface VerifierPrompt {
  prompt: string;
  promptHash: string;
  /** Chữ đúng như prompt nhìn thấy, để đối chiếu offset. */
  fields: Map<string, Record<string, string>>;
  /** Chỉ câu Tóm tắt + Nhận định; tiêu đề KHÔNG gửi Auditor (F1). */
  sentences: VerifierSentence[];
  /** Mã đầy đủ hay mã ngắn → mã ngắn, để chấp nhận cả hai dạng LLM trả về. */
  idAliases?: Map<string, string>;
}

export interface Verdict {
  index: number;
  spans: VerifierSpan[];
  verdict: 'supported' | 'unsupported' | 'contradicted';
}

export interface VerdictResult {
  issues: ComposeIssue[];
  verdicts: Verdict[];
  /** Lỗi hạ tầng (0 phán quyết / sai khuôn) — thử lại một lần rồi hoãn `audit_infra`. */
  infra: boolean;
  /** Các câu ý chính đã đạt kiểm chéo, kèm đoạn chứng đã định vị. */
  keyPointVerdicts: Verdict[];
}

const VERIFIER_FRAME = `Bạn là Auditor của RIGHTLY. Bạn đọc NGUỒN trước, rồi mới đọc các câu đã viết.
Bạn không tin lời dẫn của vai Viết; mỗi câu chỉ được coi là supported khi có đoạn nguồn nguyên văn làm chứng.
Tiêu đề KHÔNG gửi cho bạn: bộ kiểm máy giữ tiêu đề.
Với MỖI câu, trả về một mảng "spans" (có thể rỗng) gồm các đoạn chứng từ một hay nhiều bản ghi:
- record_id: mã ngắn r1…rN trong NGUỒN;
- field: title | text | quote | org_name;
- start, end: vị trí ký tự trong đúng trường đó (tính từ 0, end không gồm ký tự cuối);
- evidence: đúng chuỗi con từ start đến end (nguyên văn).
Mỗi đoạn chứng là một cụm hay một mệnh đề liền (thường 3–25 từ) chứa số/tên cần chứng; không tách từng từ.
Tối đa 4 đoạn cho mỗi câu.
Câu đạt khi MỌI số và MỌI tên trong câu nằm trong HỢP các đoạn chứng. Câu chỉ diễn đạt lại, không có số/tên, được qua dù spans rỗng.
Trả về DUY NHẤT một khối JSON viết gọn trên một dòng, không thụt lề:
{"verdicts":[{"index":0,"spans":[{"record_id":"r1","field":"text","start":0,"end":12,"evidence":"…"}],"verdict":"supported"}]}
verdict: supported | unsupported | contradicted. Không trả 0 phán quyết.`;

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
  // F1: tiêu đề do bộ kiểm máy giữ, không gửi Auditor.
  const bodySentences = [...input.output.tomTat, ...input.output.nhanDinh];
  // Ý chính đi sau Tóm tắt + Nhận định; chỉ số lệch đúng phần thân để ghép kết quả.
  const keyPointSentences = input.output.yChinh ?? [];
  const verifierSentences = [...bodySentences, ...keyPointSentences];
  const sentencesPayload: VerifierSentence[] = verifierSentences.map((sentence, index) => {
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
      keyPoint: index >= bodySentences.length,
    };
  });
  const data = {
    template: {
      id: input.template.id,
      version: input.template.version,
      rules:
        input.template.verifierRules && input.template.verifierRules.length > 0
          ? input.template.verifierRules
          : input.template.rules,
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

Template kiểm chéo: ${input.template.resolvedId ?? `${input.template.id}@${input.template.version}`}
Luật:
${(input.template.verifierRules ?? input.template.rules).map((rule) => `- ${rule}`).join('\n')}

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

function issue(message: string, offendingText?: string, warning = false): ComposeIssue {
  return offendingText === undefined
    ? { check: 'verifier', message, warning }
    : { check: 'verifier', message, offendingText, warning };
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
  if ([...forms].some((form) => hasToken(lower, form.toLowerCase()))) return true;
  // So theo giá trị, cùng bộ đọc số với kiểm máy: "1.800" (vi) = "1,800" (en),
  // "5,6" = "$5.6B" (hậu tố đơn vị chưa quy đổi ở cả hai phía, xem 07 rào B1e+).
  return numberMentions(span).some((other) => Math.abs(other.value - mention.value) < 1e-9);
}

function spanTexts(verdict: Verdict): string[] {
  return verdict.spans.map((span) => span.evidence);
}

function inAnySpan(text: string, spans: string[], ignore: string[] = []): boolean {
  const haystack = spans.join('\n').toLowerCase();
  const lower = text.toLowerCase();
  if (ignore.some((value) => value.length > 0 && value.toLowerCase().includes(lower))) return true;
  return haystack.includes(lower);
}

/** Đọc một span; trả null nếu không phải đoạn chứng nguyên văn hợp lệ. */
function parseSpan(
  raw: unknown,
  prompt: VerifierPrompt,
  sentence: VerifierSentence,
): VerifierSpan | null {
  if (!isObject(raw)) return null;
  const rawRecordId = String(raw.record_id ?? '');
  const recordId = prompt.idAliases?.get(rawRecordId) ?? rawRecordId;
  if (!sentence.recordIds.includes(recordId)) return null;
  const fields = prompt.fields.get(recordId);
  const field = String(raw.field ?? '');
  if (!fields || !(TEXT_FIELDS as readonly string[]).includes(field) || !fields[field]) return null;
  const text = fields[field] as string;
  const evidence = typeof raw.evidence === 'string' ? raw.evidence : null;
  if (evidence === null || evidence.length === 0) return null;
  const start = Number(raw.start);
  const end = Number(raw.end);
  if (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 0 &&
    end > start &&
    end <= text.length &&
    text.slice(start, end) === evidence
  ) {
    return { recordId, field, start, end, evidence };
  }
  // LLM đếm vị trí kém hay đổi dấu gạch/nháy/khoảng trắng: định vị theo nội dung.
  // Đoạn chứng luôn là chữ cắt từ trường thật, nên khớp ở đâu trong trường cũng
  // không thêm sự thật nào ngoài trường (kiểm số/tên vẫn chạy trên đoạn cắt này).
  const located = locateEvidence(text, evidence, Number.isInteger(start) ? start : 0);
  if (!located) return null;
  return { recordId, field, start: located.start, end: located.end, evidence: text.slice(located.start, located.end) };
}

const DASH_CLASS = '[-\u2010-\u2015\u2212]';
const QUOTE_CLASS = '["\'\u2018\u2019\u201C\u201D]';

/** Tìm `evidence` trong `text`, coi các dấu gạch, dấu nháy, khoảng trắng là tương đương; chọn chỗ gần `hint` nhất. */
export function locateEvidence(text: string, evidence: string, hint = 0): { start: number; end: number } | null {
  const trimmed = evidence.trim();
  if (trimmed.length === 0) return null;
  let pattern = '';
  for (const char of trimmed) {
    if (/\s/u.test(char)) {
      if (!pattern.endsWith('\\s+')) pattern += '\\s+';
    } else if (/[-\u2010-\u2015\u2212]/u.test(char)) pattern += DASH_CLASS;
    else if (/["'\u2018\u2019\u201C\u201D]/u.test(char)) pattern += QUOTE_CLASS;
    else pattern += char.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  }
  let best: { start: number; end: number } | null = null;
  for (const match of text.matchAll(new RegExp(pattern, 'gu'))) {
    const at = match.index ?? 0;
    const candidate = { start: at, end: at + match[0].length };
    if (!best || Math.abs(at - hint) < Math.abs(best.start - hint)) best = candidate;
  }
  return best;
}

/**
 * Kiểm phán quyết của Auditor (F1, 07 §0.5 mục 1):
 * - mỗi câu có thể có NHIỀU đoạn chứng, từ nhiều bản ghi; số/tên chỉ cần nằm
 *   trong HỢP các đoạn;
 * - câu `unsupported` không có số/tên chỉ ghi nhận (warning), không chặn;
 * - câu `contradicted`, hoặc thiếu chứng cho một số/tên, mới chặn;
 * - 0 phán quyết hay sai khuôn là lỗi hạ tầng.
 */
export function validateVerdicts(
  raw: unknown,
  prompt: VerifierPrompt,
  genericNames: string[],
  entityName = '',
): VerdictResult {
  const issues: ComposeIssue[] = [];
  const byIndex = new Map<number, Verdict>();
  if (!isObject(raw) || !Array.isArray(raw.verdicts)) {
    return {
      issues: [issue('LLM kiểm chéo sai khuôn: thiếu mảng verdicts')],
      verdicts: [],
      infra: true,
      keyPointVerdicts: [],
    };
  }
  const rawVerdicts = raw.verdicts as unknown[];
  if (rawVerdicts.length === 0) {
    return {
      issues: [issue('LLM kiểm chéo không trả phán quyết nào')],
      verdicts: [],
      infra: true,
      keyPointVerdicts: [],
    };
  }

  let infra = false;
  for (const item of rawVerdicts) {
    if (!isObject(item)) {
      issues.push(issue('mỗi phán quyết phải là object'));
      infra = true;
      continue;
    }
    const index = Number(item.index);
    const verdict = String(item.verdict ?? '');
    if (!Number.isInteger(index) || index < 0 || index >= prompt.sentences.length) {
      issues.push(issue(`index không hợp lệ: ${String(item.index)}`));
      infra = true;
      continue;
    }
    if (!['supported', 'unsupported', 'contradicted'].includes(verdict)) {
      issues.push(issue(`verdict không hợp lệ ở câu ${index}: ${verdict}`));
      infra = true;
      continue;
    }
    const sentence = prompt.sentences[index];
    if (!sentence) continue;
    // Nhận cả dạng mảng `spans` (B1d3) và dạng phẳng cũ (một span), để log cũ đọc được.
    const rawSpans = Array.isArray(item.spans)
      ? (item.spans as unknown[])
      : item.record_id !== undefined
        ? [item]
        : null;
    if (rawSpans === null) {
      issues.push(issue(`câu ${index}: thiếu mảng spans`));
      infra = true;
      continue;
    }
    const spans: VerifierSpan[] = [];
    for (const rawSpan of rawSpans) {
      const parsed = parseSpan(rawSpan, prompt, sentence);
      if (parsed) spans.push(parsed);
      else {
        // Đoạn không có trong trường thì bỏ, không chặn: số/tên của câu vẫn phải nằm
        // trong hợp các đoạn hợp lệ còn lại (kiểm bên dưới).
        issues.push(issue(`câu ${index}: một đoạn chứng không phải nguyên văn của trường được tham chiếu; bỏ đoạn này`, undefined, true));
      }
    }
    byIndex.set(index, {
      index,
      spans,
      verdict: verdict as Verdict['verdict'],
    });
  }

  const keyPointVerdicts: Verdict[] = [];
  for (const sentence of prompt.sentences) {
    const keyPoint = sentence.keyPoint === true;
    const verdict = byIndex.get(sentence.index);
    const numbers = numberMentions(sentence.text);
    const names = namesNeedingEvidence(sentence.text, genericNames).filter(
      (name) => !(entityName.length > 0 && entityName.toLowerCase().includes(name.toLowerCase())),
    );
    const requiresEvidence = numbers.length > 0 || names.length > 0;
    if (!verdict) {
      issues.push(
        requiresEvidence || keyPoint
          ? issue(
              `câu ${sentence.index} không có đoạn chứng hợp lệ → unsupported`,
              sentence.text,
              keyPoint,
            )
          : issue(`câu ${sentence.index} không có đoạn chứng; câu không có số/tên nên chỉ ghi nhận`, sentence.text, true),
      );
      continue;
    }
    if (verdict.verdict === 'contradicted') {
      issues.push(issue(`câu ${sentence.index} bị kiểm chéo đánh contradicted`, sentence.text, keyPoint));
      continue;
    }
    const spans = spanTexts(verdict);
    const missingNumbers = numbers.filter(
      (mention) => !spans.some((span) => numberInSpan(mention, span)),
    );
    if (missingNumbers.length > 0) {
      issues.push(
        issue(
          `câu ${sentence.index}: số "${missingNumbers[0]?.raw ?? ''}" không nằm trong hợp các đoạn chứng`,
          sentence.text,
          keyPoint,
        ),
      );
      continue;
    }
    const missingNames = names.filter((name) => !inAnySpan(name, spans, [entityName]));
    if (missingNames.length > 0) {
      issues.push(
        issue(
          `câu ${sentence.index}: tên "${missingNames[0] ?? ''}" không nằm trong hợp các đoạn chứng`,
          sentence.text,
          keyPoint,
        ),
      );
      continue;
    }
    if (verdict.verdict === 'unsupported') {
      issues.push(
        requiresEvidence || keyPoint
          ? issue(`câu ${sentence.index} bị kiểm chéo đánh unsupported`, sentence.text, keyPoint)
          : issue(`câu ${sentence.index} bị đánh unsupported nhưng không có số/tên; chỉ ghi nhận`, sentence.text, true),
      );
      continue;
    }
    // Ý chính: phải có ít nhất một đoạn nguồn nguyên văn để người đọc bấm mở;
    // câu không có nguồn để mở thì bỏ, không chặn thẻ.
    if (keyPoint && verdict.spans.length === 0) {
      issues.push(
        issue(`câu ${sentence.index} (ý chính) không có đoạn chứng nguyên văn; bỏ ý này`, sentence.text, true),
      );
      continue;
    }
    if (keyPoint) keyPointVerdicts.push(verdict);
  }

  return { issues, verdicts: [...byIndex.values()], infra, keyPointVerdicts };
}

/** Đọc JSON phán quyết từ chữ LLM; lỗi đọc là lỗi hạ tầng. */
export function parseVerdicts(
  text: string,
  prompt: VerifierPrompt,
  genericNames: string[],
  entityName = '',
): VerdictResult {
  let raw: unknown;
  try {
    raw = extractComposeJson(text);
  } catch {
    return { issues: [issue('JSON kiểm chéo không đọc được')], verdicts: [], infra: true, keyPointVerdicts: [] };
  }
  return validateVerdicts(raw, prompt, genericNames, entityName);
}

/** Số trong tiêu đề phải có trong một câu tóm tắt đã đạt; tên phải là thực thể hoặc nguyên văn nguồn. */
export function titleIssues(input: {
  title: Sentence;
  records: ComposeRecord[];
  genericNames: string[];
  entityName: string;
  passingSentences: string[];
}): ComposeIssue[] {
  const issues: ComposeIssue[] = [];
  const passing = input.passingSentences.join('\n');
  for (const mention of numberMentions(input.title.text)) {
    const found = numberMentions(passing).some(
      (other) => Math.abs(other.value - mention.value) < 1e-9,
    );
    if (!found) {
      issues.push(
        issue(
          `số "${mention.raw}" trong tiêu đề không xuất hiện ở câu tóm tắt nào đã đạt`,
          mention.raw,
        ),
      );
    }
  }
  const referenced =
    input.title.valueRefs.length > 0
      ? input.records.filter((record) =>
          input.title.valueRefs.some((ref) => ref.recordId === record.recordId),
        )
      : input.records;
  const source = referenced
    .flatMap((record) => textFieldEntries(record).map(([, value]) => value))
    .join('\n')
    .toLowerCase();
  for (const name of namesNeedingEvidence(input.title.text, input.genericNames)) {
    const lower = name.toLowerCase();
    if (input.entityName.toLowerCase().includes(lower)) continue;
    if (source.includes(lower)) continue;
    issues.push(
      issue(
        `tên "${name}" trong tiêu đề không phải thực thể của tin và không có nguyên văn trong nguồn`,
        name,
      ),
    );
  }
  return issues;
}

export { hasToken as verifierHasToken, spanTexts as verifierSpanTexts };
