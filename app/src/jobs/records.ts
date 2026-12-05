import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from '../db/connect.ts';
import { insertAudit, insertCostEventOnce, upsertEvent, upsertSourceRecord } from '../db/repo.ts';
import type { LinkStatus, SourceTier } from '../db/repo.ts';
import { truncateQuote } from './lifecycle.ts';
import type { ScriptExec } from './fetch.ts';
import { spawnExec } from './fetch.ts';

/**
 * Việc `records` (và lệnh nhập lại `import-data`): đọc các tệp L1/L2 mà
 * `scripts/records.mjs` ghi dưới `data/<nguồn>/`, rồi ghi vào `raw_envelope`,
 * `source_record`, `event` bằng đúng repository của app.
 *
 * Số bản ghi/sự kiện trả về là số dòng ĐÃ GHI, không phải số dòng đọc được:
 * `import-data` in bảng theo nguồn và đối chiếu với số phần tử trong tệp JSON.
 */

export interface ImportRunInput {
  sourceId: string;
  runId: string;
  dataDir: string;
  now?: Date;
}

export interface ImportRunResult {
  records: number;
  events: number;
  envelopes: number;
  /** Số mục bị cách ly trong `quarantine-<run>.json`. */
  quarantine: number;
  /** Đếm theo lý do cách ly, để lưu lên `source_run`. */
  quarantineReasons: Record<string, number>;
  /** Số câu trích dài hơn 300 ký tự đã cắt (không làm hỏng cả lần nhập). */
  truncatedQuotes: number;
  /** Số bản ghi/sự kiện đọc từ tệp (trước khi ghi; trùng với tệp JSON). */
  files: { records: number; events: number; envelopes: number; quarantine: number };
}

interface JsonRecord {
  record_id?: unknown;
  source_id?: unknown;
  owner_tenant_id?: unknown;
  external_id?: unknown;
  content_version?: unknown;
  content_hash?: unknown;
  mapping_version?: unknown;
  record_type?: unknown;
  url?: unknown;
  link_status?: unknown;
  lookup_hint?: unknown;
  dates?: unknown;
  lang?: unknown;
  title?: unknown;
  text?: unknown;
  quote?: unknown;
  org?: unknown;
  metrics?: unknown;
  attrs?: unknown;
  provenance?: unknown;
}

interface JsonEvent {
  event_id?: unknown;
  source_id?: unknown;
  event_type?: unknown;
  owner_tenant_id?: unknown;
  subject?: unknown;
  objects?: unknown;
  fields?: unknown;
  occurred_at?: unknown;
  evidence?: unknown;
  strength?: unknown;
  producer?: unknown;
}

interface JsonEnvelope {
  envelope_id?: unknown;
  source_id?: unknown;
  owner_tenant_id?: unknown;
  provider?: unknown;
  request?: unknown;
  fetched_at?: unknown;
  payload_hash?: unknown;
  expires_at?: unknown;
}

interface RunLog {
  actor?: unknown;
  connector?: unknown;
  build?: unknown;
  status?: unknown;
  started?: unknown;
  finished?: unknown;
  fetched?: unknown;
  valid?: unknown;
  duplicates?: unknown;
  cost_usd?: unknown;
  runs?: unknown;
}

const LINK_STATUSES = new Set(['verified', 'unverified', 'no_permalink']);
const TIERS = new Set(['green', 'grey', 'capture']);

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readArray(path: string, required: boolean): unknown[] {
  if (!existsSync(path)) {
    if (required) throw new Error(`Không thấy tệp ${path}`);
    return [];
  }
  const raw = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  if (!Array.isArray(raw)) throw new Error(`Tệp ${path} phải là mảng JSON`);
  return raw;
}

