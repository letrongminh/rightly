import {
  dateFields,
  dateParts,
  KNOWN_CHANNELS,
  numberFields,
  recordChannels,
  recordText,
  TEXT_FIELDS,
  textFieldEntries,
} from './fields.ts';
import type {
  ComposeCheck,
  ComposeCheckContext,
  ComposeIssue,
  ComposeRecord,
  Sentence,
  ValueRef,
} from './types.ts';

function issue(check: string, message: string, offendingText?: string): ComposeIssue {
  return offendingText === undefined
    ? { check, message }
    : { check, message, offendingText };
}

function isSentence(value: unknown): value is Sentence {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as Sentence).text === 'string'
  );
}

function sentencesOf(context: ComposeCheckContext): Sentence[] {
  return context.output ? context.output.tomTat.filter(isSentence) : [];
}

function nhanDinhOf(context: ComposeCheckContext): Sentence[] {
  return context.output ? context.output.nhanDinh.filter(isSentence) : [];
}

function recordOfRef(records: ComposeRecord[], ref: ValueRef): ComposeRecord | null {
  return records.find((record) => record.recordId === ref.recordId) ?? null;
}

function refsOf(sentence: Sentence, records: ComposeRecord[]): ComposeRecord[] {
  const fromRefs = sentence.valueRefs
    .map((ref) => recordOfRef(records, ref))
    .filter((record): record is ComposeRecord => record !== null);
  return fromRefs.length > 0 ? fromRefs : records;
}

function sourceTextOf(sentence: Sentence, records: ComposeRecord[]): string {
  return refsOf(sentence, records)
    .map((record) => recordText(record))
    .join('\n');
}

// ===== Số: chữ số, số viết bằng chữ, ngày, tỷ lệ =====

const DIGIT_NUMBER = /\d+(?:[.,]\d+)*/gu;

const SCALES: { word: RegExp; factor: number }[] = [
  { word: /^(tỷ|tỉ)$/u, factor: 1_000_000_000 },
  { word: /^(triệu)$/u, factor: 1_000_000 },
  { word: /^(nghìn|ngàn)$/u, factor: 1_000 },
  { word: /^(trăm)$/u, factor: 100 },
];

function normaliseDigit(raw: string): number {
  const value = raw.trim();
  if (!value.includes('.') && !value.includes(',')) return Number(value);
  const both = value.includes('.') && value.includes(',');
  if (both) {
    const decimalSep = value.lastIndexOf('.') > value.lastIndexOf(',') ? '.' : ',';
    const thousandsSep = decimalSep === '.' ? ',' : '.';
    const cleaned = value.split(thousandsSep).join('').replace(decimalSep, '.');
    return Number(cleaned);
  }
  const sep = value.includes('.') ? '.' : ',';
  const parts = value.split(sep);
  if (parts.length > 2) return Number(parts.join(''));
  const after = parts[1] ?? '';
  const head = parts[0] ?? '';
  if (after.length === 3 && head !== '' && head.length <= 3) {
    return Number(parts.join(''));
  }
  return Number(value.replace(',', '.'));
}

export interface NumberMention {
  raw: string;
  value: number;
  index: number;
  kind: 'digit' | 'word';
}

const DIGIT_WORDS: Record<string, number> = {
  không: 0,
  một: 1,
  mốt: 1,
  hai: 2,
  ba: 3,
  bốn: 4,
  tư: 4,
  năm: 5,
  lăm: 5,
  nhăm: 5,
  sáu: 6,
  bảy: 7,
  bẩy: 7,
  tám: 8,
  chín: 9,
  mười: 10,
  đôi: 2,
};

const MULTIPLIER_WORDS = new Set([
  'mươi',
  'chục',
  'trăm',
  'nghìn',
  'ngàn',
  'triệu',
  'tỷ',
  'tỉ',
]);

const NUMERIC_CONTEXT_BEFORE = new Set([
  'gấp',
  'tăng',
  'giảm',
  'khoảng',
  'hơn',
  'gần',
  'chỉ',
  'đúng',
  'mỗi',
  'thêm',
]);

const CLASSIFIERS = new Set([
  'người',
  'khách',
  'công',
  'doanh',
  'nghiệp',
  'dự',
  'án',
  'tin',
  'thẻ',
  'mẫu',
  'vị',
  'trí',
  'đơn',
  'sản',
  'phẩm',
  'lần',
  'phần',
  'trăm',
  'đồng',
  'tỷ',
  'triệu',
  'nghìn',
  'ngàn',
  'ngày',
  'tháng',
  'điểm',
  'sao',
  'lượt',
  'bình',
  'luận',
  'cổng',
  'cửa',
  'hàng',
  'chi',
  'nhánh',
  'quốc',
  'gia',
  'thị',
  'trường',
  'nền',
  'tảng',
  'nguồn',
  'bản',
  'ghi',
  'vòng',
  'năm',
]);

