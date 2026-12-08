import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from '../db/connect.ts';
import { foldName } from '../select/resolve.ts';

/**
 * Luật xác định công ty mẹ của một tên sản phẩm (planning/doc-nhu-san-pham-tin-ai.md việc 11).
 *
 * Thứ tự:
 *  1. Tên thực thể MỞ ĐẦU bằng tên một công ty đã biết, thêm ít nhất một từ.
 *     So theo TỪ NGUYÊN trên chữ đã bỏ dấu: "Meta" không khớp "Metabase".
 *  2. Câu nguồn nói rõ quan hệ ("X của Y", "Y's X", "X by Y", "Y ra mắt X").
 *     Chỉ nhận câu có NGUYÊN VĂN trong bản ghi và chứa cả tên sản phẩm lẫn tên
 *     công ty mẹ.
 *  3. Không đủ bằng chứng → để nguyên, ghi lý do.
 *
 * BẪY: `source_record.org_name` là BÊN ĐĂNG BÀI, không phải công ty mẹ. Vì vậy
 * org_name chỉ là một ứng viên ở luật 1, và luật 1 chỉ gộp khi TÊN SẢN PHẨM bắt
 * đầu bằng ứng viên đó. Tin Salesforce trong feed OpenAI có org_name=OpenAI
 * nhưng tên "Salesforce" không bắt đầu bằng "OpenAI" nên không bị gộp.
 */

/** Chữ để so từ nguyên: bỏ dấu, đ→d, chữ thường, chỉ giữ chữ/số, gộp khoảng trắng. */
export function normalizedWords(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function wordTokens(input: string): string[] {
  const folded = normalizedWords(input);
  return folded.length === 0 ? [] : folded.split(' ');
}

export interface KnownCompany {
  name: string;
  /** Mã thực thể đã có; NULL khi mới chỉ biết tên (org_name/nguồn chính thức). */
  entityId: string | null;
}

/**
 * Tên công ty gợi ý từ `config/sources/*.json` nhóm ai-news: lấy `source.name`
 * trước ngoặc ("NVIDIA (blog)" → "NVIDIA") và trước dấu hai chấm.
 */
export function officialCompanyNames(configRoot: string): string[] {
  const out = new Set<string>();
  let files: string[] = [];
  try {
    files = readdirSync(configRoot).filter((name) => name.endsWith('.json'));
  } catch {
    return [];
  }
  for (const file of files) {
    try {
      const config = JSON.parse(readFileSync(join(configRoot, file), 'utf8')) as {
        source?: { name?: string };
        spec?: { group?: string };
      };
      if (config.spec?.group !== 'ai-news') continue;
      const raw = typeof config.source?.name === 'string' ? config.source.name : '';
      const name = raw.split('(')[0]?.split(':')[0]?.trim() ?? '';
      if (name.length > 0) out.add(name);
    } catch {
      // Bản khai hỏng không được làm sập bộ chọn; bỏ qua.
    }
  }
  return [...out].sort((a, b) => a.localeCompare(b));
}

/** Ứng viên công ty đã biết: thực thể company hiện có + tên từ org_name/nguồn chính thức. */
export function knownCompanies(
  db: Db,
  inputs: { excludeId?: string | null; orgNames?: readonly string[]; officialNames?: readonly string[] } = {},
): KnownCompany[] {
  const out: KnownCompany[] = [];
  const seen = new Set<string>();
  const push = (name: string, entityId: string | null): void => {
    const trimmed = name.normalize('NFC').trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2) return;
    const key = normalizedWords(trimmed);
    if (key.length === 0 || seen.has(key)) return;
    if (inputs.excludeId && entityId === inputs.excludeId) return;
    seen.add(key);
    out.push({ name: trimmed, entityId });
  };

  const rows = db
    .prepare(
      `SELECT id, name FROM entity
        WHERE merged_into IS NULL AND parent_id IS NULL AND kind = 'company'`,
    )
    .all() as { id: string; name: string }[];
  for (const row of rows) push(row.name, row.id);
  for (const name of inputs.orgNames ?? []) push(name, null);
  for (const name of inputs.officialNames ?? []) push(name, null);
  return out;
}

export interface ParentMatch {
  parentName: string;
  parentEntityId: string | null;
  rule: 'prefix';
  evidence: string;
}

