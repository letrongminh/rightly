import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from '../db/connect.ts';
import { sha256Hex } from '../worker/common.ts';
import { selectExamples } from './examples.ts';
import type {
  ContentConfigFiles,
  ContentRoleName,
  ContentTemplate,
  FacetWhen,
  TemplateContext,
  TemplateFacet,
  TemplateFile,
  TemplateOutputField,
  TemplatePointer,
  TemplateSection,
} from './types.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CONTENT_ROOT = join(HERE, '..', '..', '..', 'config', 'content');

export const SECTIONS: TemplateSection[] = [
  'lead',
  'item',
  'issue_intro',
  'issue_brief',
  'noi_ca_nhan',
  'verifier',
];

/** Tên template cũ → section, để `--template tin_muc` vẫn hiểu (B1d3). */
export const SECTION_ALIASES: Record<string, TemplateSection> = {
  tin_muc: 'item',
  tin_chinh: 'lead',
  mo_so: 'issue_intro',
  noi_ca_nhan: 'noi_ca_nhan',
  kiem_cheo: 'verifier',
};

const WHEN_KEYS = new Set([
  'event_type',
  'lane',
  'source_family',
  'evidence',
  'source_language',
  'output_language',
  'market',
  'unless',
]);

const FACET_KEYS = new Set(['id', 'priority', 'when', 'replace_rules', 'rules', 'output', 'hedge_phrases']);
const BASE_KEYS = new Set([
  'frame',
  'voice',
  'rules',
  'verifier_rules',
  'hedge_phrases',
  'source_families',
  'generic_names',
]);
const TEMPLATE_KEYS = new Set([
  '_doc',
  'id',
  'version',
  'base',
  'outputs',
  'roles',
  'facets',
  'limits',
  'examples',
]);
const ROLE_NAMES = ['writer', 'editor', 'auditor', 'publisher', 'manager'] as const;

let cache: ContentConfigFiles | null = null;

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function stringArray(value: unknown, path: string): string[] {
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
    if (raw.min_items !== undefined) {
      if (!Number.isInteger(raw.min_items) || (raw.min_items as number) <= 0) {
        throw new Error(`config/content: ${path}.${key}.min_items phải là số nguyên > 0`);
      }
      field.min_items = raw.min_items as number;
    }
    if (raw.rules !== undefined) {
      field.rules = stringArray(raw.rules, `${path}.${key}.rules`);
    }
    out[key] = field;
  }
  return out;
}

function parseWhen(raw: unknown, path: string): FacetWhen {
  if (!isObject(raw)) throw new Error(`config/content: ${path} phải là object`);
  for (const key of Object.keys(raw)) {
    if (!WHEN_KEYS.has(key)) {
      throw new Error(
        `config/content: ${path}.${key} không hợp lệ — chỉ dùng thuộc tính chung (event_type, lane, source_family, evidence, source_language, output_language, market, unless)`,
      );
    }
  }
  const when: FacetWhen = {};
  for (const key of [
    'event_type',
    'lane',
    'source_family',
    'evidence',
    'source_language',
    'output_language',
    'market',
  ] as const) {
    if (raw[key] !== undefined) when[key] = stringArray(raw[key], `${path}.${key}`);
  }
  if (raw.unless !== undefined) when.unless = parseWhen(raw.unless, `${path}.unless`);
  return when;
}

function parseFacet(raw: unknown, index: number): TemplateFacet {
  if (!isObject(raw)) throw new Error(`config/content: facets[${index}] phải là object`);
  for (const key of Object.keys(raw)) {
    if (!FACET_KEYS.has(key)) throw new Error(`config/content: facets[${index}].${key} là khoá lạ`);
  }
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    throw new Error(`config/content: facets[${index}] thiếu id`);
  }
  if (!Number.isInteger(raw.priority)) {
    throw new Error(`config/content: facets[${index}].priority phải là số nguyên`);
  }
  const output: TemplateFacet['output'] = {};
  if (raw.output !== undefined) {
    if (!isObject(raw.output)) throw new Error(`config/content: facets[${index}].output phải là object`);
    for (const [section, fields] of Object.entries(raw.output)) {
      if (!SECTIONS.includes(section as TemplateSection)) {
        throw new Error(`config/content: facets[${index}].output.${section} không phải section hợp lệ`);
      }
      output[section as TemplateSection] = outputOf(fields, `facets[${index}].output.${section}`);
    }
  }
  return {
    id: raw.id,
    priority: raw.priority as number,
    when: parseWhen(raw.when ?? {}, `facets[${index}].when`),
    replace_rules: raw.replace_rules === true,
    rules: raw.rules === undefined ? [] : stringArray(raw.rules, `facets[${index}].rules`),
    output,
    hedge_phrases:
      raw.hedge_phrases === undefined
        ? undefined
        : stringArray(raw.hedge_phrases, `facets[${index}].hedge_phrases`),
  };
}

