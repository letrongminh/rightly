import { createHash } from 'node:crypto';
import type { Db } from './connect.ts';

/** Tiền luôn là số nguyên micro-USD (USD × 10^6) — 01 §8.2. */
function assertMicroUsd(value: number, name: string): number {
  if (!Number.isInteger(value)) {
    throw new Error(`${name} phải là số nguyên micro-USD, nhận ${String(value)}`);
  }
  return value;
}

function toJson(value: unknown): string {
  return JSON.stringify(value ?? null);
}

const VN_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Ngày theo giờ Việt Nam (YYYY-MM-DD) của một mốc ISO-UTC; không phụ thuộc múi giờ máy chủ. */
export function vnDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new Error(`Mốc thời gian không hợp lệ: ${iso}`);
  return VN_DAY.format(date);
}

function nowIso(): string {
  return new Date().toISOString();
}

// ============ SOURCE ============

export type SourceTier = 'green' | 'grey' | 'capture';

export interface SourceInput {
  id: string;
  name: string;
  tier: SourceTier;
  kind: string;
  providerRef?: string | null;
  config?: unknown;
  legalHash?: string | null;
  ownerTenantId?: string | null;
  now?: string;
}

const UPSERT_SOURCE = `
  INSERT INTO source (id, name, tier, kind, provider_ref, config_json, legal_hash,
                      owner_tenant_id, created_at, updated_at)
  VALUES (@id, @name, @tier, @kind, @provider_ref, @config_json, @legal_hash,
          @owner_tenant_id, @created_at, @updated_at)
  ON CONFLICT (id) DO UPDATE SET
    name = excluded.name,
    tier = excluded.tier,
    kind = excluded.kind,
    provider_ref = excluded.provider_ref,
    config_json = excluded.config_json,
    legal_hash = excluded.legal_hash,
    updated_at = excluded.updated_at
`;

export function upsertSource(db: Db, input: SourceInput): void {
  const at = input.now ?? nowIso();
  db.prepare(UPSERT_SOURCE).run({
    id: input.id,
    name: input.name,
    tier: input.tier,
    kind: input.kind,
    provider_ref: input.providerRef ?? null,
    config_json: JSON.stringify(input.config ?? {}),
    legal_hash: input.legalHash ?? null,
    owner_tenant_id: input.ownerTenantId ?? null,
    created_at: at,
    updated_at: at,
  });
}

// ============ SOURCE RECORD (L1) ============

export type LinkStatus = 'verified' | 'unverified' | 'no_permalink';

export interface RecordDates {
  publishedAt?: string | null;
  observedAt: string;
  startsAt?: string | null;
  expiresAt?: string | null;
  deadlineAt?: string | null;
}

export interface RecordProvenance {
  envelopeId: string;
  providerRef: string;
  runId: string;
  origin: string;
  sourceTier: SourceTier;
  licenseNote: string;
}

export interface SourceRecordInput {
  /** Bỏ trống thì tính xác định từ source, external_id (hoặc hash), phiên bản. */
  recordId?: string;
  sourceId: string;
  ownerTenantId?: string | null;
  externalId?: string | null;
  contentVersion: number;
  contentHash: string;
  mappingVersion: string;
  recordType: string;
  url?: string | null;
  linkStatus: LinkStatus;
  lookupHint?: string | null;
  dates: RecordDates;
  lang?: string | null;
  title?: string | null;
  text?: string | null;
  quote?: string | null;
  org?: { name: string; externalRef?: string | null } | null;
  metrics?: Record<string, number>;
  attrs?: Record<string, unknown>;
  provenance?: RecordProvenance | null;
  now?: string;
}

/**
 * Khoá chống trùng (prd/06 §4): external_id nếu có, không thì 'h:' + sha256(url + tiêu đề).
 * Không dùng content_hash: nội dung đổi thì hash đổi, tin cũ sẽ quay lại thành bản ghi mới.
 */
export function dedupeKey(externalId: string | null | undefined, url: string | null | undefined, title: string | null | undefined): string {
  if (externalId) return externalId;
  if (!url && !title) throw new Error('dedupeKey: cần external_id, hoặc url/tiêu đề');
  return 'h:' + createHash('sha256').update(`${url ?? ''}\n${title ?? ''}`).digest('hex').slice(0, 32);
}

