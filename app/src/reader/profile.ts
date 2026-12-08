import type { Db } from '../db/connect.ts';
import { foldVi } from '../db/search.ts';
import { MAX_WATCH } from './library.ts';
import { topCompanyId } from '../company/lineage.ts';

/**
 * Hộp hồ sơ người đọc (planning/tin-noi-ve-minh.md việc 2, CPO 08/12/2026).
 *
 * Người đọc khai: sản phẩm (một dòng), nhóm khách/ngành (chọn nhiều + tự gõ), và
 * tuỳ chọn "công ty quan tâm". Chọn công ty ở đây tự tạo `watch_item` với
 * `origin = 'profile'`; bỏ chọn chỉ xoá dòng do hồ sơ tạo, không đụng công ty
 * người đọc tự theo dõi (`origin = 'manual'`).
 *
 * Chỉ ghi `product` và `segments_json` của bảng `reader_profile`; `competitors_json`
 * và `market` để nguyên (hồ sơ không hỏi đối thủ — CPO 07/12/2026).
 */

export const MAX_PRODUCT_CHARS = 200;
export const MAX_SEGMENTS = 10;
export const MAX_SEGMENT_CHARS = 40;
export const MAX_PROFILE_COMPANIES = 20;

/** Nhóm khách gợi ý; người đọc vẫn gõ thêm được nhóm khác. */
export const SEGMENT_OPTIONS = [
  'SaaS / phần mềm',
  'Thương mại điện tử',
  'Tài chính – ngân hàng',
  'Bảo hiểm',
  'Giáo dục',
  'Y tế',
  'Sản xuất',
  'Bán lẻ',
  'Marketing / agency',
  'Logistics',
  'Bất động sản',
  'Khu vực công',
  'AI / dữ liệu',
];

export interface ProfileCompany {
  id: string;
  name: string;
}

export interface ReaderProfileData {
  product: string | null;
  segments: string[];
  companies: ProfileCompany[];
  updatedAt: string | null;
}

export interface ProfileInput {
  product: string;
  segments: string[];
  companies: string[];
}

function collapse(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSegments(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

/** Công ty đang theo dõi do hồ sơ tạo (không gồm công ty tự theo dõi). */
export function profileCompanyIds(db: Db, readerId: string): string[] {
  const rows = db
    .prepare(
      `SELECT entity_id FROM watch_item
        WHERE reader_id = ? AND kind = 'company' AND origin = 'profile'
          AND status = 'active' AND entity_id IS NOT NULL
        ORDER BY created_at ASC, id ASC`,
    )
    .all(readerId) as Array<{ entity_id: string }>;
  // Sản phẩm đã gộp về công ty mẹ: hồ sơ hiện công ty mẹ.
  return [...new Set(rows.map((row) => topCompanyId(db, row.entity_id)))];
}

export function loadReaderProfile(db: Db, readerId: string): ReaderProfileData {
  const row = db
    .prepare(`SELECT product, segments_json, updated_at FROM reader_profile WHERE reader_id = ?`)
    .get(readerId) as { product: string | null; segments_json: string; updated_at: string } | undefined;
  const ids = profileCompanyIds(db, readerId);
  const names = new Map<string, string>();
  for (const id of ids) {
    const entity = db.prepare(`SELECT name FROM entity WHERE id = ?`).get(id) as { name: string } | undefined;
    if (entity) names.set(id, entity.name);
  }
  return {
    product: row?.product ?? null,
    segments: row ? parseSegments(row.segments_json) : [],
    companies: ids.filter((id) => names.has(id)).map((id) => ({ id, name: names.get(id) ?? id })),
    updatedAt: row?.updated_at ?? null,
  };
}

export function profileIsEmpty(profile: ReaderProfileData): boolean {
  return !(profile.product && profile.product.trim().length > 0) && profile.segments.length === 0;
}

function cleanProduct(value: unknown): string {
  return collapse(value).slice(0, MAX_PRODUCT_CHARS);
}

function cleanSegments(values: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const label = collapse(value).slice(0, MAX_SEGMENT_CHARS);
    if (!label) continue;
    const key = foldVi(label);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
    if (out.length >= MAX_SEGMENTS) break;
  }
  return out;
}

/** Mã công ty hợp lệ, không trùng, tối đa 20. Tên công ty cũng nhận (ô thêm không cần JS). */
export function resolveCompanyIds(db: Db, values: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of values) {
    const value = collapse(raw);
    if (!value) continue;
    const row = db
      .prepare(
        `SELECT id FROM entity
          WHERE merged_into IS NULL
            AND (id = ? OR (kind = 'company' AND parent_id IS NULL AND lower(name) = lower(?)))
          ORDER BY (id = ?) DESC LIMIT 1`,
      )
      .get(value, value, value) as { id: string } | undefined;
    if (!row) continue;
    // Mã sản phẩm đã gộp → công ty mẹ.
    const companyId = topCompanyId(db, row.id);
    if (seen.has(companyId)) continue;
    seen.add(companyId);
    out.push(companyId);
    if (out.length >= MAX_PROFILE_COMPANIES) break;
  }
  return out;
}