function parseExample(raw: unknown, index: number): ContentTemplate['examples'][number] {
  if (!isObject(raw)) throw new Error(`config/content: examples[${index}] phải là object`);
  if (typeof raw.input_ref !== 'string' || raw.input_ref.length === 0) {
    throw new Error(`config/content: examples[${index}] thiếu input_ref`);
  }
  if (typeof raw.selection_key !== 'string' || raw.selection_key.length === 0) {
    throw new Error(`config/content: examples[${index}] thiếu selection_key (khoá tập tune/holdout)`);
  }
  if (raw.tags !== undefined) stringArray(raw.tags, `examples[${index}].tags`);
  if (raw.source !== undefined) {
    if (!isObject(raw.source) || typeof raw.source.url !== 'string') {
      throw new Error(`config/content: examples[${index}].source phải có url`);
    }
  }
  return raw as unknown as ContentTemplate['examples'][number];
}

/** Kiểm schema + luật cấu hình của `template.json` (F2, 07 §0.5 mục 6). */
export function parseTemplateFile(raw: unknown): TemplateFile {
  if (!isObject(raw)) throw new Error('config/content/template.json: phải là object');
  for (const key of Object.keys(raw)) {
    if (!TEMPLATE_KEYS.has(key)) throw new Error(`config/content/template.json: khoá lạ ${key}`);
  }
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    throw new Error('config/content/template.json: thiếu id');
  }
  if (!Number.isInteger(raw.version) || (raw.version as number) < 1) {
    throw new Error('config/content/template.json: version phải là số nguyên >= 1');
  }
  if (!isObject(raw.base)) throw new Error('config/content/template.json: thiếu base');
  for (const key of Object.keys(raw.base)) {
    if (!BASE_KEYS.has(key)) throw new Error(`config/content/template.json: base.${key} là khoá lạ`);
  }
  if (typeof raw.base.frame !== 'string' || raw.base.frame.trim().length === 0) {
    throw new Error('config/content/template.json: base.frame phải là chuỗi');
  }
  if (typeof raw.base.voice !== 'string' || raw.base.voice.trim().length === 0) {
    throw new Error('config/content/template.json: base.voice phải là chuỗi');
  }
  if (!isObject(raw.outputs)) throw new Error('config/content/template.json: thiếu outputs');
  const outputs: TemplateFile['outputs'] = {};
  for (const [section, fields] of Object.entries(raw.outputs)) {
    if (!SECTIONS.includes(section as TemplateSection)) {
      throw new Error(`config/content/template.json: outputs.${section} không phải section hợp lệ`);
    }
    outputs[section as TemplateSection] = outputOf(fields, `outputs.${section}`);
  }
  const facets = Array.isArray(raw.facets) ? raw.facets.map(parseFacet) : [];
  const roles: TemplateFile['roles'] = {};
  if (raw.roles !== undefined) {
    if (!isObject(raw.roles)) throw new Error('config/content/template.json: roles phải là object');
    for (const [role, value] of Object.entries(raw.roles)) {
      if (!(ROLE_NAMES as readonly string[]).includes(role)) {
        throw new Error(
          `config/content/template.json: roles.${role} không phải vai nội dung (${ROLE_NAMES.join(', ')})`,
        );
      }
      const sections = stringArray(value, `roles.${role}`);
      for (const section of sections) {
        if (!SECTIONS.includes(section as TemplateSection)) {
          throw new Error(`config/content/template.json: roles.${role} có section lạ ${section}`);
        }
      }
      if (roles) roles[role as ContentRoleName] = sections as TemplateSection[];
    }
  }
  const examples = Array.isArray(raw.examples) ? raw.examples.map(parseExample) : [];
  if (raw.limits !== undefined) {
    if (!isObject(raw.limits)) throw new Error('config/content/template.json: limits phải là object');
    for (const key of ['max_examples', 'max_example_chars']) {
      const value = raw.limits[key];
      if (value !== undefined && (!Number.isInteger(value) || (value as number) <= 0)) {
        throw new Error(`config/content/template.json: limits.${key} phải là số nguyên > 0`);
      }
    }
  }
  const sourceFamilies = isObject(raw.base.source_families)
    ? Object.fromEntries(
        Object.entries(raw.base.source_families).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      )
    : {};
  return {
    id: raw.id,
    version: raw.version as number,
    base: {
      frame: raw.base.frame,
      voice: raw.base.voice,
      rules: stringArray(raw.base.rules ?? [], 'base.rules'),
      verifier_rules:
        raw.base.verifier_rules === undefined
          ? undefined
          : stringArray(raw.base.verifier_rules, 'base.verifier_rules'),
      hedge_phrases:
        raw.base.hedge_phrases === undefined
          ? undefined
          : stringArray(raw.base.hedge_phrases, 'base.hedge_phrases'),
      source_families: sourceFamilies,
      generic_names:
        raw.base.generic_names === undefined
          ? undefined
          : stringArray(raw.base.generic_names, 'base.generic_names'),
    },
    outputs,
    roles,
    facets,
    limits: isObject(raw.limits)
      ? {
          max_examples:
            raw.limits.max_examples === undefined ? undefined : (raw.limits.max_examples as number),
          max_example_chars:
            raw.limits.max_example_chars === undefined
              ? undefined
              : (raw.limits.max_example_chars as number),
        }
      : undefined,
    examples,
  };
}

