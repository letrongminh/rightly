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
  archived_at: string | null;
  config_rejected_at: string | null;
  config_rejected_path: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Khoá nhạy cảm (điều #1, điều #5): MỘT mẫu dùng cho cả việc TỪ CHỐI lưu bản
 * khai và việc CHE diff audit, để hai đường không lệch nhau. Không dùng mẫu
 * rộng kiểu "key" (sẽ che nhầm `keywords`).
 */
const SENSITIVE_KEY =
  /cookie|session.?token|login|password|passwd|authorization|bearer|credential|secret|api.?key|api.?token|access.?token|refresh.?token|private.?key|^token$|^auth$/i;

/** Giá trị bí mật: chuỗi bắt đầu bằng "Bearer " hoặc "Basic ". */
const SENSITIVE_VALUE = /^\s*(?:Bearer|Basic)\s+\S/i;

/**
 * Đường dẫn tới khoá/giá trị nhạy cảm đầu tiên (duyệt sâu). Trả đường dẫn khoá
 * khi tên khoá khớp, hoặc đường dẫn node khi giá trị chuỗi là Bearer/Basic.
 */
export function findSensitiveInput(value: unknown, path = '$'): string | null {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const found = findSensitiveInput(value[index], `${path}[${index}]`);
      if (found) return found;
    }
    return null;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY.test(key)) return `${path}.${key}`;
      const found = findSensitiveInput(child, `${path}.${key}`);
      if (found) return found;
    }
    return null;
  }
  if (typeof value === 'string' && SENSITIVE_VALUE.test(value)) return path;
  return null;
}

/** Giữ tên cũ cho cổng và mã đang gọi: cùng một mẫu nhạy cảm. */
export const findLoginInput = findSensitiveInput;

/** Điều #1: từ chối input có cookies/sessionToken/login/password/Authorization… */
export function assertNoLoginInput(value: unknown): void {
  const found = findSensitiveInput(value);
  if (found) {
    throw new Error(
      `Input có trường đăng nhập (${found}); điều #1 cấm dùng cookie/tài khoản để lấy dữ liệu`,
    );
  }
}

/** Bản sao đã che giá trị dưới khoá nhạy cảm hoặc giá trị Bearer/Basic (audit diff). */
export function redactSecrets(value: unknown, path = '$'): unknown {
  if (Array.isArray(value)) return value.map((item, index) => redactSecrets(item, `${path}[${index}]`));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY.test(key) ? '[redacted]' : redactSecrets(child, `${path}.${key}`);
    }
    return out;
  }
  if (typeof value === 'string' && SENSITIVE_VALUE.test(value)) return '[redacted]';
  return value;
}

/** Che bí mật trong một `config_json` đọc từ DB; JSON hỏng thì không trả nội dung. */
export function redactConfigJson(json: string): unknown {
  try {
    return redactSecrets(JSON.parse(json) as unknown);
  } catch {
    return '[unparseable]';
  }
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
  // Cờ pháp lý công khai (D11): nếu có thì phải là boolean; thiếu = tắt.
  for (const key of ['publicDisplay', 'publicIndex'] as const) {
    if (config[key] !== undefined && typeof config[key] !== 'boolean') {
      throw new Error(`Bản khai ${config.id}: ${key} phải là true hoặc false`);
    }
    if (spec[key] !== undefined && typeof spec[key] !== 'boolean') {
      throw new Error(`Bản khai ${config.id}: spec.${key} phải là true hoặc false`);
    }
  }
  return config;
}

/** Cờ hiển thị/lập chỉ mục công khai theo nguồn (D11); mặc định TẮT, thiếu = tắt. */
export interface PublicFlags {
  publicDisplay: boolean;
  publicIndex: boolean;
}

/**
 * Đọc `publicDisplay` / `publicIndex` từ bản khai. Nhận cả khoá ở gốc lẫn trong
 * `spec`; chỉ đúng `true` mới bật (agent không tự bật — điều #8, D11).
 */
export function publicFlagsOf(config: SourceConfig): PublicFlags {
  const flag = (key: 'publicDisplay' | 'publicIndex'): boolean =>
    config[key] === true || config.spec[key] === true;
  return { publicDisplay: flag('publicDisplay'), publicIndex: flag('publicIndex') };
}

/** Bản khai bị từ chối trước khi ghi DB: chỉ giữ đường dẫn khoá, không giữ nội dung. */
export interface RejectedSource {
  file: string;
  id: string | null;
  keyPath: string;
}

export interface ReadSourcesResult {
  configs: SourceConfig[];
  rejected: RejectedSource[];
}

/**
 * Đọc mọi `config/sources/*.json` theo thứ tự tên file; bản khai hỏng → throw.
 * Bản khai có khoá giống đăng nhập (điều #1) bị TỪ CHỐI, không trả về để ghi DB.
 */
export function readSourceConfigs(configDir: string): ReadSourcesResult {
  const files = readdirSync(configDir)
    .filter((name) => name.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b));

  const configs: SourceConfig[] = [];
  const rejected: RejectedSource[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const raw = JSON.parse(readFileSync(join(configDir, file), 'utf8')) as unknown;
    const config = validateSourceConfig(raw, file);
    const keyPath = findSensitiveInput(config);
    if (keyPath !== null) {
      rejected.push({ file, id: config.id, keyPath });
      continue;
    }
    if (seen.has(config.id)) throw new Error(`Bản khai trùng id "${config.id}" (${file})`);
    seen.add(config.id);
    configs.push(config);
  }
  return { configs, rejected };
}

export function readSourceConfig(configDir: string, sourceId: string): SourceConfig | undefined {
  return readSourceConfigs(configDir).configs.find((config) => config.id === sourceId);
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

/**
 * Nguồn có gọi actor Apify: connector CHỨA `apify_actor`, không so khớp tuyệt
 * đối. `ph` khai `rss + apify_actor`; so khớp tuyệt đối từng làm nó lọt lưới
 * "nguồn miễn phí" và bỏ qua trần hệ thống.
 */
export function connectorIsApify(config: SourceConfig): boolean {
  const connector = config.spec.connector;
  return typeof connector === 'string' && connector.includes('apify_actor');
}

/** Nguồn miễn phí: KHÔNG gọi actor Apify và không đặt trần ngày/tháng. */
export function isFreeSource(config: SourceConfig): boolean {
  const caps = sourceCapsMicro(config);
  return (
    !connectorIsApify(config) &&
    caps.dayMicroUsd === 0 &&
    caps.monthMicroUsd === 0
  );
}

/** Nguồn không đặt trần ngày lẫn tháng (bất kể kiểu kết nối). */
export function hasZeroCaps(config: SourceConfig): boolean {
  const caps = sourceCapsMicro(config);
  return caps.dayMicroUsd === 0 && caps.monthMicroUsd === 0;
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
