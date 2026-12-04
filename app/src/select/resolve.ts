import { createHash } from 'node:crypto';
import type { Db } from '../db/connect.ts';

/**
 * Phân giải thực thể (kien-truc/05 §4.5, prd/06 §4).
 *
 * Thứ tự khớp: mã số thuế > domain > tên đã gập khớp CHÍNH XÁC trong
 * `entity_alias`. Chỉ gộp khi bỏ dấu là KHÔNG đủ: "Sao Việt" và "Sao Viet" là
 * hai thực thể khác nhau (mẹ/con cũng là quan hệ, không gộp ở đây).
 */

/** Hậu tố loại hình doanh nghiệp được bỏ khi gập tên (giữ nguyên dấu tiếng Việt). */
const SUFFIX_TOKENS = new Set([
  'tnhh',
  'mtv',
  'cp',
  'jsc',
  'llc',
  'inc',
  'corp',
  'ltd',
  'co',
  'company',
  'cty',
]);

const SUFFIX_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['cổ', 'phần'],
  ['cong', 'ty'],
  ['công', 'ty'],
];

/** "Công ty TNHH MTV Sao Việt Co., Ltd." → "sao việt". */
export function foldName(input: string): string {
  let text = input.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  let changed = true;
  while (changed && text.length > 0) {
    changed = false;

    // Bỏ cặp hậu tố ở ĐẦU hoặc CUỐI ("cổ phần", "công ty").
    for (const [first, second] of SUFFIX_PAIRS) {
      const prefix = `${first} ${second}`;
      if (text === prefix) {
        text = '';
        changed = true;
        break;
      }
      if (text.startsWith(`${prefix} `)) {
        text = text.slice(prefix.length + 1).trim();
        changed = true;
        break;
      }
      if (text.endsWith(` ${prefix}`)) {
        text = text.slice(0, -prefix.length - 1).trim();
        changed = true;
        break;
      }
    }
    if (changed) continue;

    const tokens = text.split(' ');
    const first = tokens[0];
    const last = tokens[tokens.length - 1];
    if (first !== undefined && isSuffixToken(first) && tokens.length > 1) {
      text = tokens.slice(1).join(' ');
      changed = true;
      continue;
    }
    if (last !== undefined && isSuffixToken(last) && tokens.length > 1) {
      text = tokens.slice(0, -1).join(' ');
      changed = true;
    }
  }
  return text.normalize('NFC').trim().replace(/\s+/g, ' ');
}

function isSuffixToken(token: string): boolean {
  // "Co.," / "Ltd." / "TNHH," — bỏ dấu câu hai đầu token khi so.
  const bare = token.replace(/^[.,;:()[\]]+|[.,;:()[\]]+$/g, '');
  return SUFFIX_TOKENS.has(bare);
}

/** Slug ổn định từ tên đã gập: bỏ dấu, đ→d, chỉ a-z0-9 và '-'. */
export function slugify(input: string): string {
  const base = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
  return base.length > 0 ? base : 'entity';
}

/** Domain so khớp: bỏ scheme, "www.", cổng, đường dẫn; chữ thường. */
export function normalizeDomain(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (trimmed.length === 0) return null;
  let value = trimmed;
  const scheme = value.indexOf('://');
  if (scheme !== -1) value = value.slice(scheme + 3);
  value = value.split('/')[0] ?? '';
  value = value.split('?')[0] ?? '';
  value = value.split('#')[0] ?? '';
  value = value.replace(/:\d+$/, '');
  value = value.replace(/^www\./, '');
  value = value.replace(/\.+$/, '');
  return value.length > 0 ? value : null;
}

export type MatchedBy = 'tax_id' | 'domain' | 'name' | 'created';

export interface ResolveInput {
  name: string;
  domain?: string | null;
  taxId?: string | null;
  sourceId?: string | null;
  /** Mốc ISO cho created_at/updated_at (test truyền cố định). */
  now?: string;
}

export interface ResolveResult {
  entityId: string;
  created: boolean;
  matchedBy: MatchedBy;
}