function isDigitWord(word: string): boolean {
  return Object.prototype.hasOwnProperty.call(DIGIT_WORDS, word);
}

function parseSimple(tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const first = tokens[0] ?? '';
  if (first === 'nửa') return 0.5;
  if (first === 'mười') {
    const rest = tokens.slice(1).find((token) => isDigitWord(token));
    return 10 + (rest ? (DIGIT_WORDS[rest] ?? 0) : 0);
  }
  return DIGIT_WORDS[first] ?? 0;
}

function parseTens(tokens: string[]): number {
  const index = tokens.findIndex((token) => token === 'mươi' || token === 'chục');
  if (index === -1) return parseSimple(tokens);
  const left = parseSimple(tokens.slice(0, index)) || 1;
  const right = parseSimple(tokens.slice(index + 1));
  return left * 10 + right;
}

/** Đọc một cụm số viết bằng chữ tiếng Việt (một…mười, mươi, trăm, nghìn, triệu, tỷ). */
export function parseVietnameseNumber(tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const bigIndex = tokens.findIndex((token) => MULTIPLIER_WORDS.has(token) && !['mươi', 'chục', 'trăm'].includes(token));
  if (bigIndex !== -1) {
    const token = tokens[bigIndex] ?? '';
    const factor =
      token === 'tỷ' || token === 'tỉ'
        ? 1_000_000_000
        : token === 'triệu'
          ? 1_000_000
          : 1_000;
    const left = bigIndex === 0 ? 1 : parseVietnameseNumber(tokens.slice(0, bigIndex));
    const right = parseVietnameseNumber(tokens.slice(bigIndex + 1));
    return left * factor + right;
  }
  const hundredIndex = tokens.indexOf('trăm');
  if (hundredIndex !== -1) {
    const left = parseSimple(tokens.slice(0, hundredIndex)) || 1;
    return left * 100 + parseTens(tokens.slice(hundredIndex + 1));
  }
  return parseTens(tokens);
}

function wordNumberMentions(text: string): NumberMention[] {
  const mentions: NumberMention[] = [];
  const lower = text.toLowerCase();
  const tokenPattern = /[\p{L}\p{N}]+/gu;
  const tokens: { word: string; index: number }[] = [];
  for (const match of lower.matchAll(tokenPattern)) {
    tokens.push({ word: match[0], index: match.index ?? 0 });
  }
  // "một nửa" là 0,5 (07 §5 hàng Số).
  for (let i = 0; i < tokens.length - 1; i += 1) {
    if (tokens[i]?.word === 'một' && tokens[i + 1]?.word === 'nửa') {
      mentions.push({
        raw: 'một nửa',
        value: 0.5,
        index: tokens[i]?.index ?? 0,
        kind: 'word',
      });
    }
  }
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i]?.word ?? '';
    if (!isDigitWord(token) && !MULTIPLIER_WORDS.has(token) && token !== 'nửa') {
      i += 1;
      continue;
    }
    const start = i;
    const run: string[] = [];
    while (i < tokens.length) {
      const word = tokens[i]?.word ?? '';
      if (isDigitWord(word) || MULTIPLIER_WORDS.has(word) || word === 'nửa' || word === 'linh' || word === 'lẻ') {
        run.push(word);
        i += 1;
      } else {
        break;
      }
    }
    const raw = run.join(' ');
    const meaningful = run.filter((word) => word !== 'linh' && word !== 'lẻ');
    if (meaningful.length === 0) continue;
    const value = parseVietnameseNumber(meaningful);
    if (!Number.isFinite(value)) continue;

    const isMộtNửa =
      meaningful.length === 2 && meaningful[0] === 'một' && meaningful[1] === 'nửa';
    const prev = tokens[start - 1]?.word ?? '';
    const next = tokens[i]?.word ?? '';
    const wordCount = meaningful.length;
    // Đơn vị đứng một mình: "tỷ lệ" là danh từ, không phải 1 tỷ; "500 tỷ" đã
    // được số chữ số bắt rồi. Chỉ nhận khi đứng trước một đơn vị đếm được.
    if (!meaningful.some((word) => isDigitWord(word))) {
      if (/^\d/u.test(prev)) continue;
      if (!CLASSIFIERS.has(next)) continue;
    }
    const contextual =
      isMộtNửa ||
      wordCount > 1 ||
      NUMERIC_CONTEXT_BEFORE.has(prev) ||
      CLASSIFIERS.has(next) ||
      run.some((word) => MULTIPLIER_WORDS.has(word));
    // "một" đứng một mình thường là mạo từ; "năm" đứng trước số 4 chữ số là năm.
    if (!contextual) continue;
    if (token === 'năm' && /^\d{4}$/u.test(next)) continue;
    if (isMộtNửa) {
      // đã thêm ở trên, tránh đếm hai lần
      continue;
    }
    mentions.push({ raw, value, index: tokens[start]?.index ?? 0, kind: 'word' });
  }
  return mentions;
}

