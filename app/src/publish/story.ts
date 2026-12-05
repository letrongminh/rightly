import type { Db } from '../db/connect.ts';

/**
 * Cầu nối DB → `scripts/lib/pipeline.mjs` cho bước đăng (B1b).
 *
 * B1b là phiên DUY NHẤT được sửa `pipeline.mjs`; app không viết lại
 * `groupStories`/`renderCard` mà nạp đúng module đó (một bản cài). Module này
 * chỉ đọc DB và đổi khuôn dữ liệu, không sinh chữ.
 */

const REPO_ROOT = new URL('../../../', import.meta.url);
const PIPELINE_URL = new URL('scripts/lib/pipeline.mjs', REPO_ROOT).href;

export type Json = Record<string, unknown>;

export interface PipelineConfigs {
  eventTypes: { types: Record<string, Json> };
  feed: Json;
  voiceLint: Json;
  packs: Json;
  sources: Record<string, Json>;
}

export interface StoryRecord {
  record_id: string;
  source_id: string;
  external_id: string | null;
  url: string | null;
  title: string | null;
  text: string | null;
  quote: string | null;
  org: { name: string } | null;
  dates: Record<string, string | null>;
  metrics: Record<string, unknown>;
  attrs: Record<string, unknown>;
  provenance: { origin: string | null; source_tier: string | null; license_note: string | null };
}

export interface StoryEvent {
  event_id: string;
  source_id: string;
  event_type: string;
  occurred_at: string;
  strength: number;
  subject: { party_id: string | null; entity_id: string | null };
  objects: unknown[];
  fields: Record<string, { value?: unknown; origin?: string } & Json>;
  evidence: { record_id: string; field?: string }[];
}

export interface CardItem {
  id: string | null;
  what: string;
  badges: [string, string][];
  quote: { text: string; foot: string; label?: string; linkLabel?: string };
  facts: [string, string][];
  links: { label: string; url: string }[];
  records: string[];
  [key: string]: unknown;
}

export interface PipelineStory {
  story_id: string;
  subject: unknown;
  window_anchor: string;
  window_days: number;
  occurrence_ids: string[];
  lead_occurrence_id: string;
  status: 'new' | 'developing' | 'stale';
  first_at: string;
  last_at: string;
  n_events: number;
  source_ids: string[];
  score: number;
  [key: string]: unknown;
}

interface PipelineModule {
  loadConfigs(root?: string): PipelineConfigs;
  groupStories(
    events: StoryEvent[],
    feedCfg: Json,
    eventTypes: { types: Record<string, Json> },
    opts?: Json,
  ): PipelineStory[];
  renderCard(
    story: PipelineStory,
    ctx: Json,
  ): { item: CardItem | null; errors: string[] };
  voiceLint(text: string, cfg: Json, opts?: { maxWords?: boolean }): string[];
  matchRules(
    pack: Json,
    eventTypes: { types: Record<string, Json> },
    tags: string[],
    eventType: string,
  ): { id: string; label: string }[];
  COLORS: string[];
}

let cache: PipelineModule | null = null;

/** Nạp đúng module pipeline dùng chung với scripts/feed-build, một lần. */
export async function loadPipeline(): Promise<PipelineModule> {
  if (cache) return cache;
  const loaded = (await import(PIPELINE_URL)) as unknown as PipelineModule;
  for (const name of ['loadConfigs', 'groupStories', 'renderCard', 'voiceLint', 'matchRules'] as const) {
    if (typeof loaded[name] !== 'function') {
      throw new Error(`scripts/lib/pipeline.mjs: thiếu hàm ${name}`);
    }
  }
  if (!Array.isArray(loaded.COLORS)) {
    throw new Error('scripts/lib/pipeline.mjs: thiếu COLORS');
  }
  cache = loaded;
  return loaded;
}

