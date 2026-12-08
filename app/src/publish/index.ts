import type { Db } from '../db/connect.ts';
import { assertCanPublish } from '../cards/lifecycle.ts';
import { indexCardText } from '../db/search.ts';
import { applyComposedText, composeCard, loadProposalRecords } from '../compose/index.ts';
import {
  insertAgentAction,
} from '../compose/logging.ts';
import type {
  ComposeProposal,
  ComposeReady,
  ContentConfigFiles,
} from '../compose/types.ts';
import type { ComposeConfig } from '../worker/config.ts';
import type { Llm } from '../select/select.ts';
import {
  buildStory,
  loadPipeline,
  loadStoryEvents,
  loadStoryRecords,
  packOf,
  renderStoryCard,
} from './story.ts';
import type { PipelineConfigs, PipelineStory, StoryEvent, StoryRecord } from './story.ts';
import { contentSimilarity, SAME_STORY_COS } from './similarity.ts';
import { recordCardProduct } from '../company/lineage.ts';

/**
 * Đăng thật (B1b): đề xuất `proposed` → chữ LLM đã đạt kiểm → câu chuyện →
 * thẻ đã đăng + chỉ mục tìm kiếm. Dùng ĐÚNG `groupStories`/`renderCard` của
 * `scripts/lib/pipeline.mjs` (một bản cài, không viết lại) và bộ kiểm thẻ tách
 * từ `scripts/feed-check.mjs` (scripts/lib/card-checks.mjs).
 *
 * Ba kết cục:
 *  - `published`: ghi `story` + `card`, chữ `text_origin='llm'`, có chỉ mục;
 *  - `deduped`: câu chuyện đã có thẻ (cùng `story_id` hoặc nội dung trùng theo
 *    `same_cos`) — KHÔNG tạo thẻ thứ hai, chỉ thêm bản ghi vào `record_ids_json`;
 *  - `compose_deferred`: bộ viết hoãn (giữ nguyên trạng thái hoãn của nó);
 *  - `publish_failed`: không dựng được câu chuyện, thẻ đã bị Gỡ (bia mộ), hoặc
 *    thẻ trượt bộ kiểm — ghi lý do vào `selection_proposal.publish_error`.
 * Không bao giờ đăng chữ mẫu làm chữ chính.
 */

const REPO_ROOT_URL = new URL('../../../', import.meta.url);
const CARD_CHECKS_URL = new URL('scripts/lib/card-checks.mjs', REPO_ROOT_URL).href;

interface CardChecksModule {
  checkItemCard(
    item: unknown,
    ctx: { recordsById?: Map<string, StoryRecord>; events?: StoryEvent[] },
  ): string[];
}

let checksCache: CardChecksModule | null = null;

async function loadCardChecks(): Promise<CardChecksModule> {
  if (checksCache) return checksCache;
  const loaded = (await import(CARD_CHECKS_URL)) as unknown as CardChecksModule;
  if (typeof loaded.checkItemCard !== 'function') {
    throw new Error('scripts/lib/card-checks.mjs: thiếu checkItemCard');
  }
  checksCache = loaded;
  return loaded;
}

export interface PublishDeps {
  llm: Llm;
  auditorLlm: Llm;
  auditorModel?: string;
  modelVersion?: string;
  now?: Date;
  compose?: Partial<ComposeConfig>;
  section?: 'lead' | 'item';
  contentRoot?: string;
  config?: ContentConfigFiles;
  /** Cấu hình pipeline nạp sẵn (test cần cửa sổ chuyện riêng). */
  pipelineConfigs?: PipelineConfigs;
  /** Mốc "đã thấy" cho mẫu; mặc định lúc lần chạy nguồn kết thúc. */
  observedAt?: string;
  /** Ngưỡng gộp cùng chuyện; mặc định `SAME_STORY_COS`. */
  sameStoryCos?: number;
  /** Hàm so nội dung thay được (test/embedding về sau). */
  similarityOf?: (a: string, b: string) => number;
  /**
   * `--replay`: đo tuổi tin theo lúc lần chạy nguồn kết thúc thay vì `now`.
   * Trả null thì dùng `now` (chạy thường).
   */
  eventAgeAsOf?: (proposal: ComposeProposal) => Date | null;
  /** Ngày đăng thẻ; replay giữ ngày của lần chạy nguồn. */
  publishedAtOf?: (proposal: ComposeProposal) => string | null;
  /** Nhiệt độ lượt viết đầu tiên; lượt thử lại giữa các lần chạy truyền khác 0. */
  firstTemperature?: number;
  /** `--replay`: ghi `agent_action` { replay: true, as_of } cho thẻ đăng. */
  replay?: boolean;
  log?: (message: string) => void;
}

