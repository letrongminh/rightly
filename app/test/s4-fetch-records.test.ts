import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Db } from '../src/db/connect.ts';
import { enqueue } from '../src/db/queue.ts';
import { createScriptFetchRunner, readFetchResult } from '../src/jobs/fetch.ts';
import { FetchError } from '../src/jobs/fetch.ts';
import type { ScriptExecInput } from '../src/jobs/fetch.ts';
import { createRecordsRunner, importDataDir } from '../src/jobs/records.ts';
import { runOnce } from '../src/worker/run.ts';
import { createTempDb } from './helpers.ts';
import {
  approveSource,
  enableCollect,
  tempSourceDir,
  workerConfig,
} from './worker-helpers.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));

function tempDataDir(t: Parameters<typeof createTempDb>[0]): string {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-data-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeRunLog(
  dataDir: string,
  sourceId: string,
  runId: string,
  overrides: Record<string, unknown> = {},
): void {
  const dir = join(dataDir, sourceId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'latest.txt'), runId);
  writeFileSync(
    join(dir, `run-${runId}.json`),
    JSON.stringify({
      run_id: runId,
      actor: 'apify~demo',
      build: '1.2.3',
      status: 'SUCCEEDED',
      started: new Date(T0.getTime() - 60_000).toISOString(),
      finished: T0.toISOString(),
      fetched: 12,
      valid: 10,
      duplicates: 2,
      cost_usd: 0.0123,
      runs: [{ run_id: 'ap-1' }, { run_id: 'ap-2' }],
      ...overrides,
    }),
  );
}

const recordFixture = {
  schema_version: 'source_record@1',
  record_id: 'alpha:ext-1:1:m1',
  source_id: 'alpha',
  owner_tenant_id: null,
  external_id: 'ext-1',
  content_version: 1,
  content_hash: 'a'.repeat(64),
  mapping_version: 'm1',
  record_type: 'post',
  url: 'https://example.test/post/1',
  link_status: 'verified',
  lookup_hint: null,
  dates: {
    published_at: '2026-12-01T00:00:00Z',
    observed_at: '2026-12-04T00:00:00.000Z',
  },
  lang: 'vi',
  title: 'Tiêu đề thử',
  text: 'Nội dung thử',
  quote: 'Câu trích',
  org: null,
  metrics: { comments: 3 },
  attrs: { community: 'sales' },
  provenance: {
    envelope_id: 'env-1',
    provider_ref: 'apify~demo',
    run_id: 'r1',
    origin: 'copied',
    source_tier: 'green',
    license_note: 'công khai',
  },
};

const eventFixture = {
  schema_version: 'event@1',
  event_id: 'discussion:ext-1',
  event_type: 'discussion',
  owner_tenant_id: null,
  subject: { entity_id: 'community:sales' },
  fields: { title: { value: 'Tiêu đề thử', origin: 'copied' } },
  occurred_at: '2026-12-01T00:00:00.000Z',
  evidence: [{ record_id: 'alpha:ext-1:1:m1', field: 'title' }],
  strength: 2,
  producer: { extractor: 'test', extractor_version: 'test@1' },
};

function writeL1L2(dataDir: string, sourceId: string, runId: string): void {
  const dir = join(dataDir, sourceId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `records-${runId}.json`), JSON.stringify([recordFixture]));
  writeFileSync(join(dir, `events-${runId}.json`), JSON.stringify([eventFixture]));
}

test('fetch: đọc nhật ký script — số bản ghi, chi phí micro-USD, mã lần gọi nhà cung cấp', (t) => {
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'alpha', 'r1');

  const result = readFetchResult(dataDir, 'alpha', { now: T0 });
  assert.equal(result.runId, 'r1');
  assert.equal(result.records, 10);
  assert.equal(result.fetched, 12);
  assert.equal(result.duplicates, 2);
  assert.equal(result.costMicroUsd, 12_300);
  assert.deepEqual(result.providerRunIds, ['ap-1', 'ap-2']);
  assert.equal(result.actorId, 'apify~demo');
  assert.equal(result.actorBuild, '1.2.3');
});

test('fetch: chi phí null giữ nguyên null (worker giữ chỗ, settle-cost chốt sau)', (t) => {
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'alpha', 'r1', { cost_usd: null });
  assert.equal(readFetchResult(dataDir, 'alpha', { now: T0 }).costMicroUsd, null);
});

test('fetch: nhật ký cũ hơn cửa sổ tươi → báo lỗi, không nhập nhầm lần chạy cũ', (t) => {
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'alpha', 'r1', {
    started: '2026-12-01T00:00:00.000Z',
    finished: '2026-12-01T00:00:30.000Z',
  });
  assert.throws(
    () => readFetchResult(dataDir, 'alpha', { now: T0, freshWithinMs: 60_000 }),
    /cũ hơn/,
  );
});