function parseObject(value: string | null | undefined): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function parseArray(value: string | null | undefined): unknown[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Bản ghi nguồn đúng khuôn `renderCard` cần (ngày có kiểu, provenance, quote). */
export function loadStoryRecords(db: Db, recordIds: string[]): Map<string, StoryRecord> {
  const out = new Map<string, StoryRecord>();
  const unique = [...new Set(recordIds.filter((id) => typeof id === 'string' && id.length > 0))];
  if (unique.length === 0) return out;
  const placeholders = unique.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT record_id, source_id, external_id, url, title, text, quote, org_name,
              published_at, observed_at, starts_at, expires_at, deadline_at,
              metrics_json, attrs_json, origin, source_tier, license_note
         FROM source_record
        WHERE record_id IN (${placeholders})`,
    )
    .all(...unique) as Array<{
    record_id: string;
    source_id: string;
    external_id: string | null;
    url: string | null;
    title: string | null;
    text: string | null;
    quote: string | null;
    org_name: string | null;
    published_at: string | null;
    observed_at: string;
    starts_at: string | null;
    expires_at: string | null;
    deadline_at: string | null;
    metrics_json: string;
    attrs_json: string;
    origin: string | null;
    source_tier: string | null;
    license_note: string | null;
  }>;
  for (const row of rows) {
    out.set(row.record_id, {
      record_id: row.record_id,
      source_id: row.source_id,
      external_id: row.external_id,
      url: row.url,
      title: row.title,
      text: row.text,
      quote: row.quote,
      org: row.org_name ? { name: row.org_name } : null,
      dates: {
        published_at: row.published_at,
        observed_at: row.observed_at,
        starts_at: row.starts_at,
        expires_at: row.expires_at,
        deadline_at: row.deadline_at,
      },
      metrics: parseObject(row.metrics_json),
      attrs: parseObject(row.attrs_json),
      provenance: {
        origin: row.origin,
        source_tier: row.source_tier,
        license_note: row.license_note,
      },
    });
  }
  return out;
}

/**
 * Sự kiện gắn với các bản ghi của đề xuất. `event_evidence` lưu mọi mã bản ghi
 * trong `evidence[]`, nên một bản ghi có thể là bằng chứng của nhiều sự kiện.
 */
export function loadStoryEvents(db: Db, recordIds: string[]): StoryEvent[] {
  const unique = [...new Set(recordIds.filter((id) => typeof id === 'string' && id.length > 0))];
  if (unique.length === 0) return [];
  const placeholders = unique.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT DISTINCT e.event_id, e.source_id, e.event_type, e.occurred_at, e.strength,
              e.subject_party_id, e.subject_entity_id, e.objects_json, e.fields_json
         FROM event e
         JOIN event_evidence ee ON ee.event_id = e.event_id
        WHERE ee.record_id IN (${placeholders})
        ORDER BY e.occurred_at, e.event_id`,
    )
    .all(...unique) as Array<{
    event_id: string;
    source_id: string;
    event_type: string;
    occurred_at: string;
    strength: number;
    subject_party_id: string | null;
    subject_entity_id: string | null;
    objects_json: string;
    fields_json: string;
  }>;
  const evidenceStmt = db.prepare(
    'SELECT record_id FROM event_evidence WHERE event_id = ? ORDER BY record_id',
  );
  return rows.map((row) => {
    const evidence = (evidenceStmt.all(row.event_id) as { record_id: string }[]).map((item) => ({
      record_id: item.record_id,
    }));
    return {
      event_id: row.event_id,
      source_id: row.source_id,
      event_type: row.event_type,
      occurred_at: row.occurred_at,
      strength: row.strength,
      subject: { party_id: row.subject_party_id, entity_id: row.subject_entity_id },
      objects: parseArray(row.objects_json),
      fields: parseObject(row.fields_json) as StoryEvent['fields'],
      evidence,
    };
  });
}

export interface BuildStoryInput {
  events: StoryEvent[];
  entityId: string;
  configs: PipelineConfigs;
  tags: string[];
  tier: string;
  packId?: string;
}

/**
 * Gom chuỗi sự kiện của đề xuất thành câu chuyện. Chủ thể dùng `entity_id`
 * (thực thể đã phân giải ở bước select) để hai đề xuất của cùng thực thể cùng
 * khoá; chuỗi khác nhau vẫn khác nhau nhờ dấu vân tay ở `story_id`.
 */