function digitNumberMentions(text: string): NumberMention[] {
  const mentions: NumberMention[] = [];
  for (const match of text.matchAll(DIGIT_NUMBER)) {
    const raw = match[0];
    if (raw === undefined) continue;
    const index = match.index ?? 0;
    // Chữ số dính sau chữ cái là một phần của tên/mã ("B2B", "B2G", "H100"), không phải số.
    if (index > 0 && /\p{L}/u.test(text[index - 1] ?? '')) continue;
    let value = normaliseDigit(raw);
    if (!Number.isFinite(value)) continue;
    // Hậu tố đơn vị: "500 tỷ" → 500 × 1e9.
    const after = text.slice(index + raw.length).trimStart();
    for (const scale of SCALES) {
      if (scale.word.test(after)) {
        value *= scale.factor;
        break;
      }
    }
    mentions.push({ raw, value, index, kind: 'digit' });
  }
  return mentions;
}

/** Mọi số trong câu, gồm chữ số và số viết bằng chữ (07 §5 hàng Số). */
export function numberMentions(text: string): NumberMention[] {
  return [...digitNumberMentions(text), ...wordNumberMentions(text)].sort(
    (a, b) => a.index - b.index,
  );
}

function allowedNumbers(sentence: Sentence, records: ComposeRecord[]): number[] {
  const allowed: number[] = [];
  // Số xuất hiện NGUYÊN TOKEN trong chữ nguồn của bản ghi được tham chiếu cũng được phép
  // (Claude review B1d2: phần lớn số thật nằm trong chữ, không trong trường có kiểu).
  // Mã định danh như IB2600622433 là một token liền nên không cho ra "2600".
  for (const record of refsOf(sentence, records)) {
    for (const [, text] of textFieldEntries(record)) {
      for (const mention of numberMentions(text)) allowed.push(mention.value);
    }
  }
  for (const ref of sentence.valueRefs) {
    const record = recordOfRef(records, ref);
    if (!record) continue;
    const numbers = numberFields(record);
    if (numbers.has(ref.field)) {
      allowed.push(numbers.get(ref.field) as number);
      continue;
    }
    const dates = dateFields(record);
    const iso = dates.get(ref.field);
    if (iso) {
      const parts = dateParts(iso);
      if (parts) allowed.push(parts.y, parts.m, parts.d, parts.y * 10000 + parts.m * 100 + parts.d);
    }
  }
  return allowed;
}

const RATIO_PATTERNS = [/\bgấp\b/iu, /\blần\b/iu, /\btăng\b[^.!?]{0,20}%/iu, /\bgiảm\b[^.!?]{0,20}%/iu, /%/u];

export function numberIssues(sentence: Sentence, records: ComposeRecord[]): ComposeIssue[] {
  const mentions = numberMentions(sentence.text);
  if (mentions.length === 0) return [];
  const allowed = allowedNumbers(sentence, records);
  const issues: ComposeIssue[] = [];
  for (const mention of mentions) {
    const matched = allowed.some((value) => Math.abs(value - mention.value) < 1e-9);
    if (!matched) {
      issues.push(
        issue(
          'number',
          `số "${mention.raw}" (${mention.value}) không bằng trường số/ngày có kiểu nào của value_refs`,
          mention.raw,
        ),
      );
    }
  }
  // So sánh bội số/tỷ lệ chỉ được phép khi một trường có kiểu giữ đúng giá trị đó.
  if (RATIO_PATTERNS.some((pattern) => pattern.test(sentence.text)) && mentions.length > 0) {
    const ratioCovered = mentions.every((mention) =>
      allowed.some((value) => Math.abs(value - mention.value) < 1e-9),
    );
    if (!ratioCovered) {
      issues.push(issue('number', 'câu so sánh bội số/tỷ lệ nhưng không có trường giữ giá trị', sentence.text));
    }
  }
  return issues;
}