export type PublishStatus = 'published' | 'deduped' | 'compose_deferred' | 'publish_failed';

export interface PublishResult {
  status: PublishStatus;
  proposalId: number | null;
  cardId: number | null;
  storyId: string | null;
  reason: string | null;
  tokensIn: number;
  tokensOut: number;
}

export interface PublishSummary {
  published: number;
  deduped: number;
  deferred: number;
  failed: number;
  tokensIn: number;
  tokensOut: number;
  results: PublishResult[];
}

interface CardRow {
  id: number;
  story_id: string;
  record_ids_json: string;
  headline_vi: string | null;
  body_vi: string | null;
  consequence_vi: string | null;
}

function parseIds(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function storyEventsOf(events: StoryEvent[], story: PipelineStory): StoryEvent[] {
  const ids = new Set(story.occurrence_ids);
  return events.filter((event) => ids.has(event.event_id));
}

/** Toàn bộ bản ghi cần cho thẻ: bản ghi đề xuất + bằng chứng của mọi sự kiện. */
function recordIdsOf(proposal: ComposeProposal, events: StoryEvent[]): string[] {
  const ids = new Set<string>(proposal.recordIds);
  for (const event of events) {
    for (const evidence of event.evidence) {
      if (typeof evidence.record_id === 'string' && evidence.record_id.length > 0) {
        ids.add(evidence.record_id);
      }
    }
  }
  return [...ids];
}

/** Tên + slug của thực thể đã phân giải; thiếu thì lấy tên đề xuất làm slug. */
function loadEntity(
  db: Db,
  proposal: ComposeProposal,
): { id: string; slug: string; name: string } | null {
  const entityId = proposal.entityId;
  if (!entityId) return null;
  const row = db.prepare('SELECT id, name FROM entity WHERE id = ?').get(entityId) as
    | { id: string; name: string }
    | undefined;
  if (!row) return null;
  return { id: row.id, slug: row.id, name: row.name || proposal.entityName };
}

/** Mốc "đã thấy": lúc lần chạy nguồn kết thúc, không phải lúc đăng. */
function observedAtOf(db: Db, proposal: ComposeProposal, fallback: string): string {
  if (!proposal.runId) return fallback;
  const row = db
    .prepare('SELECT finished_at, started_at FROM source_run WHERE id = ?')
    .get(proposal.runId) as { finished_at: string | null; started_at: string | null } | undefined;
  return row?.finished_at ?? row?.started_at ?? fallback;
}

function publishedCardsOfEntity(db: Db, entityId: string): CardRow[] {
  return db
    .prepare(
      `SELECT id, story_id, record_ids_json, headline_vi, body_vi, consequence_vi
         FROM card
        WHERE entity_id = ? AND status = 'published' AND owner_key = ''
        ORDER BY id`,
    )
    .all(entityId) as CardRow[];
}

function textOfRecords(ids: string[], recordsById: Map<string, StoryRecord>): string {
  return ids
    .map((id) => recordsById.get(id))
    .filter((record): record is StoryRecord => record !== undefined)
    .map((record) => `${record.title ?? ''} ${record.text ?? ''} ${record.quote ?? ''}`)
    .join(' \n ')
    .trim();
}

/**
 * Tìm thẻ đã có cho cùng câu chuyện: cùng `story_id` là chắc chắn; khác
 * `story_id` (mỗi nguồn sinh sự kiện riêng nên dấu vân tay chuỗi khác) thì so
 * nội dung bản ghi theo `same_cos` (kien-truc/07 §0.5, B1b).
 */
function findExistingCard(
  db: Db,
  entityId: string,
  storyId: string,
  ownText: string,
  options: { sameStoryCos: number; similarityOf: (a: string, b: string) => number },
): CardRow | null {
  const candidates = publishedCardsOfEntity(db, entityId);
  const exact = candidates.find((card) => card.story_id === storyId);
  if (exact) return exact;
  if (!ownText) return null;
  let best: { card: CardRow; score: number } | null = null;
  for (const card of candidates) {
    const ids = parseIds(card.record_ids_json);
    const other = textOfRecords(ids, loadRecordCache(db, ids));
    if (!other) continue;
    const score = options.similarityOf(ownText, other);
    if (score >= options.sameStoryCos && (best === null || score > best.score)) {
      best = { card, score };
    }
  }
  return best?.card ?? null;
}

const recordCache = new WeakMap<Db, Map<string, StoryRecord>>();

function loadRecordCache(db: Db, ids: string[]): Map<string, StoryRecord> {
  let cache = recordCache.get(db);
  if (!cache) {
    cache = new Map();
    recordCache.set(db, cache);
  }
  const missing = ids.filter((id) => !cache?.has(id));
  if (missing.length > 0) {
    for (const [id, record] of loadStoryRecords(db, missing)) cache.set(id, record);
  }
  return cache;
}

function mergeRecordIds(existing: string[], extra: string[]): string[] {
  const out = [...existing];
  for (const id of extra) if (!out.includes(id)) out.push(id);
  return out;
}

function markPublished(db: Db, proposalId: number | null, cardId: number): void {
  if (proposalId === null) return;
  db.prepare(
    `UPDATE selection_proposal
        SET status = 'published', publish_error = NULL, card_id = ?
      WHERE id = ?`,
  ).run(cardId, proposalId);
}

function markFailed(db: Db, proposalId: number | null, reason: string): void {
  if (proposalId === null) return;
  db.prepare(
    `UPDATE selection_proposal
        SET status = 'publish_failed', publish_error = ?
      WHERE id = ?`,
  ).run(reason.slice(0, 20_000), proposalId);
}

function insertStory(db: Db, story: PipelineStory, entityId: string, at: string): void {
  db.prepare(
    `INSERT INTO story (story_id, subject_party_id, subject_entity_id, window_anchor, window_days,
       occurrence_ids_json, lead_occurrence_id, status, first_at, last_at, n_events,
       source_ids_json, score, computed_at)
     VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (story_id) DO UPDATE SET
       occurrence_ids_json = excluded.occurrence_ids_json,
       lead_occurrence_id = excluded.lead_occurrence_id,
       status = excluded.status,
       first_at = excluded.first_at,
       last_at = excluded.last_at,
       n_events = excluded.n_events,
       source_ids_json = excluded.source_ids_json,
       score = excluded.score,
       computed_at = excluded.computed_at`,
  ).run(
    story.story_id,
    entityId,
    story.window_anchor,
    story.window_days,
    JSON.stringify(story.occurrence_ids),
    story.lead_occurrence_id,
    story.status,
    story.first_at,
    story.last_at,
    story.n_events,
    JSON.stringify(story.source_ids),
    story.score,
    at,
  );
}

function insertCard(
  db: Db,
  input: {
    entityId: string;
    storyId: string;
    recordIds: string[];
    lane: string | null;
    tags: string[];
    score: number | null;
    promptVersion: string;
    publishedAt: string;
    nowIso: string;
  },
): number {
  const info = db
    .prepare(
      `INSERT INTO card (entity_id, story_id, headline_vi, body_vi, consequence_vi,
         record_ids_json, lane, tags_json, score, card_version, selected_by, status,
         prompt_version, published_at, created_at, updated_at)
       VALUES (?, ?, NULL, NULL, NULL, ?, ?, ?, ?, 'pending', 'llm', 'published', ?, ?, ?, ?)`,
    )
    .run(
      input.entityId,
      input.storyId,
      JSON.stringify(input.recordIds),
      input.lane,
      JSON.stringify(input.tags),
      input.score,
      input.promptVersion,
      input.publishedAt,
      input.nowIso,
      input.nowIso,
    );
  return Number(info.lastInsertRowid);
}

/** Ghép thẻ kiểm từ kết quả dựng mẫu + chữ LLM, đúng khuôn `checkItemCard`. */
function cardCheckItem(ready: ComposeReady, item: {
  badges?: [string, string][];
  facts?: [string, string][];
  quote?: { text: string; foot: string };
  links?: { label: string; url: string }[];
  records?: string[];
}, label: string): unknown {
  const text = `${ready.text.tieuDe} ${ready.text.tomTat} ${ready.text.nhanDinh}`.trim();
  return {
    id: label,
    what: text,
    badges: item.badges ?? [],
    facts: item.facts ?? [],
    quote: item.quote ?? { text: '', foot: '' },
    links: item.links ?? [],
    records: item.records ?? [],
  };
}

/**
 * Đăng MỘT đề xuất. Hàm này không ném lỗi vì nội dung: mọi lỗi nội dung/dữ
 * liệu trả về `publish_failed` kèm lý do để `publish --retry-failed` đưa lại.
 */
export async function publishProposal(
  db: Db,
  proposal: ComposeProposal,
  deps: PublishDeps,
): Promise<PublishResult> {
  const now = deps.now ?? new Date();
  const nowIso = now.toISOString();
  const base = { proposalId: proposal.id, tokensIn: 0, tokensOut: 0 } as const;

  // Trước khi viết: tokens = 0. Sau khi viết: `fail` cộng token của lần viết.
  let tokens = { tokensIn: 0, tokensOut: 0 };
  const fail = (reason: string): PublishResult => {
    markFailed(db, proposal.id, reason);
    return { ...base, ...tokens, status: 'publish_failed', cardId: null, storyId: null, reason };
  };

  const entity = loadEntity(db, proposal);
  if (!entity) return fail('entity_missing: đề xuất chưa phân giải được thực thể');

  const pipeline = await loadPipeline();
  const configs = deps.pipelineConfigs ?? pipeline.loadConfigs();
  const events = loadStoryEvents(db, recordIdsOf(proposal, []));
  if (events.length === 0) return fail('story_events_missing: không có sự kiện cho bản ghi của đề xuất');

  const allRecords = loadRecordCache(db, recordIdsOf(proposal, events));
  const story = buildStory(pipeline, {
    events,
    entityId: entity.id,
    configs,
    tags: proposal.tags,
    tier: sourceTier(configs, proposal.sourceId),
  });
  if (!story) return fail('story_build_failed: không gom được câu chuyện từ sự kiện');

  try {
    assertCanPublish(db, entity.id, story.story_id);
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }

  const ownText = textOfRecords(proposal.recordIds, allRecords);
  const existing = findExistingCard(db, entity.id, story.story_id, ownText, {
    sameStoryCos: deps.sameStoryCos ?? SAME_STORY_COS,
    similarityOf: deps.similarityOf ?? contentSimilarity,
  });
  if (existing) {
    const merged = mergeRecordIds(parseIds(existing.record_ids_json), proposal.recordIds);
    db.transaction(() => {
      db.prepare('UPDATE card SET record_ids_json = ?, updated_at = ? WHERE id = ?').run(
        JSON.stringify(merged),
        nowIso,
        existing.id,
      );
      markPublished(db, proposal.id, existing.id);
    }).immediate();
    return {
      ...base,
      status: 'deduped',
      cardId: existing.id,
      storyId: existing.story_id,
      reason: null,
    };
  }

  // Gộp trùng TRƯỚC khi gọi LLM: đề xuất chỉ thêm nguồn cho thẻ đã có thì không tốn token viết/kiểm chéo.
  const records = loadProposalRecords(db, proposal);
  const composed = await composeCard(db, proposal, {
    llm: deps.llm,
    auditorLlm: deps.auditorLlm,
    auditorModel: deps.auditorModel,
    modelVersion: deps.modelVersion,
    now,
    compose: deps.compose,
    section: deps.section ?? 'item',
    contentRoot: deps.contentRoot,
    config: deps.config,
    records,
    eventAgeAsOf: deps.eventAgeAsOf?.(proposal) ?? null,
    firstTemperature: deps.firstTemperature,
    log: deps.log,
  });
  tokens = { tokensIn: composed.tokensIn, tokensOut: composed.tokensOut };

  if (composed.status !== 'published-ready') {
    // Bộ viết đã ghi `compose_deferred` (kèm lý do). Không có thẻ.
    return {
      ...base,
      ...tokens,
      status: 'compose_deferred',
      cardId: null,
      storyId: null,
      reason: composed.reason,
    };
  }

  const storyEvents = storyEventsOf(events, story);
  const pack = packOf(configs);
  const matched = [
    ...new Map(
      storyEvents
        .flatMap((event) =>
          pipeline.matchRules(pack, configs.eventTypes, proposal.tags, event.event_type),
        )
        .map((match) => [match.id, match]),
    ).values(),
  ];

  const rendered = renderStoryCard(pipeline, {
    story,
    events,
    recordsById: allRecords,
    entity: { slug: entity.slug, name: entity.name },
    configs,
    matched,
    observedAt: deps.observedAt ?? observedAtOf(db, proposal, nowIso),
  });
  if (!rendered.item) {
    return fail(`card_render_failed: ${rendered.errors.join('; ') || 'không dựng được thẻ'}`);
  }
  if (rendered.errors.length > 0) {
    return fail(`card_template_check: ${rendered.errors.join('; ')}`);
  }

  const checkItem = cardCheckItem(composed, rendered.item, `proposal-${proposal.id ?? '—'}`);
  const checks = await loadCardChecks();
  const failures = checks.checkItemCard(checkItem, {
    recordsById: allRecords,
    events: storyEvents,
  });
  const llmText = `${composed.text.tieuDe} ${composed.text.tomTat} ${composed.text.nhanDinh}`;
  if (llmText.includes('!')) failures.push('dấu "!" ngoài câu trích gốc');
  for (const phrase of configForbiddenPhrases(configs)) {
    if (llmText.toLowerCase().includes(phrase.toLowerCase())) {
      failures.push(`cụm bị cấm "${phrase}"`);
    }
  }
  if (failures.length > 0) {
    return fail(`card_check_failed: ${failures.join('; ')}`);
  }

  const recordIds = mergeRecordIds(rendered.item.records ?? [], proposal.recordIds);
  const publishedAt = deps.publishedAtOf?.(proposal) ?? nowIso;
  let cardId = 0;
  try {
    db.transaction(() => {
      insertStory(db, story, entity.id, nowIso);
      cardId = insertCard(db, {
        entityId: entity.id,
        storyId: story.story_id,
        recordIds,
        lane: proposal.lane ?? (typeof rendered.item?.lane === 'string' ? rendered.item.lane : null),
        tags: proposal.tags,
        score: story.score ?? null,
        promptVersion: `${composed.text.templateId}@${composed.text.templateVersion}`,
        publishedAt,
        nowIso,
      });
      recordCardProduct(db, cardId, proposal.productEntityId, now);
      applyComposedText(db, cardId, composed, { now });
      indexCardText(db, {
        cardId,
        lang: 'vi',
        headline: composed.text.tieuDe,
        body: composed.text.tomTat,
      });
      markPublished(db, proposal.id, cardId);
      if (deps.replay) {
        // Dấu vết replay: thẻ đăng hôm nay nhưng nội dung đo theo mốc lần chạy nguồn.
        insertAgentAction(db, {
          role: 'publisher',
          action: 'publish_replay',
          objectType: 'card',
          objectId: String(cardId),
          proposalId: proposal.id,
          cardId,
          decision: {
            replay: true,
            as_of: publishedAt,
            story_id: story.story_id,
          },
          evidence: { source_id: proposal.sourceId, source_run: proposal.runId },
          modelVersion: deps.modelVersion ?? null,
          outcome: 'published',
          now: nowIso,
        });
      }
    }).immediate();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    // Giao dịch đã cuộn lại: không có thẻ, đề xuất vẫn `proposed` nếu lỗi trước khi ghi.
    return fail(`publish_write_failed: ${reason}`);
  }

  return {
    ...base,
    ...tokens,
    status: 'published',
    cardId,
    storyId: story.story_id,
    reason: null,
  };
}

function sourceTier(configs: PipelineConfigs, sourceId: string): string {
  const source = configs.sources[sourceId];
  const spec = source && typeof source.spec === 'object' && source.spec !== null
    ? (source.spec as Record<string, unknown>)
    : null;
  return typeof spec?.tier === 'string' ? spec.tier : 'grey';
}

function configForbiddenPhrases(configs: PipelineConfigs): string[] {
  const cfg = configs.voiceLint as { banned_phrases?: unknown };
  return Array.isArray(cfg?.banned_phrases)
    ? cfg.banned_phrases.filter((item): item is string => typeof item === 'string')
    : [];
}

/** Các đề xuất đang chờ đăng: `proposed`, bật publish; lọc theo nguồn/lần chạy. */
export function listPublishCandidates(
  db: Db,
  options: { sourceId?: string; runId?: string; limit?: number } = {},
): ComposeProposal[] {
  const params: unknown[] = [];
  const where: string[] = ["status = 'proposed'", 'publish = 1'];
  if (options.sourceId !== undefined) {
    where.push('source_id = ?');
    params.push(options.sourceId);
  }
  if (options.runId !== undefined) {
    where.push('run_id = ?');
    params.push(options.runId);
  }
  params.push(options.limit ?? 100);
  const rows = db
    .prepare(
      `SELECT id, source_id, run_id, record_ids_json, entity_id, product_entity_id,
              entity_name, lane, tags_json, reason, status, defer_count
         FROM selection_proposal
        WHERE ${where.join(' AND ')}
        ORDER BY id ASC
        LIMIT ?`,
    )
    .all(...params) as Array<{
    id: number;
    source_id: string;
    run_id: string;
    record_ids_json: string;
    entity_id: string | null;
    product_entity_id: string | null;
    entity_name: string;
    lane: string | null;
    tags_json: string;
    reason: string | null;
    status: string;
    defer_count: number;
  }>;
  return rows.map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    runId: row.run_id,
    recordIds: parseIds(row.record_ids_json),
    entityId: row.entity_id,
    productEntityId: row.product_entity_id,
    entityName: row.entity_name,
    lane: row.lane,
    tags: parseIds(row.tags_json),
    reason: row.reason,
  }));
}