/**
 * Luật 1: tên sản phẩm bắt đầu bằng tên công ty đã biết + ít nhất một từ nữa.
 * Ưu tiên ứng viên dài nhất (nhiều từ nhất) để "Google DeepMind" thắng "Google".
 */
export function matchParentByPrefix(productName: string, companies: readonly KnownCompany[]): ParentMatch | null {
  const product = wordTokens(productName);
  if (product.length < 2) return null;

  let best: { company: KnownCompany; tokens: number } | null = null;
  for (const company of companies) {
    const candidate = wordTokens(company.name);
    if (candidate.length === 0 || candidate.length >= product.length) continue;
    let same = true;
    for (let i = 0; i < candidate.length; i += 1) {
      if (product[i] !== candidate[i]) {
        same = false;
        break;
      }
    }
    if (!same) continue;
    if (!best || candidate.length > best.tokens) best = { company, tokens: candidate.length };
  }
  if (!best) return null;
  return {
    parentName: best.company.name,
    parentEntityId: best.company.entityId,
    rule: 'prefix',
    evidence: `Tên "${productName}" bắt đầu bằng công ty đã biết "${best.company.name}"`,
  };
}

/** Câu đã bỏ khoảng trắng thừa để so nguyên văn. */
function collapse(text: string): string {
  return text.normalize('NFC').replace(/\s+/g, ' ').trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Cụm tên công ty: 1–5 từ, bắt đầu bằng chữ hoa. */
const COMPANY_PATTERN = String.raw`[A-ZÀ-Ỹ][\p{L}\p{N}&.'’-]*(?:\s+(?:[A-ZÀ-Ỹ][\p{L}\p{N}&.'’-]*|of|the|and|for|&)){0,4}`;

const TRAILING_STOP = new Set(['of', 'the', 'and', 'for', 'va', 'và', 'cua', 'của']);

function cleanCompany(raw: string): string {
  let words = raw.normalize('NFC').trim().replace(/\s+/g, ' ').split(' ');
  while (words.length > 0 && TRAILING_STOP.has((words[words.length - 1] ?? '').toLowerCase())) {
    words = words.slice(0, -1);
  }
  return words.join(' ');
}

/**
 * Kiểm một cặp (công ty mẹ, câu trích) do LLM đề xuất: câu phải có NGUYÊN VĂN
 * trong bản ghi, và chứa cả tên sản phẩm lẫn tên công ty mẹ theo từ nguyên.
 */
export function quoteSupportsParent(
  quote: string,
  productName: string,
  parentName: string,
  sourceTexts: readonly string[],
): boolean {
  const normalizedQuote = collapse(quote);
  if (normalizedQuote.length < 8) return false;
  const product = normalizedWords(productName);
  const parent = normalizedWords(parentName);
  if (product.length === 0 || parent.length === 0) return false;
  // So theo cụm từ nguyên (có khoảng trắng hai đầu) để "Meta" không khớp "Metabase".
  const inQuote = ` ${normalizedWords(normalizedQuote)} `;
  if (!inQuote.includes(` ${product} `)) return false;
  if (!inQuote.includes(` ${parent} `)) return false;
  return sourceTexts.some((text) => collapse(text).includes(normalizedQuote));
}

export interface QuoteMatch {
  parentName: string;
  parentEntityId: string | null;
  rule: 'quote';
  evidence: string;
}

/**
 * Luật 2 (không cần LLM): tìm câu nói rõ quan hệ trong tiêu đề/nội dung bản ghi.
 * Trả `evidence` là đúng đoạn nguyên văn đã khớp, không phải câu do máy viết lại.
 */
export function matchParentByQuote(
  productName: string,
  sourceTexts: readonly string[],
): QuoteMatch | null {
  const product = escapeRegExp(productName.normalize('NFC').trim());
  if (product.length < 2) return null;

  const patterns: Array<{ re: RegExp; parentGroup: number; quoteGroup?: number }> = [
    // "X của Y"
    { re: new RegExp(`(${product})\\s+của\\s+(${COMPANY_PATTERN})`, 'u'), parentGroup: 2 },
    // "Y's X"
    { re: new RegExp(`(${COMPANY_PATTERN})['’]s\\s+(${product})`, 'u'), parentGroup: 1 },
    // "X by Y" / "X from Y"
    { re: new RegExp(`(${product})\\s*,?\\s+(?:by|from)\\s+(${COMPANY_PATTERN})`, 'u'), parentGroup: 2 },
    // "Y ra mắt/giới thiệu/phát hành X", "Y launches/introduces X"
    {
      re: new RegExp(
        `(${COMPANY_PATTERN})\\s+(?:ra mắt|giới thiệu|phát hành|tung ra|launches|introduces|announces|releases|unveils|debuts|ships)\\s+(?:the\\s+|a\\s+|an\\s+)?(${product})`,
        'u',
      ),
      parentGroup: 1,
    },
  ];

  for (const pattern of patterns) {
    for (const raw of sourceTexts) {
      const text = collapse(raw);
      const match = pattern.re.exec(text);
      if (!match) continue;
      const parentName = cleanCompany(match[pattern.parentGroup] ?? '');
      if (parentName.length < 2) continue;
      if (normalizedWords(parentName) === normalizedWords(productName)) continue;
      const quote = match[0].trim();
      if (!quoteSupportsParent(quote, productName, parentName, [text])) continue;
      return { parentName, parentEntityId: null, rule: 'quote', evidence: quote };
    }
  }
  return null;
}

export interface RecordText {
  title?: string | null;
  text?: string | null;
}

function sourceTextsOf(records: readonly RecordText[]): string[] {
  const out: string[] = [];
  for (const record of records) {
    for (const value of [record.title, record.text]) {
      if (typeof value === 'string' && value.trim().length > 0) out.push(value);
    }
  }
  return out;
}

export interface ParentDecision {
  parentName: string;
  parentEntityId: string | null;
  rule: 'prefix' | 'quote';
  evidence: string;
}

export interface DecisionMiss {
  reason: string;
}

export type DecisionResult = ParentDecision | DecisionMiss;

export function isParentDecision(result: DecisionResult): result is ParentDecision {
  return 'parentName' in result;
}

/**
 * Áp luật 1 rồi luật 2 cho một thực thể. Không ghi DB.
 * `known` nên được dựng một lần cho cả lượt chạy; org_name của bản ghi của
 * chính tin này được thêm vào trước khi gọi.
 */
export function decideParent(
  productName: string,
  companies: readonly KnownCompany[],
  records: readonly RecordText[],
): DecisionResult {
  const prefix = matchParentByPrefix(productName, companies);
  if (prefix) return prefix;
  const quote = matchParentByQuote(productName, sourceTextsOf(records));
  if (quote) return quote;
  return {
    reason:
      'tên không bắt đầu bằng công ty đã biết và câu nguồn không nói rõ quan hệ ' +
      '(không có "X của Y", "Y\'s X", "X by Y", "Y ra mắt X")',
  };
}

/** Bản ghi của một thực thể để tìm câu nói quan hệ: thẻ mới nhất trước. */
export function entityRecordTexts(db: Db, entityId: string, limit = 10): RecordText[] {
  const rows = db
    .prepare(
      // Cả tin đã đăng lẫn đề xuất (đang chờ, đang hoãn): tầng hiểu biết cần ngữ cảnh
      // để phân biệt trùng tên ("Coral" startup ≠ Coral của Google) kể cả khi tin chưa đăng.
      `SELECT DISTINCT r.title AS title, r.text AS text
         FROM selection_proposal sp
         JOIN source_record r ON r.record_id IN (SELECT value FROM json_each(sp.record_ids_json))
        WHERE sp.entity_id = ? OR sp.product_entity_id = ?
        ORDER BY sp.id DESC
        LIMIT ?`,
    )
    .all(entityId, entityId, limit) as RecordText[];
  return rows;
}

/** org_name của các bản ghi gắn với thực thể (chỉ để làm ứng viên luật 1). */
export function entityOrgNames(db: Db, entityId: string, limit = 10): string[] {
  const rows = db
    .prepare(
      `SELECT DISTINCT r.org_name AS org
         FROM card c
         JOIN source_record r ON r.record_id IN (
           SELECT value FROM json_each(c.record_ids_json)
         )
        WHERE c.entity_id = ? AND c.status = 'published'
          AND r.org_name IS NOT NULL AND trim(r.org_name) <> ''
        LIMIT ?`,
    )
    .all(entityId, limit) as { org: string }[];
  return rows.map((row) => row.org);
}

/** Tên đã gập dùng để so khớp chính xác (alias thực thể). */
export { foldName };