function readJsonOrNull(path: string): unknown {
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

function isoOrNull(value: unknown): string | null {
  const text = str(value);
  if (!text) return null;
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function providerRunIdsOf(log: RunLog | null): string[] {
  const ids: string[] = [];
  if (log && Array.isArray(log.runs)) {
    for (const entry of log.runs) {
      const object = asObject(entry);
      const id = object ? str(object.run_id) : null;
      if (id && !ids.includes(id)) ids.push(id);
    }
  }
  return ids;
}

/** Tìm dòng nguồn đã có để thoả khoá ngoại; lệnh import chạy sau `syncSources`. */
function assertSource(db: Db, sourceId: string): void {
  const row = db.prepare('SELECT id FROM source WHERE id = ?').get(sourceId);
  if (!row) throw new Error(`Chưa có nguồn ${sourceId} trong DB — chạy đồng bộ bản khai trước`);
}

function insertEnvelope(
  db: Db,
  input: {
    envelopeId: string;
    sourceId: string;
    ownerTenantId: string | null;
    providerKind: string;
    providerRef: string;
    providerRunId: string;
    request: unknown;
    fetchedAt: string;
    payloadHash: string;
    expiresAt: string;
    now: string;
  },
): void {
  db.prepare(
    `INSERT INTO raw_envelope
       (envelope_id, source_id, owner_tenant_id, provider_kind, provider_ref, provider_run_id,
        request_json, fetched_at, payload_hash, expires_at, storage_path, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
     ON CONFLICT (envelope_id) DO NOTHING`,
  ).run(
    input.envelopeId,
    input.sourceId,
    input.ownerTenantId,
    input.providerKind,
    input.providerRef,
    input.providerRunId,
    JSON.stringify(input.request ?? null),
    input.fetchedAt,
    input.payloadHash,
    input.expiresAt,
    input.now,
  );
}

function envelopeExpiry(fetchedAt: string): string {
  return new Date(Date.parse(fetchedAt) + 30 * 86_400_000).toISOString();
}

/**
 * Ghi phong bì L0 (chỉ siêu dữ liệu; nội dung thô ở data/) cho mọi envelope_id
 * mà bản ghi tham chiếu. Tệp `envelopes-<run>.json` có thì dùng, thiếu thì dựng
 * từ `provenance` của bản ghi — nguồn cũ (reddit, g2, ads, tender, vnw, x)
 * không có tệp phong bì nhưng bản ghi vẫn tham chiếu envelope_id.
 */
function writeEnvelopes(
  db: Db,
  input: ImportRunInput,
  records: JsonRecord[],
  envelopes: JsonEnvelope[],
  log: RunLog | null,
  now: string,
): number {
  const byId = new Map<string, JsonEnvelope>();
  for (const envelope of envelopes) {
    const id = str(envelope.envelope_id);
    if (id) byId.set(id, envelope);
  }

  const written = new Set<string>();
  const providerKind = log && (str(log.actor) || str(log.connector)) ? 'apify_actor' : 'legacy_normalized';

  for (const envelope of envelopes) {
    const id = str(envelope.envelope_id);
    if (!id || written.has(id)) continue;
    const provider = asObject(envelope.provider);
    const fetchedAt = isoOrNull(envelope.fetched_at) ?? now;
    insertEnvelope(db, {
      envelopeId: id,
      sourceId: str(envelope.source_id) ?? input.sourceId,
      ownerTenantId: str(envelope.owner_tenant_id),
      providerKind: str(provider?.kind) ?? providerKind,
      providerRef: str(provider?.ref) ?? input.sourceId,
      providerRunId: str(provider?.run_id) ?? input.runId,
      request: envelope.request ?? null,
      fetchedAt,
      payloadHash: str(envelope.payload_hash) ?? '',
      expiresAt: isoOrNull(envelope.expires_at) ?? envelopeExpiry(fetchedAt),
      now,
    });
    written.add(id);
  }

  for (const record of records) {
    const provenance = asObject(record.provenance);
    const id = provenance ? str(provenance.envelope_id) : null;
    if (!id || written.has(id)) continue;
    const fetchedAt = isoOrNull(asObject(record.dates)?.observed_at) ?? now;
    insertEnvelope(db, {
      envelopeId: id,
      sourceId: str(record.source_id) ?? input.sourceId,
      ownerTenantId: str(record.owner_tenant_id),
      providerKind,
      providerRef: provenance ? (str(provenance.provider_ref) ?? input.sourceId) : input.sourceId,
      providerRunId: provenance ? (str(provenance.run_id) ?? input.runId) : input.runId,
      request: null,
      fetchedAt,
      payloadHash: str(record.content_hash) ?? '',
      expiresAt: envelopeExpiry(fetchedAt),
      now,
    });
    written.add(id);
  }

  return written.size;
}

function writeRecords(
  db: Db,
  input: ImportRunInput,
  records: JsonRecord[],
  now: string,
): { written: number; truncatedQuotes: number } {
  let written = 0;
  let truncatedQuotes = 0;
  for (const record of records) {
    const sourceId = str(record.source_id);
    const contentVersion = num(record.content_version);
    const contentHash = str(record.content_hash);
    const mappingVersion = str(record.mapping_version);
    const recordType = str(record.record_type);
    const externalId = str(record.external_id);
    const recordId = str(record.record_id);
    const linkStatus = str(record.link_status);
    const dates = asObject(record.dates);
    const observedAt = dates ? str(dates.observed_at) : null;
    if (
      !sourceId ||
      !contentHash ||
      !mappingVersion ||
      !recordType ||
      !externalId ||
      !recordId ||
      contentVersion === null ||
      !linkStatus ||
      !LINK_STATUSES.has(linkStatus) ||
      !observedAt
    ) {
      throw new Error(`Bản ghi không đủ trường bắt buộc trong data/${input.sourceId}/records-${input.runId}.json`);
    }
    const org = asObject(record.org);
    const provenance = asObject(record.provenance);
    const rawQuote = str(record.quote);
    const quote = truncateQuote(rawQuote);
    if (rawQuote !== null && quote !== rawQuote) truncatedQuotes += 1;
    const tier = provenance ? str(provenance.source_tier) : null;
    const provenanceOut =
      provenance && str(provenance.envelope_id) && str(provenance.run_id) && str(provenance.origin)
        ? {
            envelopeId: str(provenance.envelope_id) as string,
            providerRef: str(provenance.provider_ref) ?? sourceId,
            runId: str(provenance.run_id) as string,
            origin: str(provenance.origin) as string,
            sourceTier: (tier && TIERS.has(tier) ? tier : 'grey') as SourceTier,
            licenseNote: str(provenance.license_note) ?? '',
          }
        : null;

    upsertSourceRecord(db, {
      recordId,
      sourceId,
      ownerTenantId: str(record.owner_tenant_id),
      externalId,
      contentVersion,
      contentHash,
      mappingVersion,
      recordType,
      url: str(record.url),
      linkStatus: linkStatus as LinkStatus,
      lookupHint: str(record.lookup_hint),
      dates: {
        publishedAt: dates ? str(dates.published_at) : null,
        observedAt,
        startsAt: dates ? str(dates.starts_at) : null,
        expiresAt: dates ? str(dates.expires_at) : null,
        deadlineAt: dates ? str(dates.deadline_at) : null,
      },
      lang: str(record.lang),
      title: str(record.title),
      text: str(record.text),
      quote,
      org: org && str(org.name) ? { name: str(org.name) as string, externalRef: str(org.external_ref) } : null,
      metrics: (asObject(record.metrics) as Record<string, number> | null) ?? {},
      attrs: asObject(record.attrs) ?? {},
      provenance: provenanceOut,
      now,
    });
    written += 1;
  }
  return { written, truncatedQuotes };
}

function writeEvents(db: Db, input: ImportRunInput, events: JsonEvent[], now: string): number {
  let written = 0;
  for (const event of events) {
    const eventId = str(event.event_id);
    const eventType = str(event.event_type);
    const occurredAt = str(event.occurred_at);
    const strength = num(event.strength);
    const producer = asObject(event.producer);
    const subject = asObject(event.subject);
    if (!eventId || !eventType || !occurredAt || strength === null || !producer) {
      throw new Error(`Sự kiện không đủ trường bắt buộc trong data/${input.sourceId}/events-${input.runId}.json`);
    }
    if (!Number.isInteger(strength) || strength < 0 || strength > 3) {
      throw new Error(`Sự kiện ${eventId}: strength phải là số nguyên 0–3`);
    }
    // external_key = event_id đã bỏ tiền tố "<event_type>:"; cột sinh event_key ghép lại
    // thành đúng event_id, nên khoá chống trùng (source_id, event_key, owner_key) ổn định.
    const prefix = `${eventType}:`;
    const externalKey = eventId.startsWith(prefix) ? eventId.slice(prefix.length) : eventId;

    const evidence = Array.isArray(event.evidence) ? event.evidence : [];
    // Lưu MỌI mã bản ghi trong evidence[], không chỉ phần tử đầu: DSAR phải xoá
    // được sự kiện trích bản ghi đã xoá ở bất kỳ vị trí nào.
    const evidenceRecordIds: string[] = [];
    for (const entry of evidence) {
      const id = asObject(entry) ? str((entry as Record<string, unknown>).record_id) : null;
      if (id && !evidenceRecordIds.includes(id)) evidenceRecordIds.push(id);
    }
    const existsStmt = db.prepare('SELECT 1 AS ok FROM source_record WHERE record_id = ?');
    const linkedRecord =
      evidenceRecordIds.find((id) => existsStmt.get(id) !== undefined) ?? null;

    upsertEvent(db, {
      eventId,
      sourceId: str(event.source_id) ?? input.sourceId,
      eventType,
      externalKey,
      ownerTenantId: str(event.owner_tenant_id),
      subject: {
        partyId: subject ? str(subject.party_id) : null,
        entityId: subject ? str(subject.entity_id) : null,
      },
      objects: Array.isArray(event.objects) ? event.objects : [],
      fields: asObject(event.fields) ?? {},
      occurredAt,
      recordId: linkedRecord,
      strength: strength as 0 | 1 | 2 | 3,
      producer: {
        extractor: str(producer.extractor) ?? 'unknown',
        extractorVersion: str(producer.extractor_version) ?? 'unknown',
        model: str(producer.model),
        promptVersion: str(producer.prompt_version),
      },
      now,
    });
    db.prepare('DELETE FROM event_evidence WHERE event_id = ?').run(eventId);
    const addEvidence = db.prepare(
      'INSERT OR IGNORE INTO event_evidence (event_id, record_id) VALUES (?, ?)',
    );
    for (const id of evidenceRecordIds) addEvidence.run(eventId, id);
    written += 1;
  }
  return written;
}

function loadRunLog(dataDir: string, sourceId: string, runId: string): RunLog | null {
  const raw = readJsonOrNull(join(dataDir, sourceId, `run-${runId}.json`));
  return asObject(raw) as RunLog | null;
}

/** Ghi bản ghi/sự kiện của MỘT lần chạy (không đụng source_run). */
export function importRunFiles(db: Db, input: ImportRunInput): ImportRunResult {
  const now = (input.now ?? new Date()).toISOString();
  assertSource(db, input.sourceId);
  const dir = join(input.dataDir, input.sourceId);
  const records = readArray(join(dir, `records-${input.runId}.json`), true) as JsonRecord[];
  const events = readArray(join(dir, `events-${input.runId}.json`), true) as JsonEvent[];
  const envelopes = readArray(join(dir, `envelopes-${input.runId}.json`), false) as JsonEnvelope[];
  const quarantine = readArray(join(dir, `quarantine-${input.runId}.json`), false);
  const log = loadRunLog(input.dataDir, input.sourceId, input.runId);

  const quarantineReasons: Record<string, number> = {};
  for (const item of quarantine) {
    const reason = asObject(item) ? str((item as Record<string, unknown>).reason) : null;
    const key = reason ?? 'unknown';
    quarantineReasons[key] = (quarantineReasons[key] ?? 0) + 1;
  }

  const envelopeCount = writeEnvelopes(db, input, records, envelopes, log, now);
  const written = writeRecords(db, input, records, now);
  const eventCount = writeEvents(db, input, events, now);

  return {
    records: written.written,
    events: eventCount,
    envelopes: envelopeCount,
    quarantine: quarantine.length,
    quarantineReasons,
    truncatedQuotes: written.truncatedQuotes,
    files: {
      records: records.length,
      events: events.length,
      envelopes: envelopes.length,
      quarantine: quarantine.length,
    },
  };
}

function microFromLog(value: unknown): { micro: number | null; status: 'settled' | 'pending' } {
  const usd = num(value);
  if (usd === null) return { micro: null, status: 'pending' };
  return { micro: Math.round(usd * 1_000_000), status: 'settled' };
}

/**
 * Ghi/ghi đè một dòng `source_run` từ nhật ký `run-<id>.json` (lệnh nhập lại
 * lịch sử). Chạy hai lần không nhân đôi dòng.
 */
export function upsertSourceRunFromLog(
  db: Db,
  input: { sourceId: string; runId: string; dataDir: string; now?: Date },
): boolean {
  assertSource(db, input.sourceId);
  const log = loadRunLog(input.dataDir, input.sourceId, input.runId);
  if (!log) return false;
  const now = (input.now ?? new Date()).toISOString();
  const startedAt = isoOrNull(log.started) ?? now;
  const finishedAt = isoOrNull(log.finished);
  const cost = microFromLog(log.cost_usd);
  const fetched = num(log.fetched) ?? 0;
  const valid = num(log.valid) ?? 0;
  const duplicates = num(log.duplicates) ?? 0;
  const providerIds = providerRunIdsOf(log);

  db.prepare(
    `INSERT INTO source_run
       (id, source_id, owner_tenant_id, started_at, finished_at, fetched_count, valid_count,
        duplicate_count, cost_micro_usd, cost_status, actor_id, actor_build, error,
        job_id, provider_run_ids_json)
     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)
     ON CONFLICT (id) DO UPDATE SET
       source_id = excluded.source_id,
       started_at = excluded.started_at,
       finished_at = excluded.finished_at,
       fetched_count = excluded.fetched_count,
       valid_count = excluded.valid_count,
       duplicate_count = excluded.duplicate_count,
       -- Chi phí đã chốt là sự thật (worker đọc lại từ nhà cung cấp); nhật ký
       -- script thiếu cost_usd hoặc chỉ có ước tính KHÔNG được lật ngược nó.
       cost_micro_usd = CASE
         WHEN source_run.cost_status = 'settled' THEN source_run.cost_micro_usd
         ELSE excluded.cost_micro_usd END,
       cost_status = CASE
         WHEN source_run.cost_status = 'settled' THEN 'settled'
         ELSE excluded.cost_status END,
       actor_id = excluded.actor_id,
       actor_build = excluded.actor_build,
       provider_run_ids_json = CASE
         WHEN source_run.cost_status = 'settled' AND source_run.cost_micro_usd IS NOT NULL
           AND source_run.provider_run_ids_json <> '[]'
           THEN source_run.provider_run_ids_json
         ELSE excluded.provider_run_ids_json END`,
  ).run(
    input.runId,
    input.sourceId,
    startedAt,
    finishedAt,
    Math.trunc(fetched),
    Math.trunc(valid),
    Math.trunc(duplicates),
    cost.micro,
    cost.status,
    str(log.actor) ?? str(log.connector),
    str(log.build),
    JSON.stringify(providerIds),
  );
  return true;
}

function setSourceRunQuarantine(db: Db, runId: string, imported: ImportRunResult): void {
  db.prepare(
    `UPDATE source_run
        SET quarantine_count = ?, quarantine_reasons_json = ?
      WHERE id = ?`,
  ).run(imported.quarantine, JSON.stringify(imported.quarantineReasons), runId);
}

/** Một lần chạy + dòng source_run của nó, trong một giao dịch. */
export function importRun(db: Db, input: ImportRunInput): ImportRunResult {
  return db
    .transaction(() => {
      upsertSourceRunFromLog(db, input);
      const imported = importRunFiles(db, input);
      setSourceRunQuarantine(db, input.runId, imported);
      return imported;
    })
    .immediate();
}

/** Mã lần chạy mới nhất của nguồn, hoặc null. */
export function readLatestRunId(dataDir: string, sourceId: string): string | null {
  const path = join(dataDir, sourceId, 'latest.txt');
  if (!existsSync(path)) return null;
  const id = readFileSync(path, 'utf8').trim();
  return id === '' ? null : id;
}

export interface RecordsRunnerOptions {
  repoRoot: string;
  dataDir?: string;
  exec?: ScriptExec;
  now?: () => Date;
  log?: (message: string) => void;
}

export interface RecordsJobInput {
  sourceId: string;
  runId: string | null;
}

export interface RecordsJobResult {
  runId: string;
  records: number;
  events: number;
}

/**
 * Runner thật của việc `records`: nếu tệp L1/L2 của lần chạy chưa có, chạy
 * `scripts/records.mjs <nguồn> --run <id>` trước, rồi nhập vào DB.
 */
export function createRecordsRunner(
  options: RecordsRunnerOptions,
): (db: Db, input: RecordsJobInput) => Promise<RecordsJobResult> {
  const dataDir = options.dataDir ?? join(options.repoRoot, 'data');
  const exec = options.exec ?? spawnExec;
  const now = options.now ?? (() => new Date());
  const log = options.log ?? (() => undefined);

  return async (db, input) => {
    const runId = input.runId ?? readLatestRunId(dataDir, input.sourceId);
    if (!runId) throw new Error(`Nguồn ${input.sourceId}: không biết mã lần chạy cho việc records`);

    const recordsPath = join(dataDir, input.sourceId, `records-${runId}.json`);
    const eventsPath = join(dataDir, input.sourceId, `events-${runId}.json`);
    if (!existsSync(recordsPath) || !existsSync(eventsPath)) {
      const script = join(options.repoRoot, 'scripts', 'records.mjs');
      log(`[records] ${input.sourceId}: chưa có tệp L1/L2, chạy scripts/records.mjs --run ${runId}`);
      const result = await exec({
        file: process.execPath,
        args: [script, input.sourceId, '--run', runId],
        cwd: options.repoRoot,
        env: { ...process.env },
      });
      if (result.code !== 0) {
        throw new Error(
          `records.mjs ${input.sourceId} thoát mã ${String(result.code)}: ${(result.stderr || result.stdout).trim().slice(-800)}`,
        );
      }
    }

    const imported = db
      .transaction(() =>
        importRunFiles(db, {
          sourceId: input.sourceId,
          runId,
          dataDir,
          now: now(),
        }),
      )
      .immediate();
    setSourceRunQuarantine(db, runId, imported);
    insertAudit(db, {
      ts: now().toISOString(),
      actor: 'system',
      action: 'records_import',
      objectType: 'source_run',
      objectId: runId,
      detail: { sourceId: input.sourceId, records: imported.records, events: imported.events },
    });
    log(
      `[records] ${input.sourceId} run ${runId}: ${imported.records} bản ghi, ${imported.events} sự kiện` +
        (imported.truncatedQuotes > 0 ? `, ${imported.truncatedQuotes} câu trích đã cắt` : ''),
    );
    return { runId, records: imported.records, events: imported.events };
  };
}

export interface SourceImportSummary {
  sourceId: string;
  /** Số nhật ký `run-*.json` của nguồn. */
  runs: number;
  /** Số lần chạy có đủ `records-*.json` + `events-*.json`. */
  runsWithFiles: number;
  /** Số phần tử trong tệp (để đối chiếu với số đã ghi). */
  recordsFiles: number;
  eventsFiles: number;
  recordsWritten: number;
  eventsWritten: number;
  envelopesWritten: number;
  /** Số mục cách ly của các lần chạy có tệp. */
  quarantine: number;
  /** Số câu trích > 300 ký tự đã cắt khi nhập. */
  truncatedQuotes: number;
  /** Tổng chi phí đã chốt của các lần chạy (micro-USD). */
  costMicroUsd: number;
  /** Lần chạy thiếu tệp L1/L2 (chỉ nhập `source_run`, không nhập bản ghi). */
  missing: { runId: string; files: string[] }[];
  /** Lỗi của nguồn này; nguồn khác vẫn chạy tiếp. */
  errors: string[];
}

export interface ImportDataOptions {
  dataDir: string;
  /** Chỉ nhập một nguồn. */
  sourceId?: string;
  now?: Date;
  /** Chỉ đếm, không ghi DB. */
  dry?: boolean;
  log?: (message: string) => void;
}

/**
 * Nhập lại toàn bộ `data/<nguồn>/` (kien-truc/05 §4.2): mọi nhật ký lần chạy
 * thành dòng `source_run`; lần chạy có đủ tệp L1/L2 thì ghi bản ghi + sự kiện.
 * Chạy lại không nhân đôi (upsert theo khoá chống trùng).
 */
function recordImportedCost(db: Db, sourceId: string, runId: string): void {
  const row = db
    .prepare('SELECT cost_micro_usd, cost_status, finished_at, started_at FROM source_run WHERE id = ?')
    .get(runId) as
    | {
        cost_micro_usd: number | null;
        cost_status: string;
        finished_at: string | null;
        started_at: string;
      }
    | undefined;
  if (!row || row.cost_status !== 'settled' || row.cost_micro_usd === null) return;
  const finished = row.finished_at ?? row.started_at;
  // Cùng khoá UNIQUE (source_id, run_id, kind, origin) với worker: nhập lại sau
  // khi worker đã chốt KHÔNG nhân đôi chi phí. `origin` phải trùng `worker` —
  // nếu để `import` thì cùng một khoản acquire bị ghi thành hai dòng (007 đưa
  // origin vào khoá để tách `select` khỏi `compose`, không phải tách người ghi).
  insertCostEventOnce(db, {
    ts: finished,
    runId,
    sourceId,
    origin: 'worker',
    kind: 'acquire',
    unit: 'run',
    amountMicroUsd: row.cost_micro_usd,
  });
}

function costOfRun(db: Db, runId: string): number {
  const row = db
    .prepare('SELECT cost_micro_usd FROM source_run WHERE id = ?')
    .get(runId) as { cost_micro_usd: number | null } | undefined;
  return row?.cost_micro_usd ?? 0;
}

export function importDataDir(db: Db, options: ImportDataOptions): SourceImportSummary[] {
  const now = options.now ?? new Date();
  const log = options.log ?? (() => undefined);
  const summaries: SourceImportSummary[] = [];

  const dirs = readdirSync(options.dataDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => options.sourceId === undefined || name === options.sourceId)
    .sort((a, b) => a.localeCompare(b));

  for (const sourceId of dirs) {
    const dir = join(options.dataDir, sourceId);
    const runFiles = readdirSync(dir).filter((name) => /^run-.*\.json$/.test(name));
    if (runFiles.length === 0) continue;
    const summary: SourceImportSummary = {
      sourceId,
      runs: 0,
      runsWithFiles: 0,
      recordsFiles: 0,
      eventsFiles: 0,
      recordsWritten: 0,
      eventsWritten: 0,
      envelopesWritten: 0,
      quarantine: 0,
      truncatedQuotes: 0,
      costMicroUsd: 0,
      missing: [],
      errors: [],
    };
    try {
      assertSource(db, sourceId);
    } catch (error) {
      summary.errors.push(error instanceof Error ? error.message : String(error));
      summary.runs = runFiles.length;
      summaries.push(summary);
      log(`[import-data] ${sourceId}: lỗi — ${summary.errors[0]}`);
      continue;
    }

    // Thứ tự theo `started` trong nhật ký, KHÔNG theo tên tệp: mã lần chạy Apify
    // không theo thời gian. Nhập đúng thứ tự thì `is_latest` mới đúng.
    const runIds = runFiles
      .map((name) => name.slice('run-'.length, -'.json'.length))
      .map((runId) => {
        const log = loadRunLog(options.dataDir, sourceId, runId);
        const started = log ? isoOrNull(log.started) : null;
        return { runId, startedMs: started === null ? Number.NEGATIVE_INFINITY : Date.parse(started) };
      })
      .sort((a, b) => a.startedMs - b.startedMs || a.runId.localeCompare(b.runId))
      .map((entry) => entry.runId);

    try {
      for (const runId of runIds) {
      summary.runs += 1;
      const recordsPath = join(dir, `records-${runId}.json`);
      const eventsPath = join(dir, `events-${runId}.json`);
      const hasRecords = existsSync(recordsPath);
      const hasEvents = existsSync(eventsPath);

      if (options.dry) {
        // Vẫn kiểm tệp đọc được để báo lỗi sớm, nhưng không ghi DB.
        const recordsIn = hasRecords ? readArray(recordsPath, true).length : 0;
        const eventsIn = hasEvents ? readArray(eventsPath, true).length : 0;
        const quarantineIn = readArray(join(dir, `quarantine-${runId}.json`), false).length;
        summary.recordsFiles += recordsIn;
        summary.eventsFiles += eventsIn;
        summary.recordsWritten += recordsIn;
        summary.eventsWritten += eventsIn;
        summary.quarantine += quarantineIn;
      } else {
        // Nhật ký lần chạy có trước, kể cả khi thiếu tệp L1/L2 (ví dụ các lần
        // chạy x cũ chỉ có run-<id>.json).
        upsertSourceRunFromLog(db, { sourceId, runId, dataDir: options.dataDir, now });
        recordImportedCost(db, sourceId, runId);
      }

      if (!hasRecords || !hasEvents) {
        const files: string[] = [];
        if (!hasRecords) files.push(`records-${runId}.json`);
        if (!hasEvents) files.push(`events-${runId}.json`);
        summary.missing.push({ runId, files });
        log(`[import-data] ${sourceId}/${runId}: thiếu ${files.join(', ')} — chỉ nhập source_run`);
        continue;
      }

      summary.runsWithFiles += 1;
      if (options.dry) continue;

      const imported = importRun(db, { sourceId, runId, dataDir: options.dataDir, now });
      summary.recordsFiles += imported.files.records;
      summary.eventsFiles += imported.files.events;
      summary.recordsWritten += imported.records;
      summary.eventsWritten += imported.events;
      summary.envelopesWritten += imported.envelopes;
      summary.quarantine += imported.quarantine;
      summary.truncatedQuotes += imported.truncatedQuotes;
      summary.costMicroUsd += costOfRun(db, runId);
      log(
        `[import-data] ${sourceId}/${runId}: ${imported.records}/${imported.files.records} bản ghi, ` +
          `${imported.events}/${imported.files.events} sự kiện, ${imported.envelopes} phong bì, ` +
          `${imported.quarantine} cách ly` +
          (imported.truncatedQuotes > 0 ? `, ${imported.truncatedQuotes} câu trích đã cắt` : ''),
      );
    }
    } catch (error) {
      summary.errors.push(error instanceof Error ? error.message : String(error));
      log(`[import-data] ${sourceId}: lỗi — ${summary.errors[0]}`);
    }

    summaries.push(summary);
  }

  return summaries;
}