/** Đăng một lô đề xuất; không dừng cả lô vì một tin trượt. */
export async function publishProposals(
  db: Db,
  proposals: ComposeProposal[],
  deps: PublishDeps,
): Promise<PublishSummary> {
  const summary: PublishSummary = {
    published: 0,
    deduped: 0,
    deferred: 0,
    failed: 0,
    tokensIn: 0,
    tokensOut: 0,
    results: [],
  };
  for (const proposal of proposals) {
    let result: PublishResult;
    try {
      result = await publishProposal(db, proposal, deps);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      markFailed(db, proposal.id, `publish_error: ${reason}`);
      result = {
        status: 'publish_failed',
        proposalId: proposal.id,
        cardId: null,
        storyId: null,
        reason,
        tokensIn: 0,
        tokensOut: 0,
      };
    }
    summary.results.push(result);
    summary.tokensIn += result.tokensIn;
    summary.tokensOut += result.tokensOut;
    if (result.status === 'published') summary.published += 1;
    else if (result.status === 'deduped') summary.deduped += 1;
    else if (result.status === 'compose_deferred') summary.deferred += 1;
    else summary.failed += 1;
  }
  return summary;
}

export interface PublishRunnerInput {
  sourceId: string;
  runId: string | null;
  limit?: number;
}