function matchesValue(actual: string | null | undefined, allowed: string[] | undefined): boolean {
  if (!allowed || allowed.length === 0) return true;
  return allowed.some((value) => value === '*' || value === actual);
}

function facetMatches(facet: TemplateFacet, context: TemplateContext): boolean {
  const when = facet.when;
  const fields: [keyof Omit<FacetWhen, 'unless'>, string | null | undefined][] = [
    ['event_type', context.eventType],
    ['lane', context.lane],
    ['source_family', context.sourceFamily],
    ['evidence', context.evidence],
    ['source_language', context.sourceLanguage],
    ['output_language', context.outputLanguage],
    ['market', context.market],
  ];
  for (const [key, actual] of fields) {
    if (!matchesValue(actual, when[key] as string[] | undefined)) return false;
  }
  if (when.unless) {
    const unlessFacet: TemplateFacet = {
      id: 'unless',
      priority: 0,
      when: when.unless,
    };
    if (facetMatches(unlessFacet, context)) return false;
  }
  return true;
}

function sameField(a: TemplateOutputField, b: TemplateOutputField): boolean {
  return (
    a.max_chars === b.max_chars &&
    a.max_items === b.max_items &&
    a.min_items === b.min_items
  );
}

/**
 * Gộp facet đã khớp theo `priority` (07 §0.5 mục 6):
 * - `rules` nối thêm, trừ khi `replace_rules` (thay toàn bộ luật đã gom);
 * - giá trị đơn của `output` lấy facet ưu tiên cao nhất;
 * - hai facet cùng ưu tiên đặt hai giá trị khác nhau cho cùng một trường là lỗi cấu hình.
 */
export function mergeFacets(
  file: TemplateFile,
  section: TemplateSection,
  matched: TemplateFacet[],
): {
  rules: string[];
  output: Record<string, TemplateOutputField>;
  hedgePhrases?: string[];
} {
  const sorted = [...matched].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  let rules = [...file.base.rules];
  const output: Record<string, TemplateOutputField> = {
    ...(file.outputs[section] ?? {}),
  };
  const seen = new Map<string, { priority: number; value: TemplateOutputField }>();
  let hedgePhrases = file.base.hedge_phrases;
  for (const facet of sorted) {
    const facetRules = facet.rules ?? [];
    if (facet.replace_rules) rules = [...facetRules];
    else rules = [...rules, ...facetRules];
    if (facet.hedge_phrases !== undefined) hedgePhrases = [...facet.hedge_phrases];
    const overrides = facet.output?.[section] ?? {};
    for (const [field, value] of Object.entries(overrides)) {
      const previous = seen.get(field);
      if (previous && previous.priority === facet.priority && !sameField(previous.value, value)) {
        throw new Error(
          `config/content/template.json: facets cùng priority ${facet.priority} xung đột ở ${section}.${field}`,
        );
      }
      if (!previous || facet.priority >= previous.priority) {
        output[field] = value;
        seen.set(field, { priority: facet.priority, value });
      }
    }
  }
  return { rules, output, hedgePhrases };
}

