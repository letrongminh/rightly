import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freshnessOf } from './event-types.ts';
import { GROUNDING_CHECKS } from './grounding.ts';
import { allSentences, joinSentences } from './parse.ts';
import type {
  ComposeCheck,
  ComposeCheckContext,
  ComposeCheckResult,
  ComposeIssue,
  ComposeOutput,
} from './types.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
export const VOICE_LINT_PATH = join(HERE, '..', '..', '..', 'config', 'voice_lint.json');

interface VoiceLint {
  banned_phrases?: string[];
  banned_patterns?: { id: string; pattern: string; label?: string }[];
  max_words_per_sentence?: number;
  sentence_separators?: string;
  /** Trần số từ riêng cho câu Nhận định (CPO 05/12/2026: 35); thiếu thì dùng trần chung. */
  max_words_per_insight_sentence?: number;
  /** Tiêu đề trùng một câu Tóm tắt khi độ trùng từ (Jaccard) ≥ ngưỡng này. */
  title_summary_max_overlap?: number;
}

function wordSet(text: string): Set<string> {
  return new Set((text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.,]*[\p{L}\p{N}]|[\p{L}\p{N}]/gu) ?? []));
}

/** Độ trùng từ giữa hai câu (Jaccard trên tập từ, không phân biệt hoa/thường, bỏ dấu câu). */
export function wordOverlap(a: string, b: string): number {
  const left = wordSet(a);
  const right = wordSet(b);
  if (left.size === 0 || right.size === 0) return 0;
  let shared = 0;
  for (const word of left) if (right.has(word)) shared += 1;
  return shared / (left.size + right.size - shared);
}

let voiceCache: VoiceLint | null = null;

export function loadVoiceLint(path: string = VOICE_LINT_PATH): VoiceLint {
  if (voiceCache && path === VOICE_LINT_PATH) return voiceCache;
  const config = JSON.parse(readFileSync(path, 'utf8')) as VoiceLint;
  if (path === VOICE_LINT_PATH) voiceCache = config;
  return config;
}

/**
 * Tách câu đúng đặc tả 07 §5: `(?<=[.!?;])\\s+`. Dấu chấm giữa hai chữ số
 * (`1.000.000`) và viết tắt (`TP.HCM`) không có khoảng trắng ngay sau dấu chấm
 * nên không bị tách; không dùng split theo từng dấu câu như voiceLint cũ.
 */
export function splitSentences(text: string): string[] {
  const value = String(text ?? '').trim();
  if (value.length === 0) return [];
  return value
    .split(/(?<=[.!?;])\s+/u)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

/**
 * Số từ của một câu, KHÔNG đếm tên riêng (CPO 08/12/2026: "nâng lên 50 từ,
 * không đếm tên riêng"). Tên riêng là:
 * - tên đã biết của tin (tên thực thể, tên tổ chức trong bản ghi): bỏ cả cụm,
 *   kể cả chữ thường bên trong như "và" trong "Chi cục Trồng trọt và Bảo vệ thực vật";
 * - mọi từ viết hoa chữ đầu (tiếng Việt chỉ viết hoa tên riêng và đầu câu;
 *   từ đầu câu cũng bỏ, lệch tối đa một từ).
 */
export function countedWords(sentence: string, names: readonly string[] = []): number {
  let text = String(sentence ?? '');
  const known = [...new Set(names.map((name) => String(name ?? '').trim()).filter((name) => name.length >= 2))].sort(
    (a, b) => b.length - a.length,
  );
  for (const name of known) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(escaped, 'giu'), ' ');
  }
  return text
    .split(/\s+/u)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+/u, ''))
    .filter((word) => word.length > 0 && !/^\p{Lu}/u.test(word)).length;
}

/** Tên riêng đã biết của một tin: tên thực thể của đề xuất và tên tổ chức của bản ghi. */
export function knownNames(context: Pick<ComposeCheckContext, 'proposal' | 'records'>): string[] {
  return [context.proposal?.entityName ?? '', ...(context.records ?? []).map((record) => record.orgName ?? '')];
}

function issue(check: string, message: string, offendingText?: string, warning = false): ComposeIssue {
  return offendingText === undefined
    ? { check, message, warning }
    : { check, message, offendingText, warning };
}

function outputText(output: ComposeOutput): string {
  return [output.tieuDe.text, joinSentences(output.tomTat), joinSentences(output.nhanDinh)]
    .filter(Boolean)
    .join(' ');
}

/** Toàn bộ chữ máy viết, gồm cả Ý chính (để kiểm chép). */
function fullOutputText(output: ComposeOutput): string {
  const keyPoints = (output.yChinh ?? []).map((item) => item.text).join(' ');
  return [outputText(output), keyPoints].filter(Boolean).join(' ');
}

/** Số từ liền mạch trùng khối ngữ cảnh thì coi là chép. */
export const NO_COPY_MIN_WORDS = 8;

/** Tách từ để so chép: hạ chữ thường, bỏ dấu câu, gộp khoảng trắng. */
export function copyWords(text: string): string[] {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/u)
    .filter(Boolean);
}