// ===== Tên riêng =====

const GENERIC_STOPWORDS = new Set(
  [
    'đội', 'nhóm', 'người', 'công', 'các', 'những', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy',
    'tám', 'chín', 'mười', 'theo', 'với', 'từ', 'trong', 'ngoài', 'tuy', 'nhưng', 'nếu', 'khi',
    'đây', 'đó', 'vì', 'do', 'bởi', 'để', 'và', 'hoặc', 'như', 'sau', 'trước', 'trên', 'dưới',
    'giữa', 'bên', 'phía', 'nay', 'hiện', 'sắp', 'đang', 'đã', 'sẽ', 'không', 'chưa', 'chẳng',
    'hãy', 'cần', 'nên', 'có', 'là', 'thì', 'mà', 'rằng', 'việc', 'tin', 'bài', 'số', 'tháng',
    'ngày', 'tuần', 'giờ', 'phút', 'lần', 'điểm', 'sao', 'mẫu', 'vị', 'trí', 'gói', 'dự', 'án',
    'sản', 'phẩm', 'thị', 'trường', 'doanh', 'nghiệp', 'khách', 'hàng', 'ngành', 'nền', 'tảng',
    'kênh', 'nhà', 'cung', 'cấp', 'đầu', 'tư', 'gọi', 'vốn', 'ra', 'mắt', 'mở', 'thầu', 'tuyển',
    'dụng', 'đánh', 'giá', 'than', 'phiền', 'thảo', 'luận', 'được', 'bị', 'chỉ', 'mới', 'cũ',
    'lớn', 'nhỏ', 'cao', 'thấp', 'tốt', 'xấu', 'dài', 'ngắn', 'nhiều', 'ít', 'toàn', 'bộ', 'mỗi',
    'mọi', 'tất', 'cả', 'riêng', 'chung', 'khác', 'cùng', 'vừa', 'gần', 'xa', 'đúng', 'sai',
    'thật', 'giả', 'vào', 'đến', 'tới', 'lên', 'xuống', 'thêm', 'bớt', 'hơn', 'kém', 'rất',
    'quá', 'lại', 'cũng', 'vẫn', 'còn', 'đều', 'chính', 'ngay', 'luôn', 'thường', 'đôi',
    // tiếng Anh ở đầu câu
    'the', 'a', 'an', 'this', 'that', 'it', 'its', 'in', 'on', 'for', 'with', 'and', 'but',
    'as', 'by', 'at', 'to', 'of', 'from', 'is', 'are', 'was', 'were', 'new',
  ].map((word) => word.toLowerCase()),
);

interface NameCandidate {
  text: string;
  tokens: string[];
  startToken: number;
}

