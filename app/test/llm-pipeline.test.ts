import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { createFakeComposeLlm } from '../src/compose/fake.ts';
import { createFakeLlm } from '../src/select/fake.ts';
import type { Llm } from '../src/select/select.ts';
import { createFakeBriefLlm } from '../src/publish/brief.ts';
import { publishProposal } from '../src/publish/index.ts';
import type { PublishDeps } from '../src/publish/index.ts';
import type { ComposeProposal } from '../src/compose/types.ts';
import { PipelineLockedError, runPipeline } from '../src/worker/pipeline.ts';
import type { PipelineDeps } from '../src/worker/pipeline.ts';
import { createTempDb, seedSource } from './helpers.ts';
import { workerConfig } from './worker-helpers.ts';

/* ---------------------------------- dựng dữ liệu ---------------------------------- */

interface SeedInput {
  source: string;
  runId: string;
  runStarted: string;
  runFinished: string;
  entityId: string;
  entityName: string;
  recordId: string;
  title: string;
  text: string;
  publishedAt: string;
  eventId: string;
}

function seedRun(db: Db, input: SeedInput): void {
  seedSource(db, input.source);
  db.prepare(
    `INSERT OR IGNORE INTO source_run (id, source_id, started_at, finished_at)
     VALUES (?, ?, ?, ?)`,
  ).run(input.runId, input.source, input.runStarted, input.runFinished);
  db.prepare(
    `INSERT OR IGNORE INTO entity (id, kind, name, created_at, updated_at)
     VALUES (?, 'company', ?, ?, ?)`,
  ).run(input.entityId, input.entityName, input.runStarted, input.runStarted);
  db.prepare(
    `INSERT INTO source_record
       (record_id, source_id, external_id, content_version, content_hash, mapping_version,
        record_type, url, link_status, published_at, observed_at, expires_at, title, text, quote,
        org_name, metrics_json, attrs_json, is_latest, created_at, external_key, run_id)
     VALUES (?, ?, ?, 1, 'hash', 'test@1', 'job_post', ?, 'verified', ?, ?, ?, ?, ?, ?,
             ?, '{}', '{}', 1, ?, ?, ?)`,
  ).run(
    input.recordId,
    input.source,
    input.recordId,
    `https://example.test/${encodeURIComponent(input.recordId)}`,
    input.publishedAt,
    input.runFinished,
    '2026-12-31T00:00:00.000Z',
    input.title,
    input.text,
    input.text,
    input.entityName,
    input.runFinished,
    input.recordId,
    input.runId,
  );
  db.prepare(
    `INSERT INTO event
       (event_id, source_id, event_type, external_id, external_key, subject_entity_id,
        objects_json, fields_json, occurred_at, strength, extractor, extractor_version, created_at)
     VALUES (?, ?, 'hiring', ?, ?, ?, '[]', ?, ?, 2, 'test', '1', ?)`,
  ).run(
    input.eventId,
    input.source,
    input.eventId,
    input.eventId,
    input.entityId,
    JSON.stringify({ role: { value: 'Business Development Manager', origin: 'source' } }),
    input.publishedAt,
    input.runFinished,
  );
  db.prepare('INSERT INTO event_evidence (event_id, record_id) VALUES (?, ?)').run(
    input.eventId,
    input.recordId,
  );
}

function baseSeed(source: string, entityName: string, suffix = ''): SeedInput {
  return {
    source,
    runId: `${source}-run${suffix}`,
    runStarted: '2026-12-04T11:00:00.000Z',
    runFinished: '2026-12-04T12:00:00.000Z',
    entityId: `${source}-${entityName.toLowerCase().replace(/\s+/g, '-')}${suffix}`,
    entityName,
    recordId: `${source}:r${suffix || '1'}`,
    title: `${entityName} tuyển Business Development Manager cho mảng AI`,
    text: `${entityName} mở vị trí bán hàng cho mảng AI tại Việt Nam.`,
    publishedAt: '2026-12-03T02:00:00.000Z',
    eventId: `${source}:e${suffix || '1'}`,
  };
}