function canonicalId(db: Db, entityId: string): string {
  let current = entityId;
  for (let i = 0; i < 32; i += 1) {
    const row = db.prepare('SELECT merged_into FROM entity WHERE id = ?').get(current) as
      | { merged_into: string | null }
      | undefined;
    if (!row || row.merged_into === null) return current;
    current = row.merged_into;
  }
  return current;
}

function insertAlias(
  db: Db,
  input: { entityId: string; alias: string; folded: string; sourceId: string | null; now: string },
): void {
  db.prepare(
    `INSERT INTO entity_alias (entity_id, alias, alias_folded, source_id, confidence, decided_by,
                              created_at)
     VALUES (?, ?, ?, ?, NULL, 'resolve', ?)
     ON CONFLICT (alias_folded, entity_id) DO NOTHING`,
  ).run(input.entityId, input.alias, input.folded, input.sourceId, input.now);
}

/**
 * Phân giải một tên công ty. Trả `matchedBy` để biết vì sao gộp; `created` khi
 * phải tạo thực thể mới. Mã thực thể là slug của tên đã gập, thêm hậu tố băm
 * khi slug đã bị thực thể KHÁC chiếm (tránh gộp "Sao Việt" với "Sao Viet").
 */
export function resolveEntity(db: Db, input: ResolveInput): ResolveResult {
  const trimmed = input.name.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0) throw new Error('resolveEntity: tên rỗng');
  const now = input.now ?? new Date().toISOString();
  const sourceId = input.sourceId ?? null;
  const folded = foldName(trimmed);
  const taxId = typeof input.taxId === 'string' ? input.taxId.trim() : '';
  const domain = typeof input.domain === 'string' ? normalizeDomain(input.domain) : null;

  const reuse = (entityId: string, matchedBy: MatchedBy): ResolveResult => {
    const canonical = canonicalId(db, entityId);
    insertAlias(db, { entityId: canonical, alias: trimmed, folded, sourceId, now });
    return { entityId: canonical, created: false, matchedBy };
  };

  if (taxId.length > 0) {
    const row = db
      .prepare('SELECT id FROM entity WHERE tax_id = ? ORDER BY id LIMIT 1')
      .get(taxId) as { id: string } | undefined;
    if (row) return reuse(row.id, 'tax_id');
  }

  if (domain !== null) {
    const row = db
      .prepare('SELECT id FROM entity WHERE domain = ? ORDER BY id LIMIT 1')
      .get(domain) as { id: string } | undefined;
    if (row) return reuse(row.id, 'domain');
  }

  if (folded.length > 0) {
    const row = db
      .prepare('SELECT entity_id FROM entity_alias WHERE alias_folded = ? ORDER BY id LIMIT 1')
      .get(folded) as { entity_id: string } | undefined;
    if (row) return reuse(row.entity_id, 'name');
  }

  let entityId = slugify(folded.length > 0 ? folded : trimmed);
  const exists = db.prepare('SELECT id, name FROM entity WHERE id = ?').get(entityId) as
    | { id: string; name: string }
    | undefined;
  if (exists) {
    // Slug đã có chủ. Cùng tên đã gập (dòng tạo tay thiếu alias) thì dùng lại;
    // khác tên đã gập thì đây là hai thực thể khác nhau — thêm hậu tố băm.
    if (foldName(exists.name) === folded) return reuse(exists.id, 'name');
    entityId = `${entityId}-${createHash('sha256').update(folded).digest('hex').slice(0, 6)}`;
  }
  let attempt = 0;
  while (db.prepare('SELECT id FROM entity WHERE id = ?').get(entityId)) {
    attempt += 1;
    entityId = `${slugify(folded)}-${createHash('sha256').update(`${folded}#${attempt}`).digest('hex').slice(0, 6)}`;
  }

  db.prepare(
    `INSERT INTO entity (id, kind, name, domain, tax_id, merged_into, created_at, updated_at)
     VALUES (?, 'company', ?, ?, ?, NULL, ?, ?)`,
  ).run(entityId, trimmed, domain, taxId.length > 0 ? taxId : null, now, now);
  insertAlias(db, { entityId, alias: trimmed, folded, sourceId, now });
  return { entityId, created: true, matchedBy: 'created' };
}
