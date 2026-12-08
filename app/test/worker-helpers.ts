import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TestContext } from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { recordApproval, setSwitch } from '../src/worker/admin.ts';
import type { WorkerConfig } from '../src/worker/config.ts';
import { legalBlockOf, nonEmptyString, parseSourceConfig } from '../src/worker/common.ts';
import { syncSources } from '../src/worker/sync.ts';

export const FIXTURES_DIR = fileURLToPath(new URL('./fixtures/sources', import.meta.url));
export const REAL_SOURCES_DIR = fileURLToPath(new URL('../../config/sources', import.meta.url));
export const REAL_WORKER_CONFIG = fileURLToPath(new URL('../../config/worker.json', import.meta.url));

export function workerConfig(overrides: {
  timezone?: string;
  dailyAt?: string;
  systemCapDayUsd?: number;
  systemCapMonthUsd?: number;
  alertAtPct?: number;
  humans?: string[];
  autoPause?: Partial<WorkerConfig['autoPause']>;
  notify?: Partial<WorkerConfig['notify']>;
  purge?: Partial<WorkerConfig['purge']>;
  select?: Partial<WorkerConfig['select']>;
  compose?: Partial<WorkerConfig['compose']>;
  personal?: Partial<WorkerConfig['personal']>;
  issue?: Partial<WorkerConfig['issue']>;
  demand?: Partial<WorkerConfig['demand']>;
} = {}): WorkerConfig {
  return {
    timezone: overrides.timezone ?? 'Asia/Ho_Chi_Minh',
    dailyAt: overrides.dailyAt ?? '06:00',
    systemCapDayUsd: overrides.systemCapDayUsd ?? 2,
    systemCapMonthUsd: overrides.systemCapMonthUsd ?? 45,
    alertAtPct: overrides.alertAtPct ?? 80,
    humans: overrides.humans ?? ['CPO', 'Lev'],
    autoPause: {
      consecutiveErrors: 3,
      consecutiveZero: 2,
      dropVs7dPct: 50,
      ...overrides.autoPause,
    },
    notify: {
      mode: 'dry',
      dedupeMinutes: 60,
      ...overrides.notify,
    },
    purge: {
      days: 30,
      deleteFiles: false,
      ...overrides.purge,
    },
    select: {
      model: 'fpt-gemma',
      batch: 20,
      maxRecordsPerRun: 200,
      maxPublishPerBatch: 3,
      maxTokensPerDay: 700_000,
      bench: { minRecall: 0.7, maxFalsePublish: 0.2 },
      ...overrides.select,
    },
    compose: {
      reserveTokens: 60_000,
      fallbackDeadline: '07:30',
      maxEventAgeDays: 14,
      ...overrides.compose,
    },
    personal: {
      maxTokensPerDay: 200_000,
      ...overrides.personal,
    },
    issue: {
      closeAt: '07:45',
      closeDeadline: '08:30',
      sendAt: '08:00',
      maxCards: 10,
      ...overrides.issue,
    },
    demand: {
      batch: 10,
      maxRecordsPerRun: 300,
      maxTokensPerDay: 300_000,
      trendMinSignals: 3,
      trendRatio: 1.5,
      ...overrides.demand,
    },
  };
}

export interface FixtureSource {
  file: string;
  data: Record<string, unknown>;
}

export function readFixtureSources(): FixtureSource[] {
  return readdirSync(FIXTURES_DIR)
    .filter((name) => name.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b))
    .map((file) => ({
      file,
      data: JSON.parse(readFileSync(join(FIXTURES_DIR, file), 'utf8')) as Record<string, unknown>,
    }));
}

/** Chép bộ fixture sang thư mục tạm để test được sửa bản khai mà không đụng repo. */
export function tempSourceDir(
  t: TestContext,
  edit?: (sources: FixtureSource[]) => void,
): string {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-worker-src-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const sources = readFixtureSources();
  edit?.(sources);
  for (const source of sources) {
    writeFileSync(join(dir, source.file), JSON.stringify(source.data, null, 2));
  }
  return dir;
}

export function writeSource(dir: string, file: string, data: unknown): void {
  writeFileSync(join(dir, file), JSON.stringify(data, null, 2));
}

/** Duyệt mọi nguồn có khối legal đầy đủ (bỏ qua nguồn thiếu reader). */
export function approveAll(
  db: Db,
  configDir: string,
  now: Date,
  by = 'CPO',
  cfg: WorkerConfig = workerConfig(),
): void {
  syncSources(db, configDir, now);
  const rows = db.prepare('SELECT id, config_json FROM source ORDER BY id').all() as {
    id: string;
    config_json: string;
  }[];
  for (const row of rows) {
    const legal = legalBlockOf(parseSourceConfig(row));
    const fields = legal
      ? [legal.approver, legal.approvedAt, legal.reader, legal.readAt, legal.cadence].map(nonEmptyString)
      : [];
    if (fields.length !== 5 || fields.some((value) => value === null)) continue;
    recordApproval(
      db,
      row.id,
      {
        by,
        approver: fields[0] as string,
        approvedAt: fields[1] as string,
        reader: fields[2] as string,
        readAt: fields[3] as string,
        cadence: fields[4] as string,
      },
      now,
      cfg,
    );
  }
}

export function approveSource(
  db: Db,
  sourceId: string,
  now: Date,
  by = 'CPO',
  cfg: WorkerConfig = workerConfig(),
): void {
  const row = db.prepare('SELECT config_json FROM source WHERE id = ?').get(sourceId) as
    | { config_json: string }
    | undefined;
  if (!row) throw new Error(`Không có nguồn ${sourceId}`);
  const legal = legalBlockOf(parseSourceConfig(row));
  if (!legal) throw new Error(`Nguồn ${sourceId} thiếu legal`);
  recordApproval(
    db,
    sourceId,
    {
      by,
      approver: nonEmptyString(legal.approver) ?? '',
      approvedAt: nonEmptyString(legal.approvedAt) ?? '',
      reader: nonEmptyString(legal.reader) ?? '',
      readAt: nonEmptyString(legal.readAt) ?? '',
      cadence: nonEmptyString(legal.cadence) ?? '',
    },
    now,
    cfg,
  );
}

export function enableCollect(
  db: Db,
  sourceId: string,
  now: Date,
  by = 'CPO',
  cfg: WorkerConfig = workerConfig(),
): void {
  setSwitch(db, sourceId, 'collect', true, by, now, cfg);
}

export function count(db: Db, table: string): number {
  return (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
}

export function insertSourceRun(
  db: Db,
  sourceId: string,
  records: number,
  startedAt: Date,
  options: { error?: string | null; costMicroUsd?: number | null } = {},
): void {
  db.prepare(
    `INSERT INTO source_run
       (id, source_id, owner_tenant_id, started_at, finished_at, fetched_count, valid_count,
        duplicate_count, cost_micro_usd, cost_status, actor_id, actor_build, error)
     VALUES (?, ?, NULL, ?, ?, ?, ?, 0, ?, ?, 'worker', NULL, ?)`,
  ).run(
    `run-${sourceId}-${startedAt.getTime()}-${Math.random().toString(16).slice(2)}`,
    sourceId,
    startedAt.toISOString(),
    startedAt.toISOString(),
    records,
    records,
    options.costMicroUsd ?? 0,
    options.costMicroUsd === null ? 'pending' : 'settled',
    options.error ?? null,
  );
}