function nameCandidates(text: string): NameCandidate[] {
  const tokenPattern = /[\p{L}\p{N}][\p{L}\p{N}'’.\-&]*/gu;
  const tokens: { word: string; upper: boolean; index: number; end: number }[] = [];
  for (const match of text.matchAll(tokenPattern)) {
    // "AI." ở cuối câu không phải tên "AI." — bỏ dấu chấm cuối token.
    const word = match[0].replace(/\.+$/u, '');
    if (word.length === 0) continue;
    const first = word[0] ?? '';
    const upper = /\p{Lu}/u.test(first) || (/^\p{Lu}{2,}/u.test(word) && word.length >= 2);
    const index = match.index ?? 0;
    tokens.push({ word, upper, index, end: index + match[0].length });
  }
  const candidates: NameCandidate[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (!tokens[i]?.upper) {
      i += 1;
      continue;
    }
    const start = i;
    const run: string[] = [];
    while (i < tokens.length && tokens[i]?.upper) {
      run.push(tokens[i]?.word ?? '');
      i += 1;
      // Liệt kê "HubSpot, Apollo, Clay" là ba tên, không phải một: dấu câu giữa hai từ
      // (phẩy, gạch chéo, ngoặc, hai chấm…) cắt chuỗi. Chỉ khoảng trắng mới nối tên.
      const prev = tokens[i - 1];
      const next = tokens[i];
      if (prev && next && /\S/u.test(text.slice(prev.end, next.index))) break;
    }
    // Từ đầu câu viết hoa vì ngữ pháp ("Hệ thống…", "Độ trễ…"): bỏ token đầu nếu là từ
    // tiếng Việt có dấu hay từ chung, trừ khi viết hoa toàn bộ (OMICall, USD giữ nguyên).
    if (start === 0 && run.length > 0) {
      const first = run[0] ?? '';
      const allCaps = first.length >= 2 && first === first.toUpperCase();
      const hasMarks = first.normalize('NFD') !== first.normalize('NFD').replace(/[\u0300-\u036f]/gu, '') || /đ/iu.test(first);
      if (!allCaps && (hasMarks || GENERIC_STOPWORDS.has(first.toLowerCase()))) {
        run.shift();
        if (run.length === 0) continue;
        candidates.push({ text: run.join(' '), tokens: run, startToken: start + 1 });
        continue;
      }
    }
    candidates.push({ text: run.join(' '), tokens: run, startToken: start });
  }
  return candidates;
}

function isGenericName(candidate: NameCandidate, generic: string[]): boolean {
  const genericLower = new Set(generic.map((name) => name.toLowerCase()));
  if (genericLower.has(candidate.text.toLowerCase())) return true;
  // Chỉ miễn khi MỌI từ đều là tên chung hay từ chung. "Fooco AI" không được miễn
  // chỉ vì có "AI" (Claude review B1d2: tên bịa ghép với AI/API lọt qua).
  return candidate.tokens.every(
    (token) => genericLower.has(token.toLowerCase()) || GENERIC_STOPWORDS.has(token.toLowerCase()),
  );
}

/** Các từ riêng (không phải tên chung/từ chung) của một ứng viên tên. */
function specificTokens(candidate: NameCandidate, generic: string[]): string[] {
  const genericLower = new Set(generic.map((name) => name.toLowerCase()));
  return candidate.tokens.filter(
    (token) => !genericLower.has(token.toLowerCase()) && !GENERIC_STOPWORDS.has(token.toLowerCase()),
  );
}

/** Tên riêng cần có đoạn chứng (bỏ tên chung và từ chung đầu câu). */
export function namesNeedingEvidence(text: string, genericNames: string[]): string[] {
  return nameCandidates(text)
    .filter((candidate) => !isGenericName(candidate, genericNames))
    .filter((candidate) => !GENERIC_STOPWORDS.has(candidate.text.toLowerCase()))
    .map((candidate) => candidate.text);
}

function inEntityNames(candidate: string, entityName: string): boolean {
  if (!entityName) return false;
  const hay = entityName.toLowerCase();
  const needle = candidate.toLowerCase();
  return hay.includes(needle) || needle.includes(hay);
}

export function nameIssues(
  sentence: Sentence,
  records: ComposeRecord[],
  entityName: string,
  genericNames: string[],
): ComposeIssue[] {
  const refs = refsOf(sentence, records);
  const source = refs.map((record) => recordText(record).toLowerCase()).join('\n');
  const issues: ComposeIssue[] = [];
  for (const candidate of nameCandidates(sentence.text)) {
    if (isGenericName(candidate, genericNames)) continue;
    // Từ đầu câu viết hoa chỉ vì ngữ pháp: bỏ nếu là từ chung.
    const lower = candidate.text.toLowerCase();
    if (GENERIC_STOPWORDS.has(lower)) continue;
    if (inEntityNames(candidate.text, entityName)) continue;
    if (source.includes(lower)) continue;
    // Tên lẫn từ chung ("Google Maps API"): đủ khi mọi từ riêng có trong nguồn hay tên thực thể.
    const entityLower = entityName.toLowerCase();
    const specific = specificTokens(candidate, genericNames);
    if (
      specific.length > 0 &&
      specific.length < candidate.tokens.length &&
      specific.every((token) => source.includes(token.toLowerCase()) || entityLower.includes(token.toLowerCase()))
    ) {
      continue;
    }
    if (candidate.tokens.every((token) => GENERIC_STOPWORDS.has(token.toLowerCase()))) continue;
    issues.push(
      issue(
        'name',
        `tên riêng "${candidate.text}" không phải tên chuẩn của entity_refs và không có nguyên văn trong bản ghi`,
        candidate.text,
      ),
    );
  }
  return issues;
}

// ===== Phủ định =====

const NEGATION_WORDS = ['không', 'chưa', 'chẳng', 'chả', 'ngừng', 'dừng', 'huỷ', 'hủy'];
const NEGATION_PHRASES = ['bác bỏ', 'phủ nhận', 'không còn', 'chưa có', 'không có', 'chưa từng'];

export function hasNegation(text: string): boolean {
  const lower = text.toLowerCase();
  if (NEGATION_PHRASES.some((phrase) => lower.includes(phrase))) return true;
  const words = lower.match(/[\p{L}]+/gu) ?? [];
  return words.some((word) => NEGATION_WORDS.includes(word));
}

export function negationIssues(sentence: Sentence, records: ComposeRecord[]): ComposeIssue[] {
  const source = sourceTextOf(sentence, records);
  const sentenceNeg = hasNegation(sentence.text);
  const sourceNeg = hasNegation(source);
  const issues: ComposeIssue[] = [];
  if (sentence.negated && !sentenceNeg) {
    issues.push(
      issue('negation', 'negated=true nhưng câu không có từ phủ định', sentence.text),
    );
  }
  if (sentenceNeg && !sentence.negated) {
    issues.push(issue('negation', 'câu có từ phủ định nhưng negated=false', sentence.text));
  }
  if (sentenceNeg && !sourceNeg) {
    issues.push(
      issue('negation', 'câu phủ định nhưng đoạn nguồn được tham chiếu không có phủ định', sentence.text),
    );
  }
  if (sentence.negated && !sourceNeg) {
    issues.push(
      issue('negation', 'negated=true nhưng nguồn được tham chiếu không có phủ định', sentence.text),
    );
  }
  return issues;
}

// ===== Gán nhầm bản ghi / kênh =====

const CHANNEL_ALIASES: Record<string, string[]> = {
  facebook: ['facebook', 'fb'],
  instagram: ['instagram', 'ig'],
  messenger: ['messenger'],
  google: ['google'],
  youtube: ['youtube'],
  tiktok: ['tiktok'],
  linkedin: ['linkedin'],
  'hacker news': ['hacker news', 'hn'],
  'product hunt': ['product hunt'],
  github: ['github'],
  reddit: ['reddit'],
  g2: ['g2'],
  vietnamworks: ['vietnamworks'],
  'báo đấu thầu': ['báo đấu thầu', 'đấu thầu'],
  unikorn: ['unikorn'],
};

function channelsInSentence(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const channel of KNOWN_CHANNELS) {
    const aliases = CHANNEL_ALIASES[channel] ?? [channel];
    if (
      aliases.some((alias) =>
        alias.length <= 2
          ? new RegExp(`(^|[^\\p{L}])${alias}([^\\p{L}]|$)`, 'iu').test(lower)
          : lower.includes(alias),
      )
    ) {
      found.push(channel);
    }
  }
  if (/\bX\b/u.test(text)) found.push('x');
  return found;
}

