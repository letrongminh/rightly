import { publicFlagsOf } from '../worker/common.ts';
import type { PublicFlags } from '../worker/common.ts';

export type { PublicFlags } from '../worker/common.ts';

/**
 * Cờ công khai theo nguồn (D11) và bộ lọc thẻ cho khách chưa đăng nhập.
 *
 * Quy tắc: `publicDisplay` / `publicIndex` đọc từ bản khai nguồn trong
 * `source.config_json`. Thiếu = TẮT (điều #8: người bật, agent không tự bật).
 * `RIGHTLY_DEMO_PUBLIC=1` chỉ dùng cho bản demo cục bộ — coi mọi nguồn là công
 * khai. Mặc định tắt; không đặt biến này trên môi trường thật.
 */

export interface SourceFlagRow {
  id: string;
  name: string;
  config_json: string;
}

export const NO_PUBLIC_FLAGS: PublicFlags = { publicDisplay: false, publicIndex: false };

export function flagsOfSource(row: SourceFlagRow | null | undefined): PublicFlags {
  if (!row) return NO_PUBLIC_FLAGS;
  try {
    const parsed = JSON.parse(row.config_json) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return NO_PUBLIC_FLAGS;
    const config = parsed as Record<string, unknown>;
    const spec =
      config.spec && typeof config.spec === 'object' && !Array.isArray(config.spec)
        ? (config.spec as Record<string, unknown>)
        : {};
    return publicFlagsOf({ ...config, spec } as Parameters<typeof publicFlagsOf>[0]);
  } catch {
    return NO_PUBLIC_FLAGS;
  }
}

export function demoPublicEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.RIGHTLY_DEMO_PUBLIC === '1';
}

/** `record_id` có dạng `source_id:external_id:content_version:mapping_version`. */
export function sourceIdOfRecordId(recordId: string): string | null {
  if (typeof recordId !== 'string') return null;
  const index = recordId.indexOf(':');
  if (index <= 0) return null;
  return recordId.slice(0, index);
}

/** Mọi nguồn mà một thẻ dựa vào (từ `card.record_ids_json`), bỏ trùng, giữ thứ tự. */
export function sourceIdsOfRecordIds(raw: unknown): string[] {
  let ids: unknown = raw;
  if (typeof raw === 'string') {
    try {
      ids = JSON.parse(raw) as unknown;
    } catch {
      return [];
    }
  }
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of ids) {
    if (typeof item !== 'string') continue;
    const sourceId = sourceIdOfRecordId(item);
    if (sourceId && !seen.has(sourceId)) {
      seen.add(sourceId);
      out.push(sourceId);
    }
  }
  return out;
}

export interface PublicFilterOptions {
  demoPublic?: boolean;
}

export interface PublicFilterResult<T> {
  visible: T[];
  hidden: T[];
  /** Số thẻ bị ẩn theo từng nguồn không công khai. */
  hiddenBySource: Record<string, number>;
}

/**
 * Lọc thẻ cho khách chưa đăng nhập: một thẻ chỉ hiện khi MỌI nguồn nó dựa vào
 * đều bật `publicDisplay`. Thẻ không rõ nguồn bị ẩn (mặc định tắt).
 */
export function filterPublicCards<T extends { sourceIds: string[] }>(
  cards: T[],
  sources: Map<string, SourceFlagRow>,
  options: PublicFilterOptions = {},
): PublicFilterResult<T> {
  const demo = options.demoPublic === true;
  const visible: T[] = [];
  const hidden: T[] = [];
  const hiddenBySource: Record<string, number> = {};

  for (const card of cards) {
    const ids = card.sourceIds;
    const isPublic =
      demo ||
      (ids.length > 0 && ids.every((id) => flagsOfSource(sources.get(id)).publicDisplay));
    if (isPublic) {
      visible.push(card);
      continue;
    }
    hidden.push(card);
    for (const id of ids.length > 0 ? ids : ['(không rõ)']) {
      hiddenBySource[id] = (hiddenBySource[id] ?? 0) + 1;
    }
  }

  return { visible, hidden, hiddenBySource };
}