function resolvedHashOf(input: {
  id: string;
  version: number;
  section: TemplateSection;
  rules: string[];
  output: Record<string, TemplateOutputField>;
  hedgePhrases?: string[];
  voice: string;
}): string {
  return sha256Hex(
    JSON.stringify({
      id: input.id,
      version: input.version,
      section: input.section,
      rules: input.rules,
      output: input.output,
      hedge: input.hedgePhrases ?? [],
      voice: input.voice,
    }),
  );
}

/** Gộp base + facet theo ngữ cảnh một tin; trả `ContentTemplate` cho prompt/bộ kiểm. */
export function resolveTemplate(
  file: TemplateFile,
  section: TemplateSection,
  context: TemplateContext = {},
): ContentTemplate {
  const matched = file.facets.filter((facet) => facetMatches(facet, context));
  const merged = mergeFacets(file, section, matched);
  const baseRules =
    section === 'verifier' && file.base.verifier_rules
      ? [...file.base.verifier_rules, ...merged.rules.filter((rule) => !file.base.rules.includes(rule))]
      : merged.rules;
  // Luật riêng của section gắn vào trường output (mô_so, nội cá nhân) — facet
  // chỉ gắn được vào thuộc tính chung, không gắn vào section.
  const rules = [...baseRules];
  for (const field of Object.values(merged.output)) {
    for (const rule of field.rules ?? []) {
      if (!rules.includes(rule)) rules.push(rule);
    }
  }
  const examples = selectExamples(
    file.examples,
    section,
    context,
    file.limits ?? {},
  );
  const hash = resolvedHashOf({
    id: file.id,
    version: file.version,
    section,
    rules,
    output: merged.output,
    hedgePhrases: merged.hedgePhrases,
    voice: file.base.voice,
  });
  return {
    id: file.id,
    version: file.version,
    section,
    applies_to: { event_types: ['*'], lanes: ['*'] },
    inputs: [],
    output: merged.output,
    rules,
    voice: file.base.voice,
    hedge_phrases: merged.hedgePhrases,
    resolvedHash: hash,
    resolvedId: `${file.id}@${file.version}#${hash.slice(0, 12)}`,
    verifierRules: file.base.verifier_rules,
    sourceFamilies: file.base.source_families,
    examples,
  };
}