export interface PublishRunnerResult {
  candidates: number;
  published: number;
  deduped: number;
  deferred: number;
  failed: number;
  tokensIn: number;
  tokensOut: number;
}

/**
 * Runner của bước đăng tự động sau `select`. Không có lần chạy thì không đăng
 * (tránh quét cả bảng). Lỗi nội dung đã nằm trong trạng thái đề xuất.
 */
export function createPublishRunner(
  options: PublishDeps,
): (db: Db, input: PublishRunnerInput) => Promise<PublishRunnerResult> {
  return async (db, input) => {
    if (!input.runId) {
      return {
        candidates: 0,
        published: 0,
        deduped: 0,
        deferred: 0,
        failed: 0,
        tokensIn: 0,
        tokensOut: 0,
      };
    }
    const proposals = listPublishCandidates(db, {
      sourceId: input.sourceId,
      runId: input.runId,
      limit: input.limit ?? 100,
    });
    const summary = await publishProposals(db, proposals, options);
    return {
      candidates: proposals.length,
      published: summary.published,
      deduped: summary.deduped,
      deferred: summary.deferred,
      failed: summary.failed,
      tokensIn: summary.tokensIn,
      tokensOut: summary.tokensOut,
    };
  };
}

export { loadPipeline, contentSimilarity, SAME_STORY_COS };