/**
 * record_id = source_id : external_id : content_version : mapping_version (04 §2.2).
 * Bản ghi riêng tenant thêm tiền tố owner vào phần external_id để không đụng
 * bản dùng chung của cùng nguồn (record_id là khoá chính toàn cục).
 */
export function sourceRecordId(
  input: Pick<
    SourceRecordInput,
    'sourceId' | 'externalId' | 'ownerTenantId' | 'contentVersion' | 'mappingVersion' | 'contentHash'
  >,
): string {
  const base = input.externalId ?? `h-${input.contentHash.slice(0, 16)}`; // chỉ để đặt tên; khoá chống trùng là external_key
  const external = input.ownerTenantId ? `${input.ownerTenantId}/${base}` : base;
  return `${input.sourceId}:${external}:${input.contentVersion}:${input.mappingVersion}`;
}

const CLEAR_LATEST = `
  UPDATE source_record SET is_latest = 0
  WHERE source_id = @source_id
    AND external_key = @external_key
    AND owner_key = @owner_key
    AND is_latest = 1
    AND record_id <> @record_id
    AND content_version <= @content_version
`;

/** Phiên bản đang là bản mới nhất của cùng khoá chống trùng. */
const LATEST_VERSION = `
  SELECT content_version
    FROM source_record
   WHERE source_id = @source_id
     AND external_key = @external_key
     AND owner_key = @owner_key
     AND is_latest = 1
   LIMIT 1
`;

const UPSERT_SOURCE_RECORD = `
  INSERT INTO source_record (
    record_id, source_id, owner_tenant_id, external_id, external_key, content_version, content_hash,
    mapping_version, record_type, url, link_status, lookup_hint,
    published_at, observed_at, starts_at, expires_at, deadline_at,
    lang, title, text, quote, org_name, org_external_ref,
    metrics_json, attrs_json, envelope_id, provider_ref, run_id, origin, source_tier,
    license_note, is_latest, created_at
  ) VALUES (
    @record_id, @source_id, @owner_tenant_id, @external_id, @external_key, @content_version, @content_hash,
    @mapping_version, @record_type, @url, @link_status, @lookup_hint,
    @published_at, @observed_at, @starts_at, @expires_at, @deadline_at,
    @lang, @title, @text, @quote, @org_name, @org_external_ref,
    @metrics_json, @attrs_json, @envelope_id, @provider_ref, @run_id, @origin, @source_tier,
    @license_note, @is_latest, @created_at
  )
  ON CONFLICT (source_id, external_key, owner_key, content_version, mapping_version) DO UPDATE SET
    content_hash = excluded.content_hash,
    record_type = excluded.record_type,
    url = excluded.url,
    link_status = excluded.link_status,
    lookup_hint = excluded.lookup_hint,
    published_at = excluded.published_at,
    observed_at = excluded.observed_at,
    starts_at = excluded.starts_at,
    expires_at = excluded.expires_at,
    deadline_at = excluded.deadline_at,
    lang = excluded.lang,
    title = CASE WHEN source_record.purged_at IS NOT NULL THEN source_record.title ELSE excluded.title END,
    text = CASE WHEN source_record.purged_at IS NOT NULL THEN source_record.text ELSE excluded.text END,
    quote = CASE WHEN source_record.purged_at IS NOT NULL THEN source_record.quote ELSE excluded.quote END,
    org_name = excluded.org_name,
    org_external_ref = excluded.org_external_ref,
    metrics_json = excluded.metrics_json,
    attrs_json = excluded.attrs_json,
    envelope_id = excluded.envelope_id,
    provider_ref = excluded.provider_ref,
    run_id = excluded.run_id,
    origin = excluded.origin,
    source_tier = excluded.source_tier,
    license_note = excluded.license_note,
    is_latest = excluded.is_latest
`;

