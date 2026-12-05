import type { ComposeRecord, TypedField } from './types.ts';

/** Tên trường chữ mà bộ kiểm trích dẫn/tên được phép soi. */
export const TEXT_FIELDS = ['title', 'text', 'quote', 'org_name'] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function walkNumbers(
  source: Record<string, unknown> | null | undefined,
  prefix: string,
  out: Map<string, number>,
): void {
  if (!source) return;
  for (const [key, value] of Object.entries(source)) {
    const path = prefix.length === 0 ? key : `${prefix}.${key}`;
    if (typeof value === 'number' && Number.isFinite(value)) {
      out.set(path, value);
    } else if (isPlainObject(value)) {
      walkNumbers(value, path, out);
    }
  }
}

/**
 * Trường SỐ có kiểu của bản ghi. Chỉ `metrics` và `attrs` (số) — không lấy mã
 * định danh, `externalId`, hay bất kỳ chuỗi tự do nào (07 §5 hàng Số).
 */
export function numberFields(record: ComposeRecord): Map<string, number> {
  const out = new Map<string, number>();
  walkNumbers(record.metrics ?? undefined, 'metrics', out);
  walkNumbers(record.attrs ?? undefined, 'attrs', out);
  return out;
}

function normaliseIso(value: string): string | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** Trường NGÀY có kiểu của bản ghi (`dates.*`). */
export function dateFields(record: ComposeRecord): Map<string, string> {
  const out = new Map<string, string>();
  const dates = record.dates ?? {};
  for (const [key, value] of Object.entries(dates)) {
    if (typeof value !== 'string') continue;
    const iso = normaliseIso(value);
    if (iso) out.set(`dates.${key}`, iso);
  }
  // `publishedAt`/`observedAt` là trường có kiểu ở mọi bản ghi.
  for (const [key, value] of [
    ['published_at', record.publishedAt],
    ['observed_at', record.observedAt],
  ] as const) {
    if (!value || out.has(`dates.${key}`)) continue;
    const iso = normaliseIso(value);
    if (iso) out.set(`dates.${key}`, iso);
  }
  return out;
}

/** Y/M/D của một ISO/ngày; null nếu không đọc được. */
export function dateParts(value: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (match) {
    return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return { y: parsed.getUTCFullYear(), m: parsed.getUTCMonth() + 1, d: parsed.getUTCDate() };
}

/** Mọi trường có kiểu của bản ghi, để bộ kiểm tra theo `value_refs`. */
export function typedFields(record: ComposeRecord): Map<string, TypedField> {
  const out = new Map<string, TypedField>();
  for (const [path, numeric] of numberFields(record)) {
    out.set(path, { path, kind: 'number', numeric });
  }
  for (const [path, iso] of dateFields(record)) {
    out.set(path, { path, kind: 'date', iso });
  }
  return out;
}

/** Chữ của bản ghi mà kiểm tên/trích dẫn được phép soi. */
export function textFieldEntries(record: ComposeRecord): [string, string][] {
  const out: [string, string][] = [];
  for (const field of TEXT_FIELDS) {
    const value =
      field === 'title'
        ? record.title
        : field === 'text'
          ? record.text
          : field === 'quote'
            ? record.quote
            : record.orgName;
    if (typeof value === 'string' && value.length > 0) out.push([field, value]);
  }
  return out;
}

/** Toàn bộ chữ của bản ghi, nối lại để kiểm tên/trích dẫn/nguồn phủ định. */
export function recordText(record: ComposeRecord): string {
  return textFieldEntries(record)
    .map(([, value]) => value)
    .join('\n');
}

/**
 * Kênh của bản ghi (để kiểm gán nhầm): `attrs.platforms`, `attrs.platform`,
 * tên nguồn, host của URL. Không dùng chữ tự do trong `text`.
 */
export function recordChannels(record: ComposeRecord): Set<string> {
  const out = new Set<string>();
  const add = (value: unknown): void => {
    if (typeof value !== 'string') return;
    for (const part of value.split(/[;,|/]/u)) {
      const token = part.trim().toLowerCase();
      if (token.length > 0) out.add(token);
    }
  };
  add(record.attrs?.platforms);
  add(record.attrs?.platform);
  out.add(record.sourceId.toLowerCase());
  for (const [alias, canonical] of Object.entries(SOURCE_CHANNELS)) {
    if (record.sourceId === alias) out.add(canonical);
  }
  if (record.url) {
    try {
      out.add(new URL(record.url).host.toLowerCase());
    } catch {
      /* URL hỏng: bỏ qua */
    }
  }
  return out;
}

/** Tên kênh hay xuất hiện trong chữ → tên nguồn/kênh chuẩn. */
export const SOURCE_CHANNELS: Record<string, string> = {
  hn: 'hacker news',
  ph: 'product hunt',
  github: 'github',
  reddit: 'reddit',
  x: 'x',
  g2: 'g2',
  vnw: 'vietnamworks',
  tender: 'báo đấu thầu',
  unikorn: 'unikorn',
  ads: 'facebook',
};

/** Kênh mà chữ trong câu có thể nhắc tới (chuẩn hoá thường). */
export const KNOWN_CHANNELS = [
  'facebook',
  'instagram',
  'messenger',
  'google',
  'youtube',
  'tiktok',
  'linkedin',
  'hacker news',
  'product hunt',
  'github',
  'reddit',
  'g2',
  'vietnamworks',
  'báo đấu thầu',
  'unikorn',
  'x',
];