function pipelineDeps(
  cfg: ReturnType<typeof workerConfig>,
  now: Date,
  overrides: { selectLlm?: Llm; writerLlm?: Llm; replay?: boolean; closeIssueNow?: boolean } = {},
): PipelineDeps {
  return {
    selectLlm: overrides.selectLlm ?? createFakeLlm(),
    publish: {
      llm: overrides.writerLlm ?? createFakeComposeLlm(),
      auditorLlm: createFakeComposeLlm(),
      auditorModel: 'qwen-auditor',
      modelVersion: 'fake-compose',
      section: 'item',
      log: () => undefined,
    },
    brief: { llm: createFakeBriefLlm(), model: 'fake-publisher' },
    cfg,
    now,
    replay: overrides.replay === true,
    closeIssueNow: overrides.closeIssueNow === true,
    skipLock: true,
    log: () => undefined,
  };
}

function count(db: Db, table: string, where = ''): number {
  return (
    db.prepare(`SELECT COUNT(*) AS n FROM ${table}${where ? ` WHERE ${where}` : ''}`).get() as {
      n: number;
    }
  ).n;
}

function insertProposal(
  db: Db,
  input: {
    id: number;
    source: string;
    runId: string;
    recordId: string;
    entityId: string;
    entityName: string;
    status?: string;
    lastError?: string | null;
    deferCount?: number;
    pipelineRetryCount?: number;
  },
): void {
  db.prepare(
    `INSERT INTO selection_proposal
       (id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json, publish,
        reason, confidence, status, prompt_version, model_version, created_at,
        defer_count, pipeline_retry_count, last_error_json)
     VALUES (?, ?, ?, ?, ?, ?, 'event', '[]', 1, 'lý do', 0.8, ?, 'pv-1', 'fake', ?,
             ?, ?, ?)`,
  ).run(
    input.id,
    input.source,
    input.runId,
    JSON.stringify([input.recordId]),
    input.entityId,
    input.entityName,
    input.status ?? 'proposed',
    '2026-12-05T03:00:00.000Z',
    input.deferCount ?? 0,
    input.pipelineRetryCount ?? 0,
    input.lastError ?? null,
  );
}

/* ------------------------------------- test ------------------------------------- */

const NOW = new Date('2026-12-05T03:00:00.000Z');

test('pipeline: chạy trọn đường ống, chạy lại không nhân đôi thẻ', async (t) => {
  const { db } = createTempDb(t);
  seedRun(db, baseSeed('vnw', 'Acme AI'));
  const cfg = workerConfig();

  const first = await runPipeline(db, pipelineDeps(cfg, NOW));
  const stats = first.sources.find((source) => source.sourceId === 'vnw');
  assert.ok(stats);
  assert.equal(stats?.selected, 1, 'chọn được đề xuất từ lần chạy chưa chọn');
  assert.equal(stats?.published, 1, 'đăng được thẻ');
  assert.equal(count(db, 'card'), 1);
  const proposal = db
    .prepare('SELECT status, card_id FROM selection_proposal WHERE source_id = ?')
    .get('vnw') as { status: string; card_id: number | null };
  assert.equal(proposal.status, 'published');
  assert.ok(proposal.card_id);
  const keyPointsAtPublish = db
    .prepare('SELECT key_points_json FROM card WHERE id = ?')
    .get(proposal.card_id) as { key_points_json: string | null };
  assert.equal(
    JSON.parse(keyPointsAtPublish.key_points_json ?? '[]').length,
    3,
    'thẻ đăng xong đã có 3 ý chính',
  );

  // Thẻ cũ chưa có Ý chính: bước (c2) viết bù trong lượt pipeline sau.
  db.prepare(
    'UPDATE card SET key_points_json = NULL, key_points_model_version = NULL, key_points_written_at = NULL WHERE id = ?',
  ).run(proposal.card_id);
  const second = await runPipeline(db, pipelineDeps(cfg, NOW));
  const again = second.sources.find((source) => source.sourceId === 'vnw');
  assert.equal(again?.selected, 0, 'lần chạy sau không chọn lại lần chạy đã có lô ok');
  assert.equal(again?.published, 0, 'không đăng lại đề xuất đã đăng');
  assert.equal(count(db, 'card'), 1, 'không nhân đôi thẻ');
  assert.equal(second.keyPoints.cards, 1, 'bước (c2) xét thẻ vừa mất Ý chính');
  assert.equal(second.keyPoints.written, 1);
  const keyPointsBackfilled = db
    .prepare('SELECT key_points_json FROM card WHERE id = ?')
    .get(proposal.card_id) as { key_points_json: string | null };
  assert.equal(
    JSON.parse(keyPointsBackfilled.key_points_json ?? '[]').length,
    3,
    'lượt sau viết bù đủ 3 ý chính',
  );

  // Có Ý chính rồi thì lượt sau không gọi LLM cho khối này nữa.
  const third = await runPipeline(db, pipelineDeps(cfg, NOW));
  assert.equal(third.keyPoints.cards, 0);
});