export function buildStory(
  pipeline: PipelineModule,
  input: BuildStoryInput,
): PipelineStory | null {
  if (input.events.length === 0) return null;
  const pack = packOf(input.configs, input.packId);
  const relevanceOf = (chain: StoryEvent[]): number => {
    const lead = chain[0];
    if (!lead) return 0;
    return pipeline.matchRules(pack, input.configs.eventTypes, input.tags, lead.event_type).length > 0
      ? 1
      : 0;
  };
  const stories = pipeline.groupStories(input.events, input.configs.feed, input.configs.eventTypes, {
    subjectOf: () => input.entityId,
    subjectObject: () => input.events[0]?.subject ?? { party_id: null, entity_id: input.entityId },
    sourceOf: (event: StoryEvent) => event.source_id,
    tier: input.tier,
    relevanceOf,
  });
  if (stories.length === 0) return null;

  const eventIds = new Set(input.events.map((event) => event.event_id));
  const ranked = stories
    .map((story) => ({
      story,
      overlap: story.occurrence_ids.filter((id) => eventIds.has(id)).length,
    }))
    .sort(
      (a, b) =>
        b.overlap - a.overlap ||
        b.story.score - a.story.score ||
        String(b.story.last_at).localeCompare(String(a.story.last_at)) ||
        a.story.story_id.localeCompare(b.story.story_id),
    );
  return ranked[0]?.story ?? null;
}

export function packOf(configs: PipelineConfigs, packId?: string): Json {
  const packs = configs.packs;
  const id = packId ?? (typeof packs.default === 'string' ? packs.default : null);
  const table = packs.packs;
  if (id && table && typeof table === 'object') {
    const pack = (table as Record<string, Json>)[id];
    if (pack) return pack;
  }
  const first = table && typeof table === 'object' ? Object.values(table as Record<string, Json>)[0] : null;
  if (first) return first;
  throw new Error('config/packs.json: không có gói nào');
}

export interface RenderStoryInput {
  story: PipelineStory;
  events: StoryEvent[];
  recordsById: Map<string, StoryRecord>;
  entity: { slug: string; name: string };
  configs: PipelineConfigs;
  matched: { id: string; label: string }[];
  observedAt: string;
  color?: string;
}

/**
 * Dựng "vỏ" thẻ từ mẫu: nhãn phụ, câu trích, dòng dữ kiện, link bằng chứng và
 * danh sách bản ghi. Chữ đọc chính (tiêu đề/tóm tắt/nhận định) do LLM viết;
 * `renderCard` ở đây chỉ cung cấp phần bằng chứng và kiểm giọng của nhãn mẫu.
 */
export function renderStoryCard(
  pipeline: PipelineModule,
  input: RenderStoryInput,
): { item: CardItem | null; errors: string[] } {
  const lead =
    input.events.find((event) => event.event_id === input.story.lead_occurrence_id) ??
    input.events[0];
  if (!lead) return { item: null, errors: ['câu chuyện không có sự kiện chủ'] };
  const sourceCfg = input.configs.sources[lead.source_id];
  if (!sourceCfg) {
    return { item: null, errors: [`nguồn ${lead.source_id} không có bản khai trong config/sources`] };
  }
  const storyEvents = input.events.filter((event) =>
    input.story.occurrence_ids.includes(event.event_id),
  );
  const linkRecords = storyEvents
    .flatMap((event) => event.evidence.map((item) => item.record_id))
    .map((id) => input.recordsById.get(id))
    .filter((record): record is StoryRecord => record !== undefined);

  const result = pipeline.renderCard(input.story, {
    sourceCfg,
    eventTypes: input.configs.eventTypes,
    recordsById: input.recordsById,
    events: input.events,
    entity: input.entity,
    matched: input.matched,
    overrides: [],
    extraLinks: [],
    observedAt: input.observedAt,
    voiceLint: input.configs.voiceLint,
    color: input.color,
    linkRecords,
    cardFor: (record: StoryRecord) =>
      input.configs.sources[record.source_id]?.card ?? sourceCfg.card,
  });
  if (!result.item) return { item: null, errors: result.errors };
  return { item: result.item, errors: result.errors };
}
