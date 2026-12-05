import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from '../db/connect.ts';
import type {
  ContentConfigFiles,
  ContentTemplate,
  TemplateOutputField,
  TemplatePointer,
  TemplateSection,
} from './types.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CONTENT_ROOT = join(HERE, '..', '..', '..', 'config', 'content');

const SECTIONS: TemplateSection[] = ['lead', 'item', 'issue_intro', 'noi_ca_nhan', 'verifier'];

const DEFAULT_TEMPLATE: Record<string, string> = {
  lead: 'tin_chinh',
  item: 'tin_muc',
  issue_intro: 'mo_so',
  noi_ca_nhan: 'noi_ca_nhan',
  verifier: 'kiem_cheo',
};

let cache: ContentConfigFiles | null = null;

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stringArray(value: unknown, path: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`config/content: ${path} phải là mảng chuỗi`);
  }
  return value as string[];
}

function outputOf(value: unknown, path: string): Record<string, TemplateOutputField> {
  if (!isObject(value)) throw new Error(`config/content: ${path} phải là object`);
  const out: Record<string, TemplateOutputField> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!isObject(raw)) throw new Error(`config/content: ${path}.${key} phải là object`);
    const field: TemplateOutputField = {};
    if (raw.max_chars !== undefined) {
      if (!Number.isInteger(raw.max_chars) || (raw.max_chars as number) <= 0) {
        throw new Error(`config/content: ${path}.${key}.max_chars phải là số nguyên > 0`);
      }
      field.max_chars = raw.max_chars as number;
    }
    if (raw.max_items !== undefined) {
      if (!Number.isInteger(raw.max_items) || (raw.max_items as number) <= 0) {
        throw new Error(`config/content: ${path}.${key}.max_items phải là số nguyên > 0`);
      }
      field.max_items = raw.max_items as number;
    }
    out[key] = field;
  }
  return out;
}

/**
 * Tên tệp hợp lệ: `id.json` (bản một) hoặc `id@vN.json` (bản N, để giữ nhiều
 * phiên bản cùng id cho `template_active`). Trả về id + version kỳ vọng từ tên.
 */
function idVersionFromFile(file: string): { id: string; version: number | null } {
  const withoutExt = file.replace(/\.json$/u, '');
  const match = /^(?<id>.+)@v(?<version>\d+)$/u.exec(withoutExt);
  if (match?.groups) {
    return { id: match.groups.id as string, version: Number(match.groups.version) };
  }
  return { id: withoutExt, version: null };
}

function parseTemplate(raw: unknown, file: string): ContentTemplate {
  if (!isObject(raw)) throw new Error(`config/content/templates/${file}: phải là object`);
  const expected = idVersionFromFile(file);
  const id = raw.id;
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new Error(`config/content/templates/${file}: thiếu id`);
  }
  if (id !== expected.id) {
    throw new Error(`config/content/templates/${file}: id "${id}" không khớp tên tệp`);
  }
  if (!Number.isInteger(raw.version) || (raw.version as number) < 1) {
    throw new Error(`config/content/templates/${file}: version phải là số nguyên >= 1`);
  }
  if (expected.version !== null && raw.version !== expected.version) {
    throw new Error(
      `config/content/templates/${file}: version trong tệp (${String(raw.version)}) không khớp tên tệp (@v${expected.version})`,
    );
  }
  if (typeof raw.section !== 'string' || !SECTIONS.includes(raw.section as TemplateSection)) {
    throw new Error(`config/content/templates/${file}: section không hợp lệ`);
  }
  if (!isObject(raw.applies_to)) {
    throw new Error(`config/content/templates/${file}: thiếu applies_to`);
  }
  if (!Array.isArray(raw.rules) || raw.rules.some((rule) => typeof rule !== 'string')) {
    throw new Error(`config/content/templates/${file}: rules phải là mảng chuỗi`);
  }
  if (typeof raw.voice !== 'string' || raw.voice.trim().length === 0) {
    throw new Error(`config/content/templates/${file}: thiếu voice`);
  }
  const examples = Array.isArray(raw.examples) ? raw.examples : [];
  for (const example of examples) {
    if (!isObject(example) || typeof example.input_ref !== 'string') {
      throw new Error(`config/content/templates/${file}: mỗi ví dụ phải có input_ref`);
    }
  }
  return {
    id,
    version: raw.version as number,
    section: raw.section as TemplateSection,
    applies_to: {
      event_types: stringArray(raw.applies_to.event_types ?? ['*'], `${file}.applies_to.event_types`),
      lanes: stringArray(raw.applies_to.lanes ?? ['*'], `${file}.applies_to.lanes`),
    },
    inputs: stringArray(raw.inputs ?? [], `${file}.inputs`),
    output: outputOf(raw.output ?? {}, `${file}.output`),
    rules: raw.rules as string[],
    voice: raw.voice,
    hedge_phrases: Array.isArray(raw.hedge_phrases)
      ? stringArray(raw.hedge_phrases, `${file}.hedge_phrases`)
      : undefined,
    examples: examples as ContentTemplate['examples'],
  };
}