test('pipeline: một nguồn lỗi không làm dừng nguồn khác', async (t) => {
  const { db } = createTempDb(t);
  seedRun(db, baseSeed('hn', 'Beta Corp'));
  seedRun(db, baseSeed('vnw', 'Acme AI'));
  const cfg = workerConfig();
  const base = createFakeLlm();
  const selectLlm: Llm = async (prompt) => {
    if (prompt.includes('Beta Corp')) throw new Error('LLM giả lỗi cho nguồn hn');
    return base(prompt);
  };

  const result = await runPipeline(db, pipelineDeps(cfg, NOW, { selectLlm }));
  const hn = result.sources.find((source) => source.sourceId === 'hn');
  const vnw = result.sources.find((source) => source.sourceId === 'vnw');
  assert.ok(hn && hn.errors.length > 0, 'nguồn lỗi phải được ghi lỗi riêng');
  assert.equal(hn?.selected, 0);
  assert.equal(vnw?.selected, 1);
  assert.equal(vnw?.published, 1, 'nguồn còn lại vẫn chạy hết đường ống');
  assert.equal(count(db, 'card'), 1);
});

test('pipeline --replay: tuổi tin tính theo lúc lần chạy nguồn kết thúc', async (t) => {
  const cfg = workerConfig();
  const replayNow = new Date('2026-12-08T03:00:00.000Z');
  const oldRun = baseSeed('vnw', 'Acme AI');
  oldRun.runStarted = '2026-11-18T00:00:00.000Z';
  oldRun.runFinished = '2026-11-18T01:00:00.000Z';
  // 3 ngày trước lúc lần chạy kết thúc, nhưng 23 ngày trước "hôm nay".
  oldRun.publishedAt = '2026-11-15T00:00:00.000Z';

  {
    const { db } = createTempDb(t);
    seedRun(db, oldRun);
    const result = await runPipeline(db, pipelineDeps(cfg, replayNow, { replay: true }));
    const stats = result.sources.find((source) => source.sourceId === 'vnw');
    assert.equal(stats?.published, 1, 'replay: tin cũ so với hôm nay vẫn đăng được');
    const card = db.prepare('SELECT published_at FROM card').get() as { published_at: string };
    assert.equal(card.published_at, oldRun.runFinished, 'thẻ giữ ngày của lần chạy nguồn');
    const action = db
      .prepare("SELECT decision_json FROM agent_action WHERE action = 'publish_replay'")
      .get() as { decision_json: string } | undefined;
    assert.ok(action, 'replay phải ghi dấu vết');
    const decision = JSON.parse(action.decision_json) as { replay?: boolean; as_of?: string };
    assert.equal(decision.replay, true);
    assert.equal(decision.as_of, oldRun.runFinished);
  }

  {
    const { db } = createTempDb(t);
    seedRun(db, oldRun);
    const result = await runPipeline(db, pipelineDeps(cfg, replayNow));
    const stats = result.sources.find((source) => source.sourceId === 'vnw');
    assert.equal(stats?.published, 0, 'không replay: tin 23 ngày tuổi bị hoãn');
    assert.equal(stats?.deferred.event_age, 1);
    assert.equal(count(db, 'card'), 0);
  }
});