/** Ghi một bản ghi nguồn; bản mới nhất của cùng external_id thay bản cũ, lịch sử giữ nguyên. */
export function upsertSourceRecord(db: Db, input: SourceRecordInput): string {
  const now = input.now ?? nowIso();
  const recordId = input.recordId ?? sourceRecordId(input);
  const externalId = input.externalId ?? null;
  const ownerTenantId = input.ownerTenantId ?? null;
  const provenance = input.provenance ?? null;

  const params = {
    record_id: recordId,
    source_id: input.sourceId,
    owner_tenant_id: ownerTenantId,
    external_id: externalId,
    external_key: dedupeKey(externalId, input.url, input.title),
    content_version: input.contentVersion,
    content_hash: input.contentHash,
    mapping_version: input.mappingVersion,
    record_type: input.recordType,
    url: input.url ?? null,
    link_status: input.linkStatus,
    lookup_hint: input.lookupHint ?? null,
    published_at: input.dates.publishedAt ?? null,
    observed_at: input.dates.observedAt,
    starts_at: input.dates.startsAt ?? null,
    expires_at: input.dates.expiresAt ?? null,
    deadline_at: input.dates.deadlineAt ?? null,
    lang: input.lang ?? null,
    title: input.title ?? null,
    text: input.text ?? null,
    quote: input.quote ?? null,
    org_name: input.org?.name ?? null,
    org_external_ref: input.org?.externalRef ?? null,
    metrics_json: JSON.stringify(input.metrics ?? {}),
    attrs_json: JSON.stringify(input.attrs ?? {}),
    envelope_id: provenance?.envelopeId ?? null,
    provider_ref: provenance?.providerRef ?? null,
    run_id: provenance?.runId ?? null,
    origin: provenance?.origin ?? null,
    source_tier: provenance?.sourceTier ?? null,
    license_note: provenance?.licenseNote ?? null,
    created_at: now,
  };

  const externalKey = dedupeKey(externalId, input.url, input.title);
  const keyParams = {
    source_id: input.sourceId,
    external_key: externalKey,
    owner_key: ownerTenantId ?? '',
    record_id: recordId,
    content_version: input.contentVersion,
  };

  db.transaction(() => {
    // Nhập lại lịch sử không theo thứ tự: bản cũ đến sau KHÔNG được cướp
    // `is_latest` của bản mới hơn (cùng external key). Chỉ chuyển khi
    // content_version đến >= bản đang mới nhất.
    const latest = db.prepare(LATEST_VERSION).get(keyParams) as
      | { content_version: number }
      | undefined;
    const isLatest = latest === undefined || input.contentVersion >= latest.content_version ? 1 : 0;
    db.prepare(CLEAR_LATEST).run(keyParams);
    db.prepare(UPSERT_SOURCE_RECORD).run({ ...params, is_latest: isLatest });
  }).immediate();

  return recordId;
}

// ============ EVENT (L2) ============

export interface EventInput {
  eventId: string;
  sourceId: string;
  eventType: string;
  externalId?: string | null;
  /** Khoá chống trùng; bỏ trống thì bằng externalId (bắt buộc có một trong hai). */
  externalKey?: string | null;
  ownerTenantId?: string | null;
  subject?: { partyId?: string | null; entityId?: string | null };
  objects?: unknown[];
  fields?: Record<string, unknown>;
  occurredAt: string;
  /** Bằng chứng, không phải khoá: đổi bản ghi không sinh sự kiện mới. */
  recordId?: string | null;
  strength: 0 | 1 | 2 | 3;
  producer: {
    extractor: string;
    extractorVersion: string;
    model?: string | null;
    promptVersion?: string | null;
  };
  now?: string;
}

const UPSERT_EVENT = `
  INSERT INTO event (
    event_id, source_id, event_type, external_id, external_key, owner_tenant_id,
    subject_party_id, subject_entity_id, objects_json, fields_json,
    occurred_at, record_id, strength, extractor, extractor_version, model, prompt_version,
    created_at
  ) VALUES (
    @event_id, @source_id, @event_type, @external_id, @external_key, @owner_tenant_id,
    @subject_party_id, @subject_entity_id, @objects_json, @fields_json,
    @occurred_at, @record_id, @strength, @extractor, @extractor_version, @model, @prompt_version,
    @created_at
  )
  ON CONFLICT (source_id, event_key, owner_key) DO UPDATE SET
    subject_party_id = excluded.subject_party_id,
    subject_entity_id = excluded.subject_entity_id,
    objects_json = excluded.objects_json,
    fields_json = excluded.fields_json,
    occurred_at = excluded.occurred_at,
    record_id = excluded.record_id,
    strength = excluded.strength,
    extractor = excluded.extractor,
    extractor_version = excluded.extractor_version,
    model = excluded.model,
    prompt_version = excluded.prompt_version
`;