function idVersionFromFile(file: string): { id: string; version: number | null; hash: string | null } {
  const withoutExt = file.replace(/\.json$/u, '');
  const match = /^(?<id>.+)@v(?<version>\d+)(?:#(?<hash>[0-9a-f]+))?$/u.exec(withoutExt);
  if (match?.groups) {
    return {
      id: match.groups.id as string,
      version: Number(match.groups.version),
      hash: (match.groups.hash as string | undefined) ?? null,
    };
  }
  return { id: withoutExt, version: null, hash: null };
}

function parseTemplateActive(path: string): {
  active: { id: string; version: number; hash: string; previous?: unknown } | null;
  pointers: TemplatePointer[];
} {
  if (!existsSync(path)) return { active: null, pointers: [] };
  const raw = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  if (!isObject(raw)) throw new Error('config/content/template_active.json: phải là object');
  let active: { id: string; version: number; hash: string; previous?: unknown } | null = null;
  if (raw.active !== undefined) {
    if (!isObject(raw.active)) throw new Error('config/content/template_active.json: active phải là object');
    if (typeof raw.active.id !== 'string' || raw.active.id.length === 0) {
      throw new Error('config/content/template_active.json: active.id không hợp lệ');
    }
    if (!Number.isInteger(raw.active.version) || (raw.active.version as number) < 1) {
      throw new Error('config/content/template_active.json: active.version không hợp lệ');
    }
    if (typeof raw.active.hash !== 'string' || !/^[0-9a-f]{16,64}$/u.test(raw.active.hash)) {
      throw new Error('config/content/template_active.json: active.hash không hợp lệ');
    }
    active = {
      id: raw.active.id,
      version: raw.active.version as number,
      hash: raw.active.hash,
      previous: raw.active.previous,
    };
  }
  const pointers = Array.isArray(raw.pointers) ? raw.pointers : [];
  return {
    active,
    pointers: pointers.map((item, index) => {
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
    }),
  };
}

/**
 * Đọc bản template ĐANG CHẠY. Nếu `template_active.json` có `active`, đọc bản
 * chụp `versions/<id>@v<version>#<hash>.json` và kiểm băm; không có thì đọc
 * `template.json` (chế độ soạn, chưa kích hoạt).
 */
export function loadTemplateFile(root: string = DEFAULT_CONTENT_ROOT): {
  file: TemplateFile;
  activeHash: string;
  pointers: TemplatePointer[];
  active: { id: string; version: number; hash: string; previous?: unknown } | null;
} {
  const activeInfo = parseTemplateActive(join(root, 'template_active.json'));
  if (activeInfo.active) {
    const { id, version, hash } = activeInfo.active;
    const snapshot = join(root, 'versions', `${id}@v${version}#${hash}.json`);
    if (!existsSync(snapshot)) {
      throw new Error(`config/content: thiếu bản chụp ${snapshot}`);
    }
    const content = readFileSync(snapshot, 'utf8');
    const actual = sha256Hex(content);
    if (actual !== hash) {
      throw new Error(`config/content: băm bản chụp ${snapshot} không khớp template_active.json`);
    }
    const file = parseTemplateFile(JSON.parse(content));
    if (file.id !== id || file.version !== version) {
      throw new Error('config/content: id/version trong bản chụp không khớp template_active.json');
    }
    return { file, activeHash: hash, pointers: activeInfo.pointers, active: activeInfo.active };
  }
  const path = join(root, 'template.json');
  const content = readFileSync(path, 'utf8');
  return {
    file: parseTemplateFile(JSON.parse(content)),
    activeHash: sha256Hex(content),
    pointers: activeInfo.pointers,
    active: null,
  };
}

/** Đọc toàn bộ `config/content` (một lần): template đang chạy + tên chung + con trỏ. */
export function loadContentConfig(root: string = DEFAULT_CONTENT_ROOT): ContentConfigFiles {
  if (cache && root === DEFAULT_CONTENT_ROOT) return cache;
  const loaded = loadTemplateFile(root);
  let genericNames = loaded.file.base.generic_names ?? [];
  if (genericNames.length === 0 && existsSync(join(root, 'generic_names.json'))) {
    const genericRaw = JSON.parse(readFileSync(join(root, 'generic_names.json'), 'utf8')) as unknown;
    if (!isObject(genericRaw)) throw new Error('config/content/generic_names.json: phải là object');
    genericNames = stringArray(genericRaw.names, 'generic_names.names');
  }
  const templates = SECTIONS.map((section) => resolveTemplate(loaded.file, section));
  const pointers = loaded.pointers.length > 0
    ? loaded.pointers
    : [
        { section: 'item' as TemplateSection, eventType: '*', templateId: loaded.file.id, templateVersion: loaded.file.version },
        { section: 'lead' as TemplateSection, eventType: '*', templateId: loaded.file.id, templateVersion: loaded.file.version },
      ];
  const files: ContentConfigFiles = {
    templateFile: loaded.file,
    activeHash: loaded.activeHash,
    templates,
    genericNames,
    templateActive: pointers,
  };
  if (root === DEFAULT_CONTENT_ROOT) cache = files;
  return files;
}

/**
 * Ghi một phiên bản bất biến từ `template.json` rồi trỏ `template_active` vào
 * bản đó. Không sửa đè bản đang chạy (07 §0.5 mục 8).
 */
export function activateTemplate(
  root: string = DEFAULT_CONTENT_ROOT,
  now: Date = new Date(),
): { id: string; version: number; hash: string; snapshot: string } {
  const source = join(root, 'template.json');
  const content = readFileSync(source, 'utf8');
  const file = parseTemplateFile(JSON.parse(content));
  const hash = sha256Hex(content);
  const versionsDir = join(root, 'versions');
  mkdirSync(versionsDir, { recursive: true });
  const snapshot = join(versionsDir, `${file.id}@v${file.version}#${hash}.json`);
  writeFileSync(snapshot, content);
  const activePath = join(root, 'template_active.json');
  const previousInfo = parseTemplateActive(activePath);
  const previous = previousInfo.active
    ? {
        id: previousInfo.active.id,
        version: previousInfo.active.version,
        hash: previousInfo.active.hash,
      }
    : null;
  writeFileSync(
    activePath,
    `${JSON.stringify(
      {
        version: `template_active@${now.toISOString().slice(0, 10)}`,
        active: { id: file.id, version: file.version, hash, previous },
        pointers: previousInfo.pointers.map((pointer) => ({
          section: pointer.section,
          event_type: pointer.eventType,
          template_id: pointer.templateId,
          template_version: pointer.templateVersion,
        })),
      },
      null,
      2,
    )}\n`,
  );
  cache = null;
  return { id: file.id, version: file.version, hash, snapshot };
}

/** Gieo con trỏ `template_active` mặc định từ config nếu DB chưa có. */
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

export function defaultTemplateId(_section: TemplateSection): string {
  return 'radar';
}

function sectionOf(id: string): TemplateSection | null {
  if (SECTIONS.includes(id as TemplateSection)) return id as TemplateSection;
  return SECTION_ALIASES[id] ?? null;
}

export function findTemplate(
  files: ContentConfigFiles,
  id: string,
  version?: number | null,
  section?: TemplateSection,
): ContentTemplate | null {
  const wantedSection = section ?? sectionOf(id);
  const candidates = files.templates.filter((template) => {
    if (wantedSection && template.section !== wantedSection) return false;
    const aliasOk = SECTION_ALIASES[id] === template.section;
    if (!wantedSection && !aliasOk && template.id !== id) return false;
    return version == null || template.version === version;
  });
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => b.version - a.version)[0] ?? null;
}