test('sửa độ dài: prompt nêu trường, số ký tự và số phải cắt; viết lại đạt thì đăng', async (t) => {
  const { db } = createTempDb(t);
  seedRun(db, baseSeed('vnw', 'Acme AI'));
  const runId = 'vnw-run';
  insertProposal(db, {
    id: 1,
    source: 'vnw',
    runId,
    recordId: 'vnw:r1',
    entityId: 'vnw-acme-ai',
    entityName: 'Acme AI',
  });

  const longTitle = `Acme AI ${'A'.repeat(100)}`;
  const longSentenceWords = ['Acme', 'AI'];
  while (longSentenceWords.length < 57) longSentenceWords.push('mở');
  const longSentence = `${longSentenceWords.join(' ')}.`;
  const prompts: string[] = [];
  const fake = createFakeComposeLlm();
  const writer: Llm = async (prompt) => {
    prompts.push(prompt);
    if (prompts.length === 1) {
      return {
        text: JSON.stringify({
          tieu_de: {
            text: longTitle,
            value_refs: [{ record_id: 'r1', field: 'title' }],
            entity_refs: ['e1'],
            negated: false,
          },
          tom_tat: [
            {
              text: longSentence,
              value_refs: [{ record_id: 'r1', field: 'title' }],
              entity_refs: ['e1'],
              negated: false,
            },
          ],
          nhan_dinh: [
            {
              text: 'Acme AI mở vị trí bán hàng cho mảng AI tại Việt Nam.',
              value_refs: [{ record_id: 'r1', field: 'text' }],
              entity_refs: ['e1'],
              negated: false,
            },
          ],
        }),
        tokensIn: 10,
        tokensOut: 10,
      };
    }
    return fake(prompt);
  };

  const deps: PublishDeps = {
    llm: writer,
    auditorLlm: createFakeComposeLlm(),
    auditorModel: 'qwen-auditor',
    modelVersion: 'fake-compose',
    section: 'item',
    now: NOW,
  };
  const proposal: ComposeProposal = {
    id: 1,
    sourceId: 'vnw',
    runId,
    recordIds: ['vnw:r1'],
    entityId: 'vnw-acme-ai',
    entityName: 'Acme AI',
    lane: 'event',
    tags: [],
    reason: 'lý do',
  };

  const result = await publishProposal(db, proposal, deps);
  assert.equal(result.status, 'published', result.reason ?? '');
  assert.ok(prompts.length >= 2, 'phải có lượt sửa');
  const repairPrompt = prompts[1] as string;
  const cut = longTitle.length - 90;
  assert.match(repairPrompt, /Trường Tiêu đề \(tieu_de\)/u);
  assert.ok(repairPrompt.includes(`đang ${longTitle.length} ký tự`), 'nêu số ký tự hiện tại');
  assert.ok(repairPrompt.includes(`phải cắt ít nhất ${cut} ký tự`), 'nêu số ký tự phải cắt');
  assert.match(repairPrompt, /Câu ".*" dài 55 từ \(không kể tên riêng\), tối đa 50: phải bỏ ít nhất 5 từ/u);
});

test('thử lại một lần: lỗi length được thử lại đúng một lần, không thử lần ba', async (t) => {
  const { db } = createTempDb(t);
  const seed = baseSeed('vnw', 'Acme AI');
  seedRun(db, seed);
  insertProposal(db, {
    id: 1,
    source: 'vnw',
    runId: seed.runId,
    recordId: seed.recordId,
    entityId: seed.entityId,
    entityName: seed.entityName,
    status: 'compose_deferred',
    lastError: JSON.stringify({ reason: 'length', issues: [] }),
    deferCount: 1,
  });
  // Lần chạy đã có lô chọn ok: bỏ qua bước chọn, chỉ xét phần thử lại.
  db.prepare(
    `INSERT INTO select_batch (source_id, run_id, prompt_version, model_version, n_records,
                               tokens_in, tokens_out, status, error, created_at)
     VALUES ('vnw', ?, 'pv-1', 'fake', 1, 0, 0, 'ok', NULL, ?)`,
  ).run(seed.runId, NOW.toISOString());

  let calls = 0;
  const longTitle = `Acme AI ${'A'.repeat(100)}`;
  const alwaysLong: Llm = async () => {
    calls += 1;
    return {
      text: JSON.stringify({
        tieu_de: {
          text: longTitle,
          value_refs: [{ record_id: 'r1', field: 'title' }],
          entity_refs: ['e1'],
          negated: false,
        },
        tom_tat: [],
        nhan_dinh: [],
      }),
      tokensIn: 1,
      tokensOut: 1,
    };
  };
  const cfg = workerConfig();

  await runPipeline(db, pipelineDeps(cfg, NOW, { writerLlm: alwaysLong }));
  const afterFirst = calls;
  assert.ok(afterFirst > 0, 'lượt đầu phải thử lại đề xuất hoãn length');
  const row = db
    .prepare('SELECT status, pipeline_retry_count, defer_count FROM selection_proposal WHERE id = 1')
    .get() as { status: string; pipeline_retry_count: number; defer_count: number };
  assert.equal(row.status, 'compose_deferred');
  assert.equal(row.pipeline_retry_count, 1, 'đã dùng lượt thử lại duy nhất');
  assert.equal(row.defer_count, 2);

  await runPipeline(db, pipelineDeps(cfg, NOW, { writerLlm: alwaysLong }));
  assert.equal(calls, afterFirst, 'lần chạy thứ ba không được thử lại nữa');
  const again = db
    .prepare('SELECT pipeline_retry_count FROM selection_proposal WHERE id = 1')
    .get() as { pipeline_retry_count: number };
  assert.equal(again.pipeline_retry_count, 1);
});