/** Đọc toàn bộ `config/content/templates/*.json` + `generic_names.json` (một lần). */
export function loadContentConfig(root: string = DEFAULT_CONTENT_ROOT): ContentConfigFiles {
  if (cache && root === DEFAULT_CONTENT_ROOT) return cache;
  const templatesDir = join(root, 'templates');
  const templates = readdirSync(templatesDir)
    .filter((file) => file.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b))
    .map((file) => parseTemplate(JSON.parse(readFileSync(join(templatesDir, file), 'utf8')), file));

  const seen = new Set<string>();
  for (const template of templates) {
    const key = `${template.id}@${template.version}`;
    if (seen.has(key)) {
      throw new Error(`config/content: template trùng id+version "${key}"`);
    }
    seen.add(key);
  }

  const genericRaw = JSON.parse(readFileSync(join(root, 'generic_names.json'), 'utf8')) as unknown;
  if (!isObject(genericRaw)) throw new Error('config/content/generic_names.json: phải là object');
  const genericNames = stringArray(genericRaw.names, 'generic_names.names');

  const templateActive = parseTemplateActive(join(root, 'template_active.json'));
  for (const pointer of templateActive) {
    if (!findTemplate({ templates, genericNames, templateActive: [] }, pointer.templateId, pointer.templateVersion)) {
      throw new Error(
        `config/content/template_active.json: không có template ${pointer.templateId}@${pointer.templateVersion}`,
      );
    }
  }

  const files: ContentConfigFiles = { templates, genericNames, templateActive };
  if (root === DEFAULT_CONTENT_ROOT) cache = files;
  return files;
}

function parseTemplateActive(path: string): TemplatePointer[] {
  if (!existsSync(path)) return [];
  const raw = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  if (!isObject(raw)) throw new Error('config/content/template_active.json: phải là object');
  const pointers = Array.isArray(raw.pointers) ? raw.pointers : [];
  return pointers.map((item, index) => {
    if (!isObject(item)) {
      throw new Error(`config/content/template_active.json: pointers[${index}] phải là object`);
    }
    const section = String(item.section ?? '');
    if (!SECTIONS.includes(section as TemplateSection)) {
      throw new Error(`config/content/template_active.json: pointers[${index}].section không hợp lệ`);
    }
    if (typeof item.template_id !== 'string' || item.template_id.length === 0) {
      throw new Error(`config/content/template_active.json: pointers[${index}] thiếu template_id`);
    }
    if (!Number.isInteger(item.template_version) || (item.template_version as number) < 1) {
      throw new Error(`config/content/template_active.json: pointers[${index}].template_version không hợp lệ`);
    }
    return {
      section: section as TemplateSection,
      eventType: typeof item.event_type === 'string' && item.event_type.length > 0 ? item.event_type : '*',
      templateId: item.template_id,
      templateVersion: item.template_version as number,
    };
  });
}