/** Chọn template theo section + ngữ cảnh tin (con trỏ DB → config → mặc định). */
export function selectTemplate(
  db: Db,
  files: ContentConfigFiles,
  input: {
    section: TemplateSection;
    eventType?: string | null;
    lane?: string | null;
    templateId?: string;
    context?: TemplateContext;
  },
): ContentTemplate | null {
  const eventType = input.eventType ?? null;
  const explicitSection = input.templateId ? sectionOf(input.templateId) : null;
  if (explicitSection) {
    return resolveTemplate(files.templateFile, explicitSection, input.context ?? {});
  }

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
    const found = findTemplate(files, pointer.template_id, pointer.template_version, input.section);
    if (found) return resolveTemplate(files.templateFile, found.section, input.context ?? {});
  }

  for (const pointer of files.templateActive) {
    if (pointer.section !== input.section) continue;
    if (pointer.eventType !== (eventType ?? '*') && pointer.eventType !== '*') continue;
    const found = findTemplate(files, pointer.templateId, pointer.templateVersion, input.section);
    if (found) return resolveTemplate(files.templateFile, found.section, input.context ?? {});
  }

  return resolveTemplate(files.templateFile, input.section, input.context ?? {});
}

/** Đọc một template cũ (chỉ dùng cho test chuyển đổi B1d3). */
export function parseLegacyTemplate(raw: unknown, file: string): ContentTemplate {
  if (!isObject(raw)) throw new Error(`legacy template ${file}: phải là object`);
  if (typeof raw.id !== 'string' || typeof raw.section !== 'string') {
    throw new Error(`legacy template ${file}: thiếu id/section`);
  }
  if (!SECTIONS.includes(raw.section as TemplateSection)) {
    throw new Error(`legacy template ${file}: section không hợp lệ`);
  }
  return {
    id: raw.id,
    version: Number(raw.version ?? 1),
    section: raw.section as TemplateSection,
    applies_to: {
      event_types: Array.isArray((raw.applies_to as Record<string, unknown>)?.event_types)
        ? ((raw.applies_to as Record<string, unknown>).event_types as string[])
        : ['*'],
      lanes: Array.isArray((raw.applies_to as Record<string, unknown>)?.lanes)
        ? ((raw.applies_to as Record<string, unknown>).lanes as string[])
        : ['*'],
    },
    inputs: Array.isArray(raw.inputs) ? (raw.inputs as string[]) : [],
    output: outputOf(raw.output ?? {}, `${file}.output`),
    rules: stringArray(raw.rules ?? [], `${file}.rules`),
    voice: String(raw.voice ?? ''),
    hedge_phrases: Array.isArray(raw.hedge_phrases) ? (raw.hedge_phrases as string[]) : undefined,
    examples: Array.isArray(raw.examples) ? (raw.examples as ContentTemplate['examples']) : [],
  };
}