test('thử lại một lần: đề xuất hoãn trong chính lượt này chỉ được thử ở lượt sau', async (t) => {
  const { db } = createTempDb(t);
  const seed = baseSeed('vnw', 'Acme AI');
  seedRun(db, seed);
  insertProposal(db, {
    id: 1,
    source: 'vnw',
    runId: seed.runId,
    recordId: seed.recordId,
    entityId: seed.entityId,
    entityName: seed.entityName,
  });
  db.prepare(
    `INSERT INTO select_batch (source_id, run_id, prompt_version, model_version, n_records,
                               tokens_in, tokens_out, status, error, created_at)
     VALUES ('vnw', ?, 'pv-1', 'fake', 1, 0, 0, 'ok', NULL, ?)`,
  ).run(seed.runId, NOW.toISOString());

  let calls = 0;
  const longTitle = `Acme AI ${'A'.repeat(100)}`;
  const alwaysLong: Llm = async () => {
    calls += 1;
    return {
      text: JSON.stringify({
        tieu_de: {
          text: longTitle,
          value_refs: [{ record_id: 'r1', field: 'title' }],
          entity_refs: ['e1'],
          negated: false,
        },
        tom_tat: [],
        nhan_dinh: [
          {
            text: 'Acme AI mở vị trí bán hàng cho mảng AI tại Việt Nam.',
            value_refs: [{ record_id: 'r1', field: 'text' }],
            entity_refs: ['e1'],
            negated: false,
          },
        ],
      }),
      tokensIn: 1,
      tokensOut: 1,
    };
  };
  const cfg = workerConfig();

  await runPipeline(db, pipelineDeps(cfg, NOW, { writerLlm: alwaysLong }));
  const afterPublish = calls;
  const first = db
    .prepare('SELECT status, pipeline_retry_count FROM selection_proposal WHERE id = 1')
    .get() as { status: string; pipeline_retry_count: number };
  assert.equal(first.status, 'compose_deferred');
  assert.equal(first.pipeline_retry_count, 0, 'lượt này chưa thử lại, để lượt sau');

  await runPipeline(db, pipelineDeps(cfg, NOW, { writerLlm: alwaysLong }));
  assert.ok(calls > afterPublish, 'lượt kế mới thử lại');
  const second = db
    .prepare('SELECT status, pipeline_retry_count FROM selection_proposal WHERE id = 1')
    .get() as { status: string; pipeline_retry_count: number };
  assert.equal(second.status, 'compose_deferred');
  assert.equal(second.pipeline_retry_count, 1, 'đã dùng lượt thử lại duy nhất');

  const afterRetry = calls;
  await runPipeline(db, pipelineDeps(cfg, NOW, { writerLlm: alwaysLong }));
  assert.equal(calls, afterRetry, 'không thử lại lần thứ ba');
});