/**
 * Cửa sổ từ dài `size` xuất hiện ở cả câu máy viết và khối ngữ cảnh, nếu có.
 * So theo từ đã chuẩn hoá, nên đổi dấu câu hay hoa/thường không lách được.
 */
export function findCopiedWindow(
  text: string,
  contextText: string,
  size: number = NO_COPY_MIN_WORDS,
): string | null {
  const words = copyWords(text);
  const contextWords = copyWords(contextText);
  if (words.length < size || contextWords.length < size) return null;
  const contextWindows = new Set<string>();
  for (let index = 0; index + size <= contextWords.length; index += 1) {
    contextWindows.add(contextWords.slice(index, index + size).join(' '));
  }
  for (let index = 0; index + size <= words.length; index += 1) {
    const window = words.slice(index, index + size).join(' ');
    if (contextWindows.has(window)) return window;
  }
  return null;
}

const noCopyCheck: ComposeCheck = {
  name: 'no_copy',
  blocking: true,
  run: (context) => {
    if (!context.output) return [];
    const text = fullOutputText(context.output);
    const issues: ComposeIssue[] = [];
    const seen = new Set<string>();
    for (const record of context.records) {
      const contextText = record.attrs?.context_text;
      if (typeof contextText !== 'string' || contextText.trim().length === 0) continue;
      const copied = findCopiedWindow(text, contextText);
      if (!copied || seen.has(copied)) continue;
      seen.add(copied);
      issues.push(
        issue(
          'no_copy',
          `chép ${NO_COPY_MIN_WORDS} từ liền mạch từ khối ngữ cảnh ("${copied}"); phải viết lại bằng lời của RIGHTLY, chỉ lấy sự thật từ DATA`,
          copied,
        ),
      );
    }
    return issues;
  },
};

const shapeCheck: ComposeCheck = {
  name: 'shape',
  blocking: true,
  run: (context) => context.shapeIssues,
};

const lengthCheck: ComposeCheck = {
  name: 'length',
  blocking: true,
  run: (context) => {
    if (!context.output) return [];
    const issues: ComposeIssue[] = [];
    const limits: [string, string, number | undefined][] = [
      ['tieu_de', context.output.tieuDe.text, context.template.output.tieu_de?.max_chars],
      ['tom_tat', joinSentences(context.output.tomTat), context.template.output.tom_tat?.max_chars],
      [
        'nhan_dinh',
        joinSentences(context.output.nhanDinh),
        context.template.output.nhan_dinh?.max_chars,
      ],
    ];
    for (const [name, text, max] of limits) {
      if (max !== undefined && text.length > max) {
        issues.push(
          issue('length', `${name} dài ${text.length} ký tự, tối đa ${max}`, text.slice(0, 200)),
        );
      }
    }
    return issues;
  },
};

const voiceCheck: ComposeCheck = {
  name: 'voice',
  blocking: true,
  run: (context) => {
    if (!context.output) return [];
    const config = loadVoiceLint();
    const text = outputText(context.output);
    const low = text.toLowerCase();
    const issues: ComposeIssue[] = [];
    for (const phrase of config.banned_phrases ?? []) {
      if (low.includes(phrase.toLowerCase())) {
        issues.push(issue('voice', `cụm bị cấm "${phrase}"`, phrase));
      }
    }
    for (const pattern of config.banned_patterns ?? []) {
      const found = new RegExp(pattern.pattern, 'iu').exec(text);
      if (found) {
        issues.push(
          issue('voice', `mẫu bị cấm "${pattern.label ?? pattern.id}"`, found[0]),
        );
      }
    }
    if (text.includes('!')) issues.push(issue('voice', 'dấu "!" ngoài câu trích gốc', '!'));
    // Tiêu đề chép lại câu Tóm tắt thì người đọc đọc một ý hai lần (CPO 05/12/2026).
    const maxOverlap = config.title_summary_max_overlap ?? 0.7;
    const title = context.output.tieuDe?.text ?? '';
    for (const sentence of context.output.tomTat ?? []) {
      const overlap = wordOverlap(title, sentence.text);
      if (title.length > 0 && overlap >= maxOverlap) {
        issues.push(
          issue(
            'voice',
            `tiêu đề trùng câu Tóm tắt (trùng ${Math.round(overlap * 100)}% số từ): tiêu đề nêu sự kiện gọn, Tóm tắt thêm chi tiết khác`,
            sentence.text,
          ),
        );
        break;
      }
    }
    const maxWords = config.max_words_per_sentence ?? 50;
    const names = knownNames(context);
    // Nhận định phải nói "điều này đổi gì cho người đọc" nên được dài hơn (CPO 05/12/2026).
    const maxInsightWords = config.max_words_per_insight_sentence ?? maxWords;
    const insights = new Set(context.output.nhanDinh ?? []);
    // Kiểm từng câu của từng trường: tiêu đề không có dấu chấm cuối nên nếu nối
    // cả bài lại sẽ bị tính chung với câu đầu của Tóm tắt (báo lỗi sai).
    for (const item of allSentences(context.output)) {
      const limit = insights.has(item) ? maxInsightWords : maxWords;
      for (const sentence of splitSentences(item.text)) {
        const words = countedWords(sentence, names);
        if (words > limit) {
          issues.push(issue('voice', `câu dài ${words} từ không kể tên riêng (tối đa ${limit})`, sentence));
        }
      }
    }
    return issues;
  },
};