test('fetch runner: chạy script trong tiến trình con, truyền RIGHTLY_MAX_TOTAL_USD', async (t) => {
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'ads', 'r1');
  const seen: ScriptExecInput[] = [];

  const runner = createScriptFetchRunner({
    repoRoot: REPO_ROOT,
    dataDir,
    now: () => T0,
    logDir: join(dataDir, "logs"),
    exec: async (input) => {
      seen.push(input);
      writeRunLog(dataDir, 'ads', `script-${seen.length}`);
      return { code: 0, stdout: 'ok', stderr: '' };
    },
  });

  const paid = await runner('ads', { maxTotalChargeUsd: 0.25 });
  assert.equal(paid.records, 10);
  assert.equal(seen[0]?.env.RIGHTLY_MAX_TOTAL_USD, '0.25');
  assert.equal(seen[0]?.timeoutMs, 25 * 60 * 1000);
  assert.ok(seen[0]?.args[0]?.endsWith('ads-fetch.mjs'));

  await runner('ads', { maxTotalChargeUsd: null });
  assert.equal(seen[1]?.env.RIGHTLY_MAX_TOTAL_USD, undefined);
});

test('fetch runner: script thoát mã khác 0 → ném lỗi, không nhập nửa vời', async (t) => {
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'ads', 'r1');
  const runner = createScriptFetchRunner({
    repoRoot: REPO_ROOT,
    dataDir,
    now: () => T0,
    logDir: join(dataDir, "logs"),
    exec: async () => ({ code: 2, stdout: 'bí mật', stderr: 'hết hạn mức' }),
  });
  await assert.rejects(() => runner('ads', { maxTotalChargeUsd: 0.1 }), /mã 2/);
  await assert.rejects(
    () => runner('ads', { maxTotalChargeUsd: 0.1 }),
    (error: Error) => !error.message.includes('bí mật') && !error.message.includes('hết hạn mức'),
  );
});

test('fetch runner: script không ghi lần chạy mới → báo lỗi', async (t) => {
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'ads', 'r1');
  const runner = createScriptFetchRunner({
    repoRoot: REPO_ROOT,
    dataDir,
    now: () => T0,
    logDir: join(dataDir, "logs"),
    exec: async () => ({ code: 0, stdout: '', stderr: '' }),
  });
  await assert.rejects(
    () => runner('ads', { maxTotalChargeUsd: 0.1 }),
    /không ghi lần chạy mới/,
  );
});

test('fetch runner: quá hạn → báo lỗi, không đọc nhật ký cũ', async (t) => {
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'ads', 'r1');
  const runner = createScriptFetchRunner({
    repoRoot: REPO_ROOT,
    dataDir,
    now: () => T0,
    logDir: join(dataDir, "logs"),
    timeoutMs: 1000,
    exec: async () => ({ code: 1, stdout: '', stderr: 'killed', timedOut: true }),
  });
  await assert.rejects(() => runner('ads', { maxTotalChargeUsd: 0.1 }), /quá hạn/);
});

test('import-data: số bản ghi/sự kiện ghi vào DB khớp tệp JSON, chạy lại không nhân đôi', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'alpha', 'r1');
  writeL1L2(dataDir, 'alpha', 'r1');

  const first = importDataDir(db, { dataDir, now: T0 });
  const alpha = first.find((row) => row.sourceId === 'alpha');
  assert.ok(alpha);
  assert.deepEqual(
    {
      runs: alpha.runs,
      runsWithFiles: alpha.runsWithFiles,
      recordsFiles: alpha.recordsFiles,
      recordsWritten: alpha.recordsWritten,
      eventsFiles: alpha.eventsFiles,
      eventsWritten: alpha.eventsWritten,
      envelopes: alpha.envelopesWritten,
    },
    {
      runs: 1,
      runsWithFiles: 1,
      recordsFiles: 1,
      recordsWritten: 1,
      eventsFiles: 1,
      eventsWritten: 1,
      envelopes: 1,
    },
  );

  const count = (table: string): number =>
    (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
  assert.equal(count('source_record'), 1);
  assert.equal(count('event'), 1);
  assert.equal(count('raw_envelope'), 1);
  assert.equal(count('source_run'), 1);
  const run = db
    .prepare('SELECT cost_micro_usd, cost_status, fetched_count, valid_count FROM source_run WHERE id = ?')
    .get('r1') as {
    cost_micro_usd: number;
    cost_status: string;
    fetched_count: number;
    valid_count: number;
  };
  assert.deepEqual(run, {
    cost_micro_usd: 12_300,
    cost_status: 'settled',
    fetched_count: 12,
    valid_count: 10,
  });

  const second = importDataDir(db, { dataDir, now: T0 });
  const again = second.find((row) => row.sourceId === 'alpha');
  assert.equal(again?.recordsWritten, 1);
  assert.equal(count('source_record'), 1, 'upsert theo khoá chống trùng, không nhân đôi');
  assert.equal(count('event'), 1);
  assert.equal(count('source_run'), 1);
});