export interface SaveResult {
  profile: ReaderProfileData;
  product: boolean;
  segments: number;
  companies: number;
}

/**
 * Ghi hồ sơ và đồng bộ công ty quan tâm. Trả hồ sơ sau khi ghi.
 * Bỏ trống được: sản phẩm rỗng, không nhóm nào, không công ty nào.
 */
export function saveReaderProfile(
  db: Db,
  readerId: string,
  input: ProfileInput,
  now: Date,
): SaveResult {
  const product = cleanProduct(input.product);
  const segments = cleanSegments(input.segments);
  const desired = resolveCompanyIds(db, input.companies);
  const at = now.toISOString();
  const write = db.transaction(() => {
    db.prepare(
      `INSERT INTO reader_profile (reader_id, product, segments_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(reader_id) DO UPDATE SET
         product = excluded.product,
         segments_json = excluded.segments_json,
         updated_at = excluded.updated_at`,
    ).run(readerId, product || null, JSON.stringify(segments), at);

    // Chỉ xoá dòng do hồ sơ tạo. Công ty tự theo dõi (origin 'manual') không bị đụng.
    const current = profileCompanyIds(db, readerId);
    for (const entityId of current) {
      if (!desired.includes(entityId)) {
        db.prepare(
          `DELETE FROM watch_item
            WHERE reader_id = ? AND kind = 'company' AND origin = 'profile' AND entity_id = ?`,
        ).run(readerId, entityId);
      }
    }
    const count = (db.prepare(`SELECT COUNT(*) AS n FROM watch_item WHERE reader_id = ?`).get(readerId) as {
      n: number;
    }).n;
    let room = Math.max(0, MAX_WATCH - count);
    for (const entityId of desired) {
      if (room <= 0) break;
      const exists = db
        .prepare(`SELECT 1 FROM watch_item WHERE reader_id = ? AND kind = 'company' AND entity_id = ?`)
        .get(readerId, entityId);
      if (exists) continue;
      db.prepare(
        `INSERT INTO watch_item (reader_id, kind, entity_id, origin, status, created_at)
         VALUES (?, 'company', ?, 'profile', 'active', ?)`,
      ).run(readerId, entityId, at);
      room -= 1;
    }
  });
  write();
  return { profile: loadReaderProfile(db, readerId), product: product.length > 0, segments: segments.length, companies: desired.length };
}

/** Công ty có tin công khai, khớp câu tìm theo tên (không phân biệt hoa/thường, có dấu). */
export function searchProfileCompanies(db: Db, query: string, limit = 10): ProfileCompany[] {
  const q = foldVi(collapse(query)).slice(0, 80);
  const rows = db
    .prepare(
      `SELECT e.id, e.name, COUNT(c.id) AS n
         FROM entity e JOIN card c ON c.entity_id = e.id
        WHERE c.status = 'published' AND e.merged_into IS NULL AND e.kind = 'company'
          AND e.parent_id IS NULL
        GROUP BY e.id, e.name
        ORDER BY n DESC, e.name ASC`,
    )
    .all() as Array<{ id: string; name: string; n: number }>;
  if (!q) return rows.slice(0, limit).map(({ id, name }) => ({ id, name }));
  return rows
    .filter((row) => foldVi(row.name).includes(q) || foldVi(row.id).includes(q))
    .slice(0, limit)
    .map(({ id, name }) => ({ id, name }));
}

/** Danh sách công ty cho ô chọn (thẻ datalist) khi người đọc chưa gõ gì. */
export function profileCompanyOptions(db: Db, limit = 100): ProfileCompany[] {
  return searchProfileCompanies(db, '', limit);
}