/**
 * Gieo con trỏ `template_active` mặc định từ config nếu DB chưa có (INSERT OR
 * IGNORE, không đè lựa chọn tay). Gọi sau migrate() lúc worker khởi động.
 */
export function seedTemplateActive(db: Db, files: ContentConfigFiles, now = new Date()): number {
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO template_active
       (section, event_type, template_id, template_version, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
  );
  let inserted = 0;
  for (const pointer of files.templateActive) {
    inserted += stmt.run(
      pointer.section,
      pointer.eventType,
      pointer.templateId,
      pointer.templateVersion,
      now.toISOString(),
    ).changes;
  }
  return inserted;
}

export function defaultTemplateId(section: TemplateSection): string {
  const id = DEFAULT_TEMPLATE[section];
  if (!id) throw new Error(`config/content: không có template mặc định cho section ${section}`);
  return id;
}

export function findTemplate(
  files: ContentConfigFiles,
  id: string,
  version?: number | null,
): ContentTemplate | null {
  const matches = files.templates.filter(
    (template) => template.id === id && (version == null || template.version === version),
  );
  if (matches.length === 0) return null;
  return matches.sort((a, b) => b.version - a.version)[0] as ContentTemplate;
}

function templateApplies(template: ContentTemplate, eventType: string | null, lane: string | null): boolean {
  const eventOk =
    template.applies_to.event_types.includes('*') ||
    (eventType !== null && template.applies_to.event_types.includes(eventType));
  const laneOk =
    template.applies_to.lanes.includes('*') ||
    (lane !== null && template.applies_to.lanes.includes(lane));
  return eventOk && laneOk;
}

/**
 * Chọn template: `templateId` tường minh → con trỏ `template_active` (đúng
 * event_type, rồi `*`) → template mặc định của section. Nếu template không áp
 * dụng cho event_type/lane thì lùi về `tin_muc` (hoặc mặc định của section).
 */
export function selectTemplate(
  db: Db,
  files: ContentConfigFiles,
  input: {
    section: TemplateSection;
    eventType?: string | null;
    lane?: string | null;
    templateId?: string;
  },
): ContentTemplate | null {
  const eventType = input.eventType ?? null;
  const explicit = input.templateId ? findTemplate(files, input.templateId) : null;
  if (explicit) return explicit;

  const pointers = db
    .prepare(
      `SELECT template_id, template_version
         FROM template_active
        WHERE section = ? AND event_type IN (?, '*')
        ORDER BY CASE WHEN event_type = ? THEN 0 ELSE 1 END
        LIMIT 1`,
    )
    .all(input.section, eventType ?? '*', eventType ?? '*') as {
    template_id: string;
    template_version: number;
  }[];
  for (const pointer of pointers) {
    const found = findTemplate(files, pointer.template_id, pointer.template_version);
    if (found && templateApplies(found, eventType, input.lane ?? null)) return found;
  }

  // Chưa có dòng DB: dùng con trỏ mặc định trong config (B1d2).
  const configPointers = files.templateActive
    .filter((pointer) => pointer.section === input.section && pointer.eventType === (eventType ?? '*'))
    .concat(
      files.templateActive.filter(
        (pointer) => pointer.section === input.section && pointer.eventType === '*',
      ),
    );
  for (const pointer of configPointers) {
    const found = findTemplate(files, pointer.templateId, pointer.templateVersion);
    if (found && templateApplies(found, eventType, input.lane ?? null)) return found;
  }

  const fallbackId = defaultTemplateId(input.section);
  const fallback = findTemplate(files, fallbackId);
  if (fallback && templateApplies(fallback, eventType, input.lane ?? null)) return fallback;

  // Template mặc định của section không áp dụng cho làn/kiểu này: dùng tin_muc.
  return findTemplate(files, 'tin_muc');
}