export function upsertEvent(db: Db, input: EventInput): void {
  db.prepare(UPSERT_EVENT).run({
    event_id: input.eventId,
    source_id: input.sourceId,
    event_type: input.eventType,
    external_id: input.externalId ?? null,
    external_key: input.externalKey ?? input.externalId ?? (() => { throw new Error('upsertEvent: cần externalKey hoặc externalId'); })(),
    owner_tenant_id: input.ownerTenantId ?? null,
    subject_party_id: input.subject?.partyId ?? null,
    subject_entity_id: input.subject?.entityId ?? null,
    objects_json: JSON.stringify(input.objects ?? []),
    fields_json: JSON.stringify(input.fields ?? {}),
    occurred_at: input.occurredAt,
    record_id: input.recordId ?? null,
    strength: input.strength,
    extractor: input.producer.extractor,
    extractor_version: input.producer.extractorVersion,
    model: input.producer.model ?? null,
    prompt_version: input.producer.promptVersion ?? null,
    created_at: input.now ?? nowIso(),
  });
}

// ============ AUDIT LOG (chỉ thêm) ============

export interface AuditInput {
  ts?: string;
  actor?: string | null;
  action: string;
  objectType?: string | null;
  objectId?: string | null;
  ownerTenantId?: string | null;
  detail?: unknown;
  prevHash?: string | null;
  entryHash?: string | null;
}

export function insertAudit(db: Db, input: AuditInput): number {
  const result = db
    .prepare(
      `INSERT INTO audit_log (ts, actor, action, object_type, object_id, owner_tenant_id,
                              detail_json, prev_hash, entry_hash)
       VALUES (@ts, @actor, @action, @object_type, @object_id, @owner_tenant_id,
               @detail_json, @prev_hash, @entry_hash)`,
    )
    .run({
      ts: input.ts ?? nowIso(),
      actor: input.actor ?? null,
      action: input.action,
      object_type: input.objectType ?? null,
      object_id: input.objectId ?? null,
      owner_tenant_id: input.ownerTenantId ?? null,
      detail_json: toJson(input.detail ?? {}),
      prev_hash: input.prevHash ?? null,
      entry_hash: input.entryHash ?? null,
    });
  return Number(result.lastInsertRowid);
}

// ============ COST EVENT ============

export type CostKind = 'acquire' | 'llm' | 'embed' | 'notify' | 'hosting';

export interface CostEventInput {
  ts?: string;
  runId?: string | null;
  sourceId?: string | null;
  ownerTenantId?: string | null;
  origin?: string | null;
  actorId?: string | null;
  kind: CostKind;
  quantity?: number;
  unit?: string | null;
  unitPriceMicroUsd?: number | null;
  amountMicroUsd: number;
  /** false = chi phí chưa chốt; cổng ngân sách coi như chạm trần (05 §4.4). */
  settled?: boolean;
}

export function insertCostEvent(db: Db, input: CostEventInput): number {
  const ts = input.ts ?? nowIso();
  const result = db
    .prepare(
      `INSERT INTO cost_event (ts, day, run_id, source_id, owner_tenant_id, origin, actor_id,
                               kind, quantity, unit, unit_price_micro_usd, amount_micro_usd,
                               settled, created_at)
       VALUES (@ts, @day, @run_id, @source_id, @owner_tenant_id, @origin, @actor_id,
               @kind, @quantity, @unit, @unit_price_micro_usd, @amount_micro_usd,
               @settled, @created_at)`,
    )
    .run({
      ts,
      day: vnDay(ts),
      run_id: input.runId ?? null,
      source_id: input.sourceId ?? null,
      owner_tenant_id: input.ownerTenantId ?? null,
      origin: input.origin ?? null,
      actor_id: input.actorId ?? null,
      kind: input.kind,
      quantity: input.quantity ?? 1,
      unit: input.unit ?? null,
      unit_price_micro_usd:
        input.unitPriceMicroUsd === undefined || input.unitPriceMicroUsd === null
          ? null
          : assertMicroUsd(input.unitPriceMicroUsd, 'unitPriceMicroUsd'),
      amount_micro_usd: assertMicroUsd(input.amountMicroUsd, 'amountMicroUsd'),
      settled: input.settled === false ? 0 : 1,
      created_at: nowIso(),
    });
  return Number(result.lastInsertRowid);
}