export function attributionIssues(sentence: Sentence, records: ComposeRecord[]): ComposeIssue[] {
  if (sentence.valueRefs.length === 0 && numberMentions(sentence.text).length === 0) return [];
  const refs = refsOf(sentence, records);
  if (refs.length === 0) return [];
  const issues: ComposeIssue[] = [];

  const channels = channelsInSentence(sentence.text);
  for (const channel of channels) {
    const unsupported = refs.filter((record) => {
      const own = recordChannels(record);
      for (const value of own) {
        if (value === channel) return false;
        if (value.includes(channel) || channel.includes(value)) return false;
      }
      return true;
    });
    if (unsupported.length > 0) {
      issues.push(
        issue(
          'attribution',
          `câu gán cho kênh "${channel}" nhưng bản ghi ${unsupported
            .map((record) => record.recordId)
            .join(', ')} không thuộc kênh đó`,
          channel,
        ),
      );
      break;
    }
  }

  // Tổng nhiều bản ghi mà câu gán cho một thực thể/kênh duy nhất.
  const orgs = [
    ...new Set(
      refs
        .map((record) => record.orgName?.trim())
        .filter((name): name is string => Boolean(name && name.length > 0)),
    ),
  ];
  if (orgs.length > 1) {
    const lower = sentence.text.toLowerCase();
    const mentioned = orgs.filter((org) => lower.includes(org.toLowerCase()));
    if (mentioned.length > 0) {
      issues.push(
        issue(
          'attribution',
          `câu gán giá trị của ${refs.length} bản ghi khác chủ cho "${mentioned[0]}"`,
          mentioned[0],
        ),
      );
    }
  }
  return issues;
}

// ===== Thời gian =====

const RELATIVE_TIME_PATTERNS: RegExp[] = [
  /\bhôm qua\b/iu,
  /\bhôm nay\b/iu,
  /\bhôm kia\b/iu,
  /\bhôm trước\b/iu,
  /\btuần này\b/iu,
  /\btuần trước\b/iu,
  /\btuần sau\b/iu,
  /\btháng này\b/iu,
  /\btháng trước\b/iu,
  /\btháng sau\b/iu,
  /\bnăm nay\b/iu,
  /\bnăm ngoái\b/iu,
  /\bnăm trước\b/iu,
  /\bvừa qua\b/iu,
  /\bvừa mới\b/iu,
  /\bmới đây\b/iu,
  /\bgần đây\b/iu,
  /\bdạo này\b/iu,
  /\bhiện nay\b/iu,
  /\bhiện tại\b/iu,
  /\bbây giờ\b/iu,
  /\blúc này\b/iu,
  /\bsắp tới\b/iu,
  /\bthời gian qua\b/iu,
  /\bcách đây\b/iu,
  /\bvừa\b/iu,
];