test('thử lại một lần: lỗi event_age không bao giờ được thử lại', async (t) => {
  const { db } = createTempDb(t);
  const seed = baseSeed('vnw', 'Acme AI');
  seedRun(db, seed);
  insertProposal(db, {
    id: 1,
    source: 'vnw',
    runId: seed.runId,
    recordId: seed.recordId,
    entityId: seed.entityId,
    entityName: seed.entityName,
    status: 'compose_deferred',
    lastError: JSON.stringify({ reason: 'event_age', issues: [] }),
    deferCount: 1,
  });
  db.prepare(
    `INSERT INTO select_batch (source_id, run_id, prompt_version, model_version, n_records,
                               tokens_in, tokens_out, status, error, created_at)
     VALUES ('vnw', ?, 'pv-1', 'fake', 1, 0, 0, 'ok', NULL, ?)`,
  ).run(seed.runId, NOW.toISOString());

  let calls = 0;
  const writer: Llm = async (prompt) => {
    calls += 1;
    return createFakeComposeLlm()(prompt);
  };
  await runPipeline(db, pipelineDeps(workerConfig(), NOW, { writerLlm: writer }));
  assert.equal(calls, 0, 'event_age không được thử lại');
  const row = db
    .prepare('SELECT status, pipeline_retry_count FROM selection_proposal WHERE id = 1')
    .get() as { status: string; pipeline_retry_count: number };
  assert.equal(row.status, 'compose_deferred');
  assert.equal(row.pipeline_retry_count, 0);
});

test('khoá: pipeline thứ hai bị từ chối khi pipeline đầu còn chạy', async (t) => {
  const { db } = createTempDb(t);
  seedRun(db, baseSeed('vnw', 'Acme AI'));
  const cfg = workerConfig();
  let releaseGate: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    releaseGate = resolve;
  });
  let entered = false;
  const base = createFakeLlm();
  const blockingSelect: Llm = async (prompt) => {
    if (!entered) {
      entered = true;
      await gate;
    }
    return base(prompt);
  };

  const first = runPipeline(db, {
    ...pipelineDeps(cfg, NOW, { selectLlm: blockingSelect }),
    skipLock: false,
    workerId: 'worker-main',
  });
  while (!entered) await new Promise((resolve) => setImmediate(resolve));

  await assert.rejects(
    () =>
      runPipeline(db, {
        ...pipelineDeps(cfg, NOW),
        skipLock: false,
        workerId: 'worker-main',
      }),
    (error: unknown) =>
      error instanceof PipelineLockedError && error.message.includes('khoá'),
  );

  releaseGate();
  const result = await first;
  assert.equal(result.sources[0]?.published, 1);
  assert.equal(count(db, 'worker_heartbeat'), 0, 'nhả khoá sau khi xong');
});

test('hoãn vì hết ngân sách: lần chạy sau viết lại, không tốn lượt thử lại', async (t) => {
  const { db } = createTempDb(t);
  const seed = baseSeed('vnw', 'Acme AI');
  seedRun(db, seed);
  insertProposal(db, {
    id: 1,
    source: 'vnw',
    runId: seed.runId,
    recordId: seed.recordId,
    entityId: seed.entityId,
    entityName: seed.entityName,
    status: 'compose_deferred',
    lastError: JSON.stringify({ reason: 'budget', issues: [] }),
    deferCount: 1,
  });
  db.prepare(
    `INSERT INTO select_batch (source_id, run_id, prompt_version, model_version, n_records,
                               tokens_in, tokens_out, status, error, created_at)
     VALUES ('vnw', ?, 'pv-1', 'fake', 1, 0, 0, 'ok', NULL, ?)`,
  ).run(seed.runId, NOW.toISOString());

  let calls = 0;
  const counting: Llm = async () => {
    calls += 1;
    return { text: 'không phải JSON', tokensIn: 1, tokensOut: 1 };
  };
  await runPipeline(db, pipelineDeps(workerConfig(), NOW, { writerLlm: counting }));
  assert.ok(calls > 0, 'đề xuất hoãn vì ngân sách phải được viết lại');
  const row = db
    .prepare('SELECT pipeline_retry_count FROM selection_proposal WHERE id = 1')
    .get() as { pipeline_retry_count: number };
  assert.equal(row.pipeline_retry_count, 0, 'không tốn lượt thử lại của lỗi nội dung');
});