test('runOnce: fetch xong đặt records trong cùng giao dịch; records nhập tệp vào DB', async (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);
  const cfg = workerConfig();

  const dataDir = tempDataDir(t);
  writeRunLog(dataDir, 'alpha', 'r1');
  writeL1L2(dataDir, 'alpha', 'r1');
  enqueue(db, { kind: 'fetch', sourceId: 'alpha', idemKey: 'fetch:alpha:2026-12-04' }, T0);

  const recordsRunner = createRecordsRunner({ repoRoot: REPO_ROOT, dataDir, now: () => T0 });
  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => ({
        records: 10,
        costMicroUsd: 12_300,
        runId: 'r1',
        fetched: 12,
        duplicates: 2,
        actorId: 'apify~demo',
        actorBuild: '1.2.3',
        providerRunIds: ['ap-1'],
      }),
      recordsRunner,
      clock: () => T0,
      workerId: 'test-worker',
    },
    T0,
  );

  assert.deepEqual(
    result.runs.map((row) => [row.sourceId, row.status, row.records, row.events ?? null]),
    [
      ['alpha', 'done', 10, null],
      ['alpha', 'done', 1, 1],
    ],
  );

  const fetchJob = db.prepare("SELECT status FROM job WHERE kind = 'fetch'").get() as {
    status: string;
  };
  const recordsJob = db.prepare("SELECT status FROM job WHERE kind = 'records'").get() as {
    status: string;
  };
  assert.equal(fetchJob.status, 'done');
  assert.equal(recordsJob.status, 'done');

  const run = db
    .prepare('SELECT job_id, provider_run_ids_json, cost_micro_usd FROM source_run WHERE id = ?')
    .get('r1') as { job_id: number; provider_run_ids_json: string; cost_micro_usd: number };
  assert.equal(run.cost_micro_usd, 12_300);
  assert.deepEqual(JSON.parse(run.provider_run_ids_json), ['ap-1']);
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM source_record').get() as { n: number }).n,
    1,
  );
  assert.equal((db.prepare('SELECT count(*) AS n FROM event').get() as { n: number }).n, 1);
});

test('runOnce: script tự chặn trần chi (mã 2) → kết quả budget, không hạ sức khoẻ, trả khoản giữ chỗ', async (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);
  const cfg = workerConfig();
  enqueue(db, { kind: 'fetch', sourceId: 'alpha', idemKey: 'fetch:alpha:2026-12-04' }, T0);

  const result = await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new FetchError('Script alpha thoát mã 2 (log: x)', {
          billable: false,
          capBlocked: true,
        });
      },
      clock: () => T0,
      workerId: 'test-worker',
    },
    T0,
  );

  assert.deepEqual(
    result.runs.map((row) => [row.status, row.reasons ?? []]),
    [['budget', ['cap_blocked']]],
  );
  const job = db.prepare("SELECT status, last_error FROM job WHERE kind = 'fetch'").get() as {
    status: string;
    last_error: string;
  };
  assert.equal(job.status, 'dead');
  assert.equal(job.last_error, 'cap_blocked');
  const reservation = db
    .prepare('SELECT status FROM budget_reservation ORDER BY id DESC LIMIT 1')
    .get() as { status: string };
  assert.equal(reservation.status, 'released');
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM cost_event').get() as { n: number }).n,
    0,
  );
  // Không ghi lần chạy lỗi: sức khoẻ không bị trừ vì lỗi cấu hình trần.
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM source_run').get() as { n: number }).n,
    0,
  );
});

test('runOnce: lỗi chắc chắn trước khi gọi mạng → trả khoản giữ chỗ, ghi lần chạy chi phí 0', async (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);
  const cfg = workerConfig();
  enqueue(db, { kind: 'fetch', sourceId: 'alpha', idemKey: 'fetch:alpha:2026-12-04' }, T0);

  await runOnce(
    db,
    cfg,
    {
      fetchRunner: async () => {
        throw new FetchError('Script alpha thoát mã 1 (log: x)', { billable: false });
      },
      clock: () => T0,
      workerId: 'test-worker',
    },
    T0,
  );

  const reservation = db
    .prepare('SELECT status FROM budget_reservation ORDER BY id DESC LIMIT 1')
    .get() as { status: string };
  assert.equal(reservation.status, 'released');
  const run = db
    .prepare('SELECT cost_status, cost_micro_usd, job_id FROM source_run ORDER BY started_at DESC LIMIT 1')
    .get() as { cost_status: string; cost_micro_usd: number; job_id: number };
  assert.equal(run.cost_status, 'settled');
  assert.equal(run.cost_micro_usd, 0);
  assert.ok(run.job_id > 0);
});