const ABSOLUTE_DATE_PATTERNS: RegExp[] = [
  /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/gu,
  /\b(\d{4})-(\d{2})-(\d{2})\b/gu,
  /\bngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})\b/giu,
  /\b(\d{1,2})\s+tháng\s+(\d{1,2}),?\s+(\d{4})\b/giu,
];

interface DateClaim {
  raw: string;
  y: number;
  m: number;
  d: number;
}

function absoluteDates(text: string): DateClaim[] {
  const out: DateClaim[] = [];
  for (const pattern of ABSOLUTE_DATE_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      const raw = match[0];
      const a = Number(match[1]);
      const b = Number(match[2]);
      const c = Number(match[3]);
      let y: number;
      let m: number;
      let d: number;
      if (match[0].includes('-')) {
        y = a;
        m = b;
        d = c;
      } else if (pattern.source.startsWith('\\b(\\d{4})')) {
        y = a;
        m = b;
        d = c;
      } else {
        d = a;
        m = b;
        y = c;
      }
      if (y > 1900 && y < 3000 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        out.push({ raw, y, m, d });
      }
    }
  }
  return out;
}

function allowedDates(sentence: Sentence, records: ComposeRecord[]): { y: number; m: number; d: number }[] {
  const out: { y: number; m: number; d: number }[] = [];
  const refs = sentence.valueRefs.length > 0 ? sentence.valueRefs : [];
  const sources =
    refs.length > 0
      ? refs
          .map((ref) => recordOfRef(records, ref))
          .filter((record): record is ComposeRecord => record !== null)
      : records;
  for (const record of sources) {
    for (const [, iso] of dateFields(record)) {
      const parts = dateParts(iso);
      if (parts) out.push(parts);
    }
  }
  return out;
}

/** Chữ nguồn của các bản ghi được câu tham chiếu (giữ nguyên dấu). */
function referencedSourceText(sentence: Sentence, records: ComposeRecord[]): string {
  const sources = refsOf(sentence, records);
  return sources
    .flatMap((record) => textFieldEntries(record).map(([, value]) => value))
    .join('\n');
}

export function timeIssues(sentence: Sentence, records: ComposeRecord[]): ComposeIssue[] {
  const issues: ComposeIssue[] = [];
  for (const pattern of RELATIVE_TIME_PATTERNS) {
    const found = pattern.exec(sentence.text);
    if (found) {
      issues.push(issue('time', `câu dùng từ chỉ thời gian tương đối "${found[0]}"`, found[0]));
      break;
    }
  }
  const dates = absoluteDates(sentence.text);
  if (dates.length > 0) {
    const allowed = allowedDates(sentence, records);
    const sourceText = referencedSourceText(sentence, records);
    for (const claim of dates) {
      const ok = allowed.some(
        (value) => value.y === claim.y && value.m === claim.m && value.d === claim.d,
      );
      // Ngày nằm nguyên văn trong chữ nguồn được tham chiếu thì nhận (07 §0.5 mục 3):
      // nguồn có thể ghi "05/12/2026" trong câu chữ mà không có trường ngày có kiểu.
      if (!ok && sourceText.includes(claim.raw)) continue;
      if (!ok) {
        issues.push(
          issue('time', `ngày "${claim.raw}" không bằng trường ngày có kiểu nào`, claim.raw),
        );
      }
    }
  }
  return issues;
}

// ===== Mức chắc chắn =====

const DEFAULT_HEDGES = [
  'theo ',
  'theo tin',
  'được cho là',
  'được biết',
  'được đăng',
  'có thông tin',
  'nguồn tin',
  'theo công bố',
  'theo báo cáo',
  'theo thông báo',
];

function hasHedge(text: string, hedges: string[]): boolean {
  const lower = text.toLowerCase();
  return hedges.some((hedge) => lower.includes(hedge.toLowerCase()));
}

const HEARSAY_SOURCES = new Set(['x', 'reddit', 'hn', 'g2']);
const HEARSAY_EVENT_TYPES = new Set(['funding', 'leadership_change', 'tender_award', 'price_change']);