const linkCheck: ComposeCheck = {
  name: 'link',
  blocking: true,
  run: (context) => {
    if (!context.output) return [];
    const text = outputText(context.output);
    const match = /(?:https?:\/\/|www\.)\S+/iu.exec(text);
    return match ? [issue('link', 'chữ có URL; link nguồn do code gắn', match[0])] : [];
  },
};

const VIETNAMESE_LETTER =
  /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/iu;

const languageCheck: ComposeCheck = {
  name: 'language',
  blocking: false,
  run: (context) => {
    if (!context.output) return [];
    const text = outputText(context.output);
    const words = text.split(/\s+/u).filter((word) => /[a-zà-ỹ]/iu.test(word));
    if (words.length < 8) return [];
    const vietnamese = words.filter((word) => VIETNAMESE_LETTER.test(word)).length;
    if (vietnamese / words.length >= 0.2) return [];
    return [
      issue(
        'language',
        `tỷ lệ từ tiếng Việt thấp (${vietnamese}/${words.length}); chỉ cảnh báo, không chặn`,
        text.slice(0, 200),
        true,
      ),
    ];
  },
};

function ageDays(iso: string, now: Date): number | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / 86_400_000));
}

/**
 * Tuổi tin theo `freshness` của kiểu sự kiện (07 §5, B1d2):
 * - `occurred` (ra mắt, bài viết, gọi vốn, thông báo thầu): ngày xảy ra;
 * - `observed` (quảng cáo đang chạy, tin tuyển còn hạn, giá hiện tại): lần thấy gần nhất.
 */
interface AgeRecord {
  publishedAt?: string | null;
  observedAt: string;
  eventTypes?: string[];
}

function ageDateOf(record: AgeRecord): string | null {
  const observed = (record.eventTypes ?? []).some((type) => freshnessOf(type) === 'observed');
  if (observed) return record.observedAt ?? record.publishedAt ?? null;
  return record.publishedAt ?? record.observedAt ?? null;
}

const eventAgeCheck: ComposeCheck = {
  name: 'event_age',
  blocking: true,
  run: (context) => {
    if (context.records.length === 0) return [];
    const asOf = context.eventAgeAsOf ?? context.now;
    const ages = context.records
      .map((record) => ageDateOf(record))
      .map((date) => (date ? ageDays(date, asOf) : null))
      .filter((age): age is number => age !== null);
    if (ages.length === 0) return [];
    const oldest = Math.max(...ages);
    if (oldest <= context.maxEventAgeDays) return [];
    return [
      issue(
        'event_age',
        `sự kiện đã ${oldest} ngày, quá hạn ${context.maxEventAgeDays} ngày; hoãn tin`,
      ),
    ];
  },
};

/** Bộ kiểm của B1d1. */
export const B1D1_CHECKS: ComposeCheck[] = [
  shapeCheck,
  lengthCheck,
  voiceCheck,
  linkCheck,
  languageCheck,
  eventAgeCheck,
];

/** Bộ kiểm máy đầy đủ: B1d1 + nền (số/tên/phủ định/gán nhầm/thời gian/chắc chắn/trích dẫn). */
export const COMPOSE_CHECKS: ComposeCheck[] = [...B1D1_CHECKS, ...GROUNDING_CHECKS, noCopyCheck];

export function runChecks(
  context: ComposeCheckContext,
  extra: ComposeCheck[] = [],
): ComposeCheckResult[] {
  const byName = new Map<string, ComposeCheck>();
  for (const check of [...COMPOSE_CHECKS, ...extra]) byName.set(check.name, check);
  return [...byName.values()].map((check) => {
    const issues = check.run(context);
    return {
      name: check.name,
      blocking: check.blocking,
      passed: issues.filter((item) => item.warning !== true).length === 0,
      issues,
    };
  });
}

/** Chỉ các kiểm nền máy (dùng cho `verify-bench`, không có LLM). */
export function runGroundingChecks(context: ComposeCheckContext): ComposeCheckResult[] {
  return GROUNDING_CHECKS.map((check) => {
    const issues = check.run(context);
    return {
      name: check.name,
      blocking: check.blocking,
      passed: issues.filter((item) => item.warning !== true).length === 0,
      issues,
    };
  });
}

export function blockingIssues(results: ComposeCheckResult[]): ComposeIssue[] {
  return results.flatMap((result) =>
    result.blocking ? result.issues.filter((item) => item.warning !== true) : [],
  );
}

export function warningIssues(results: ComposeCheckResult[]): ComposeIssue[] {
  return results.flatMap((result) => result.issues.filter((item) => item.warning === true));
}
