import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from '../db/connect.ts';

/** Một bản khai nguồn đọc từ `config/sources/<id>.json`. */
export interface SourceConfig {
  id: string;
  spec: {
    name?: unknown;
    id?: unknown;
    tier?: unknown;
    connector?: unknown;
    capDay?: unknown;
    capMonth?: unknown;
    legal?: unknown;
    params?: unknown;
    input?: unknown;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export type SourceTier = 'green' | 'grey' | 'capture';

/** Bản khai đọc từ DB (cột `source`). */
export interface SourceRow {
  id: string;
  name: string;
  tier: SourceTier;
  kind: string;
  provider_ref: string | null;
  config_json: string;
  legal_hash: string | null;
  created_at: string;
  updated_at: string;
}

const TIERS: readonly SourceTier[] = ['green', 'grey', 'capture'];

/** JSON với mọi khoá object sắp xếp: cùng nội dung → cùng chuỗi → cùng băm. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
}

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

/** Băm khối legal + tầng + kiểu kết nối (kien-truc/05 §4.4). */
export function legalHashOf(config: SourceConfig): string {
  return sha256Hex(
    canonicalJson({
      legal: config.spec.legal ?? null,
      tier: config.spec.tier ?? null,
      connector: config.spec.connector ?? null,
    }),
  );
}

export function microFromUsd(usd: number): number {
  if (!Number.isFinite(usd) || usd < 0) {
    throw new Error(`Số USD không hợp lệ: ${String(usd)}`);
  }
  return Math.round(usd * 1_000_000);
}

export function usdFromMicro(micro: number): number {
  return micro / 1_000_000;
}

function validateSourceConfig(raw: unknown, file: string): SourceConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Bản khai ${file}: phải là object JSON`);
  }
  const config = raw as SourceConfig;
  if (typeof config.id !== 'string' || config.id.trim().length === 0) {
    throw new Error(`Bản khai ${file}: thiếu "id"`);
  }
  const spec = config.spec;
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    throw new Error(`Bản khai ${config.id}: thiếu "spec"`);
  }
  if (typeof spec.tier !== 'string' || !TIERS.includes(spec.tier as SourceTier)) {
    throw new Error(`Bản khai ${config.id}: spec.tier phải là green|grey|capture`);
  }
  if (typeof spec.connector !== 'string' || spec.connector.trim().length === 0) {
    throw new Error(`Bản khai ${config.id}: thiếu spec.connector`);
  }
  if (spec.capDay !== undefined && (typeof spec.capDay !== 'number' || !Number.isFinite(spec.capDay) || spec.capDay < 0)) {
    throw new Error(`Bản khai ${config.id}: spec.capDay phải là số >= 0`);
  }
  if (spec.capMonth !== undefined && (typeof spec.capMonth !== 'number' || !Number.isFinite(spec.capMonth) || spec.capMonth < 0)) {
    throw new Error(`Bản khai ${config.id}: spec.capMonth phải là số >= 0`);
  }
  return config;
}

/** Đọc mọi `config/sources/*.json` theo thứ tự tên file; bản khai hỏng → throw. */
export function readSourceConfigs(configDir: string): SourceConfig[] {
  const files = readdirSync(configDir)
    .filter((name) => name.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b));

  const configs: SourceConfig[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const raw = JSON.parse(readFileSync(join(configDir, file), 'utf8')) as unknown;
    const config = validateSourceConfig(raw, file);
    if (seen.has(config.id)) throw new Error(`Bản khai trùng id "${config.id}" (${file})`);
    seen.add(config.id);
    configs.push(config);
  }
  return configs;
}

export function readSourceConfig(configDir: string, sourceId: string): SourceConfig | undefined {
  return readSourceConfigs(configDir).find((config) => config.id === sourceId);
}

export function getSourceRow(db: Db, sourceId: string): SourceRow | undefined {
  return db.prepare('SELECT * FROM source WHERE id = ?').get(sourceId) as SourceRow | undefined;
}

export function parseSourceConfig(row: Pick<SourceRow, 'config_json'>): SourceConfig {
  const raw = JSON.parse(row.config_json) as unknown;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('source.config_json không phải object');
  }
  return raw as SourceConfig;
}

export function sourceCapsMicro(config: SourceConfig): { dayMicroUsd: number; monthMicroUsd: number } {
  const day = typeof config.spec.capDay === 'number' ? config.spec.capDay : 0;
  const month = typeof config.spec.capMonth === 'number' ? config.spec.capMonth : 0;
  return { dayMicroUsd: microFromUsd(day), monthMicroUsd: microFromUsd(month) };
}

export function legalBlockOf(config: SourceConfig): Record<string, unknown> | null {
  const legal = config.spec.legal;
  if (!legal || typeof legal !== 'object' || Array.isArray(legal)) return null;
  return legal as Record<string, unknown>;
}

/** Chỉ nhận chuỗi khác rỗng (đã trim); còn lại trả null. */
export function nonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