export function hedgeIssues(context: ComposeCheckContext, sentence: Sentence): ComposeIssue[] {
  if (!context.output) return [];
  const refs = refsOf(sentence, context.records);
  // Cụm rào chỉ cho TIN ĐỒN: điều về bên thứ ba (gọi vốn, đổi lãnh đạo, trúng thầu) đến
  // từ nguồn thảo luận. `evidence_class: secondary` trong event_types nghĩa là tín hiệu
  // gián tiếp (tuyển dụng, mời thầu là chứng cứ trực tiếp của nhu cầu), không phải tin đồn
  // (Claude review B1d2: bản trước bắt cả mời thầu chính thức phải viết "theo…").
  const hearsay = refs.some(
    (record) =>
      HEARSAY_SOURCES.has(record.sourceId) &&
      (record.eventTypes ?? []).some((type) => HEARSAY_EVENT_TYPES.has(type)),
  );
  if (!hearsay) return [];
  if (sentence.valueRefs.length === 0) return [];
  const hedges = context.template.hedge_phrases ?? DEFAULT_HEDGES;
  if (hasHedge(sentence.text, hedges)) return [];
  return [
    issue(
      'hedge',
      'sự kiện loại gián tiếp (secondary) nhưng câu thiếu cụm rào ("theo …", "được cho là")',
      sentence.text,
    ),
  ];
}

// ===== Trích dẫn =====

const QUOTE_PATTERN = /[“"«]([^”"»]{2,})[”"»]/gu;

function normaliseWhitespace(value: string): string {
  return value.replace(/\s+/gu, ' ').trim();
}

export function quoteIssues(sentence: Sentence, records: ComposeRecord[]): ComposeIssue[] {
  const source = normaliseWhitespace(sourceTextOf(sentence, records));
  const issues: ComposeIssue[] = [];
  QUOTE_PATTERN.lastIndex = 0;
  for (const match of sentence.text.matchAll(QUOTE_PATTERN)) {
    const quoted = normaliseWhitespace(match[1] ?? '');
    if (quoted.length < 2) continue;
    if (source.includes(quoted)) continue;
    issues.push(
      issue('quote', `đoạn trong ngoặc kép không phải nguyên văn bản ghi: "${quoted}"`, quoted),
    );
  }
  return issues;
}

// ===== Bộ kiểm đăng ký =====

function eachClaimSentence(context: ComposeCheckContext): Sentence[] {
  if (!context.output) return [];
  return [context.output.tieuDe, ...sentencesOf(context), ...nhanDinhOf(context)].filter(
    isSentence,
  );
}

const numberCheck: ComposeCheck = {
  name: 'number',
  blocking: true,
  run: (context) =>
    eachClaimSentence(context).flatMap((sentence) => numberIssues(sentence, context.records)),
};

const nameCheck: ComposeCheck = {
  name: 'name',
  blocking: true,
  run: (context) =>
    eachClaimSentence(context).flatMap((sentence) =>
      nameIssues(sentence, context.records, context.proposal.entityName, context.genericNames),
    ),
};

const negationCheck: ComposeCheck = {
  name: 'negation',
  blocking: true,
  run: (context) =>
    eachClaimSentence(context).flatMap((sentence) => negationIssues(sentence, context.records)),
};

const attributionCheck: ComposeCheck = {
  name: 'attribution',
  blocking: true,
  run: (context) =>
    eachClaimSentence(context).flatMap((sentence) => attributionIssues(sentence, context.records)),
};

const timeCheck: ComposeCheck = {
  name: 'time',
  blocking: true,
  run: (context) =>
    eachClaimSentence(context).flatMap((sentence) => timeIssues(sentence, context.records)),
};

const hedgeCheck: ComposeCheck = {
  name: 'hedge',
  blocking: true,
  run: (context) =>
    [...sentencesOf(context), ...nhanDinhOf(context)].flatMap((sentence) =>
      hedgeIssues(context, sentence),
    ),
};

const quoteCheck: ComposeCheck = {
  name: 'quote',
  blocking: true,
  run: (context) =>
    eachClaimSentence(context).flatMap((sentence) => quoteIssues(sentence, context.records)),
};

/** Bộ kiểm nền (máy) của B1d2, dùng cả trong compose và `verify-bench`. */
export const GROUNDING_CHECKS: ComposeCheck[] = [
  numberCheck,
  nameCheck,
  negationCheck,
  attributionCheck,
  timeCheck,
  hedgeCheck,
  quoteCheck,
];

export { TEXT_FIELDS };
