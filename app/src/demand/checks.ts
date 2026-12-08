import { foldName } from '../select/resolve.ts';
import { foldVi } from '../db/search.ts';
import type { DemandKind } from './types.ts';
import { DEMAND_KINDS } from './types.ts';

/**
 * Bộ kiểm tất định cho tín hiệu nhu cầu (planning/nhu-cau-thi-truong.md việc 1).
 * LLM đề xuất; mọi thứ dưới đây là máy kiểm, không có hàng chờ người duyệt.
 */

/** Gộp khoảng trắng + NFC để so câu trích với trường nguồn. */
export function normalizeSpace(input: string): string {
  return input.normalize('NFC').replace(/\s+/g, ' ').trim();
}

export const QUOTE_MIN_CHARS = 6;
export const QUOTE_MAX_CHARS = 300;
export const LABEL_MIN_WORDS = 3;
export const LABEL_MAX_WORDS = 12;

export interface QuoteCheckInput {
  quote: unknown;
  quoteField: unknown;
  title: string | null;
  text: string | null;
}

export type CheckOk<T> = { ok: true; value: T };
export type CheckFail = { ok: false; reason: string };
export type CheckResult<T> = CheckOk<T> | CheckFail;

/**
 * Câu trích phải có NGUYÊN VĂN trong trường đã nêu (sau khi gộp khoảng trắng),
 * dài 6–300 ký tự. Không khớp → loại, ghi lý do.
 */
export function checkQuote(input: QuoteCheckInput): CheckResult<{ quote: string; quoteField: 'title' | 'text' }> {
  if (typeof input.quoteField !== 'string' || (input.quoteField !== 'title' && input.quoteField !== 'text')) {
    return { ok: false, reason: 'quote_field_invalid' };
  }
  if (typeof input.quote !== 'string') return { ok: false, reason: 'quote_missing' };
  const quote = normalizeSpace(input.quote);
  const source = input.quoteField === 'title' ? input.title : input.text;
  if (source === null || source.trim().length === 0) return { ok: false, reason: 'quote_field_empty' };
  if (quote.length < QUOTE_MIN_CHARS || quote.length > QUOTE_MAX_CHARS) {
    return { ok: false, reason: 'quote_length' };
  }
  const haystack = normalizeSpace(source);
  if (!haystack.includes(quote)) return { ok: false, reason: 'quote_not_verbatim' };
  return { ok: true, value: { quote, quoteField: input.quoteField } };
}

/**
 * Cụm từ chào hàng: label phải nói NHU CẦU, không phải lời mời mua của người
 * bán. So sau khi bỏ dấu + chữ thường để bắt cả biến thể có/không dấu.
 */
const SALES_PHRASES = [
  'lien he',
  'giai phap cua chung toi',
  'cua chung toi',
  'uu dai',
  'khuyen mai',
  'giam gia',
  'mua ngay',
  'dang ky ngay',
  'dung thu',
  'bao gia',
  'chao hang',
  'gia tot',
  'tu van mien phi',
  'dat hang ngay',
  'hotline',
  'sale off',
];

export interface LabelCheckInput {
  label: unknown;
  /** Tên tổ chức của chính bản ghi (org_name). */
  orgName?: string | null;
  /** Tên thực thể đã biết (bảng `entity`), đã lọc sẵn ở tầng gọi. */
  entityNames?: readonly string[];
}

/**
 * Nhãn cụm mới: 3–12 từ tiếng Việt, nói nhu cầu, KHÔNG chứa tên riêng công
 * ty/tổ chức, không có cụm chào hàng, không có "!".
 */
export function checkLabel(input: LabelCheckInput): CheckResult<string> {
  if (typeof input.label !== 'string') return { ok: false, reason: 'label_missing' };
  const label = normalizeSpace(input.label);
  if (label.length === 0) return { ok: false, reason: 'label_missing' };
  if (label.includes('!')) return { ok: false, reason: 'label_exclamation' };
  const words = label.split(' ').filter((word) => word.length > 0);
  if (words.length < LABEL_MIN_WORDS || words.length > LABEL_MAX_WORDS) {
    return { ok: false, reason: 'label_words' };
  }

  const folded = foldVi(label);
  for (const phrase of SALES_PHRASES) {
    if (folded.includes(phrase)) return { ok: false, reason: 'label_sales' };
  }

  const org = typeof input.orgName === 'string' ? orgNameKey(input.orgName) : null;
  if (org !== null && org.length >= 3 && folded.includes(org)) {
    return { ok: false, reason: 'label_org_name' };
  }
  for (const name of input.entityNames ?? []) {
    const key = orgNameKey(name);
    // Tên một chữ quá ngắn dễ trùng từ thường ("AI", "VN"); bỏ qua.
    if (key.length < 4) continue;
    if (folded.includes(key)) return { ok: false, reason: 'label_org_name' };
  }

  return { ok: true, value: label };
}

/** Khoá so tên riêng: bỏ dấu, bỏ hậu tố loại hình doanh nghiệp, chữ thường. */
export function orgNameKey(name: string): string {
  return foldVi(foldName(name));
}

export function isDemandKind(value: unknown): value is DemandKind {
  return typeof value === 'string' && (DEMAND_KINDS as readonly string[]).includes(value);
}