/**
 * Ghi chi phí của một lần chạy ĐÚNG MỘT LẦN: khoá (source_id, run_id, kind, origin)
 * có chỉ mục UNIQUE `uq_cost_event_run` (007 thêm `origin`, OV 12 — chi phí
 * `compose` không bị chống trùng nhầm với chi phí `select` của cùng lần chạy).
 * `origin` NULL được coi là '' trong khoá để vẫn chống trùng như trước.
 * Worker chốt và `import-data` nhập lại cùng gọi hàm này nên không nhân đôi.
 * `run_id` NULL (chi phí không gắn lần chạy) vẫn ghi bình thường, ngoài chỉ mục.
 */
export function insertCostEventOnce(
  db: Db,
  input: CostEventInput,
): { id: number; created: boolean } {
  const ts = input.ts ?? nowIso();
  const runId = input.runId ?? null;
  if (runId === null) {
    return { id: insertCostEvent(db, { ...input, ts }), created: true };
  }
  const result = db
    .prepare(
      `INSERT INTO cost_event (ts, day, run_id, source_id, owner_tenant_id, origin, actor_id,
                               kind, quantity, unit, unit_price_micro_usd, amount_micro_usd,
                               settled, created_at)
       VALUES (@ts, @day, @run_id, @source_id, @owner_tenant_id, @origin, @actor_id,
               @kind, @quantity, @unit, @unit_price_micro_usd, @amount_micro_usd,
               @settled, @created_at)
       ON CONFLICT (source_id, run_id, kind, ifnull(origin, '')) WHERE run_id IS NOT NULL DO NOTHING`,
    )
    .run({
      ts,
      day: vnDay(ts),
      run_id: runId,
      source_id: input.sourceId ?? null,
      owner_tenant_id: input.ownerTenantId ?? null,
      origin: input.origin ?? null,
      actor_id: input.actorId ?? null,
      kind: input.kind,
      quantity: input.quantity ?? 1,
      unit: input.unit ?? null,
      unit_price_micro_usd:
        input.unitPriceMicroUsd === undefined || input.unitPriceMicroUsd === null
          ? null
          : assertMicroUsd(input.unitPriceMicroUsd, 'unitPriceMicroUsd'),
      amount_micro_usd: assertMicroUsd(input.amountMicroUsd, 'amountMicroUsd'),
      settled: input.settled === false ? 0 : 1,
      created_at: nowIso(),
    });
  if (result.changes === 1) return { id: Number(result.lastInsertRowid), created: true };

  const existing = db
    .prepare(
      `SELECT id FROM cost_event
        WHERE (source_id IS ?) AND run_id = ? AND kind = ? AND ifnull(origin, '') = ?
        LIMIT 1`,
    )
    .get(input.sourceId ?? null, runId, input.kind, input.origin ?? '') as
    | { id: number }
    | undefined;
  if (!existing) {
    throw new Error(
      `insertCostEventOnce: không ghi được và không thấy chi phí ${input.sourceId ?? '?'}/${runId}/${input.kind}/${input.origin ?? '—'}`,
    );
  }
  return { id: existing.id, created: false };
}

// ============ CARD EVAL (RAD-056) ============

export interface CardEvalInput {
  entityId: string;
  cardVersion: string;
  promptVersion: string;
  modelVersion: string;
  factual: boolean;
  whyOk: boolean;
  vnFitOk: boolean;
  rater: string;
  note?: string | null;
  ownerTenantId?: string | null;
  now?: string;
}

/** `passed` là cột sinh trong DB; hàm này không ghi đè. */
export function insertCardEval(db: Db, input: CardEvalInput): number {
  const result = db
    .prepare(
      `INSERT INTO card_eval (entity_id, card_version, prompt_version, model_version,
                              factual, why_ok, vn_fit_ok, rater, note, created_at,
                              owner_tenant_id)
       VALUES (@entity_id, @card_version, @prompt_version, @model_version,
               @factual, @why_ok, @vn_fit_ok, @rater, @note, @created_at,
               @owner_tenant_id)`,
    )
    .run({
      entity_id: input.entityId,
      card_version: input.cardVersion,
      prompt_version: input.promptVersion,
      model_version: input.modelVersion,
      factual: input.factual ? 1 : 0,
      why_ok: input.whyOk ? 1 : 0,
      vn_fit_ok: input.vnFitOk ? 1 : 0,
      rater: input.rater,
      note: input.note ?? null,
      created_at: input.now ?? nowIso(),
      owner_tenant_id: input.ownerTenantId ?? null,
    });
  return Number(result.lastInsertRowid);
}
