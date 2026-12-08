import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { createFakeComposeLlm } from '../src/compose/fake.ts';
import { publishProposal, publishProposals } from '../src/publish/index.ts';
import type { PublishDeps } from '../src/publish/index.ts';
import { loadPipeline } from '../src/publish/story.ts';
import type { PipelineConfigs } from '../src/publish/story.ts';
import type { ComposeProposal } from '../src/compose/types.ts';
import type { Llm } from '../src/select/select.ts';
import { createTempDb, seedSource } from './helpers.ts';

const T0 = new Date('2026-12-05T03:00:00.000Z');
const SOURCE = 'vnw';
const RUN = 'vnw-20261205T0300';
const ENTITY = 'acme-ai';

const PIPELINE_URL = pathToFileURL(
  new URL('../../scripts/lib/pipeline.mjs', import.meta.url).pathname,
).href;

function insertRun(db: Db): void {
  seedSource(db, SOURCE);
  db.prepare('INSERT INTO source_run (id, source_id, started_at) VALUES (?, ?, ?)').run(
    RUN,
    SOURCE,
    '2026-12-05T02:00:00.000Z',
  );
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at)
     VALUES (?, 'company', 'Acme AI', ?, ?)`,
  ).run(ENTITY, T0.toISOString(), T0.toISOString());
}

interface RecordFixture {
  id: string;
  title: string;
  text: string;
  quote: string;
  url?: string | null;
  publishedAt?: string;
  expiresAt?: string | null;
}

function insertRecord(db: Db, item: RecordFixture): void {
  const publishedAt = item.publishedAt ?? '2026-12-04T02:00:00.000Z';
  db.prepare(
    `INSERT INTO source_record
       (record_id, source_id, external_id, content_version, content_hash, mapping_version,
        record_type, url, link_status, published_at, observed_at, expires_at, title, text, quote,
        org_name, metrics_json, attrs_json, is_latest, created_at, external_key, run_id)
     VALUES (?, ?, ?, 1, 'hash', 'vnw@test', 'job_post', ?, 'verified', ?, ?, ?, ?, ?, ?,
             'Acme AI', '{}', '{}', 1, ?, ?, ?)`,
  ).run(
    item.id,
    SOURCE,
    item.id.split(':')[1] ?? item.id,
    item.url === undefined ? 'https://www.vietnamworks.com/job-acme' : item.url,
    publishedAt,
    '2026-12-05T02:00:00.000Z',
    item.expiresAt === undefined ? '2026-12-20T16:59:59.000Z' : item.expiresAt,
    item.title,
    item.text,
    item.quote,
    publishedAt,
    item.id,
    RUN,
  );
}

function insertEvent(
  db: Db,
  input: {
    eventId: string;
    occurredAt: string;
    records: string[];
    role: string;
    strength?: number;
  },
): void {
  db.prepare(
    `INSERT INTO event
       (event_id, source_id, event_type, external_id, external_key, subject_entity_id,
        objects_json, fields_json, occurred_at, strength, extractor, extractor_version, created_at)
     VALUES (?, ?, 'hiring', ?, ?, ?, '[]', ?, ?, ?, 'test', '1', ?)`,
  ).run(
    input.eventId,
    SOURCE,
    input.eventId,
    input.eventId,
    ENTITY,
    JSON.stringify({ role: { value: input.role, origin: 'source' } }),
    input.occurredAt,
    input.strength ?? 2,
    T0.toISOString(),
  );
  const stmt = db.prepare('INSERT INTO event_evidence (event_id, record_id) VALUES (?, ?)');
  for (const recordId of input.records) stmt.run(input.eventId, recordId);
}

function insertProposal(
  db: Db,
  id: number,
  recordIds: string[],
  entityId = ENTITY,
): void {
  db.prepare(
    `INSERT INTO selection_proposal
       (id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json, publish,
        reason, confidence, status, prompt_version, model_version, created_at)
     VALUES (?, ?, ?, ?, ?, 'Acme AI', 'event', '["tuyen-dung"]', 1, 'lý do', 0.8,
             'proposed', 'pv-1', 'fake', ?)`,
  ).run(id, SOURCE, RUN, JSON.stringify(recordIds), entityId, T0.toISOString());
}

function proposalOf(id: number, recordIds: string[]): ComposeProposal {
  return {
    id,
    sourceId: SOURCE,
    runId: RUN,
    recordIds,
    entityId: ENTITY,
    entityName: 'Acme AI',
    lane: 'event',
    tags: ['tuyen-dung'],
    reason: 'lý do',
  };
}

async function deps(overrides: Partial<PublishDeps> = {}): Promise<PublishDeps> {
  return {
    llm: createFakeComposeLlm(),
    auditorLlm: createFakeComposeLlm(),
    auditorModel: 'qwen-auditor',
    modelVersion: 'fake-compose',
    now: T0,
    section: 'item',
    ...overrides,
  };
}

function pipelineConfigsWith(feed: Record<string, unknown>): PipelineConfigs {
  return { ...baseConfigs, feed: { ...baseConfigs.feed, ...feed } };
}

let baseConfigs: PipelineConfigs;

test.before(async () => {
  const pipeline = await loadPipeline();
  baseConfigs = pipeline.loadConfigs();
});

function count(db: Db, table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
}

function cardRow(db: Db, id: number): Record<string, unknown> {
  return db.prepare('SELECT * FROM card WHERE id = ?').get(id) as Record<string, unknown>;
}

// ===== 1. đề xuất proposed → thẻ đã đăng, chữ llm, có chỉ mục =====

test('publish: đề xuất proposed thành thẻ text_origin=llm và được đánh chỉ mục', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, {
    id: 'vnw:r1',
    title: 'Business Development Manager - AI Solutions',
    text: 'You will be one of the first sales hires in our AI business.',
    quote: 'You will be one of the first sales hires in our AI business.',
  });
  insertEvent(db, {
    eventId: 'vnw:e1',
    occurredAt: '2026-12-04T02:00:00.000Z',
    records: ['vnw:r1'],
    role: 'Business Development Manager',
  });
  insertProposal(db, 1, ['vnw:r1']);

  const result = await publishProposal(db, proposalOf(1, ['vnw:r1']), await deps());
  assert.equal(result.status, 'published', result.reason ?? '');
  const card = cardRow(db, result.cardId as number);
  assert.equal(card.text_origin, 'llm');
  assert.equal(card.selected_by, 'llm');
  assert.equal(card.status, 'published');
  assert.equal(card.headline_vi, 'Tin mới về Acme AI');
  assert.ok(String(card.body_vi).length > 0);
  assert.ok(String(card.card_version).length > 0);

  const proposal = db
    .prepare('SELECT status, card_id, publish_error FROM selection_proposal WHERE id = 1')
    .get() as { status: string; card_id: number | null; publish_error: string | null };
  assert.equal(proposal.status, 'published');
  assert.equal(proposal.card_id, result.cardId);
  assert.equal(proposal.publish_error, null);

  assert.ok(db.prepare('SELECT 1 FROM story WHERE story_id = ?').get(result.storyId));
  const indexed = db
    .prepare('SELECT rowid FROM fts_card_vi WHERE rowid = ?')
    .get(result.cardId as number);
  assert.ok(indexed, 'thẻ đăng xong phải có dòng chỉ mục tìm kiếm');
});

// ===== 2. hai đề xuất cùng chuyện → một thẻ =====

test('publish: hai đề xuất cùng chuyện (khác nguồn bản ghi) thành một thẻ', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, {
    id: 'vnw:r1',
    title: 'Acme AI tuyển Business Development Manager',
    text: 'Acme AI mở vị trí bán hàng cho mảng AI.',
    quote: 'Acme AI mở vị trí bán hàng cho mảng AI.',
  });
  insertRecord(db, {
    id: 'vnw:r2',
    title: 'Acme AI tuyển Business Development Manager',
    text: 'Acme AI mở vị trí bán hàng cho mảng AI.',
    quote: 'Acme AI mở vị trí bán hàng cho mảng AI.',
  });
  insertEvent(db, {
    eventId: 'vnw:e1',
    occurredAt: '2026-12-04T02:00:00.000Z',
    records: ['vnw:r1', 'vnw:r2'],
    role: 'Business Development Manager',
  });
  insertProposal(db, 1, ['vnw:r1']);
  insertProposal(db, 2, ['vnw:r2']);

  // Đếm lời gọi LLM: đề xuất bị gộp trùng không được tốn token viết/kiểm chéo.
  const base = await deps();
  let calls = 0;
  const counted: typeof base.llm = (prompt, options) => {
    calls += 1;
    return base.llm(prompt, options);
  };
  const summary = await publishProposals(
    db,
    [proposalOf(1, ['vnw:r1']), proposalOf(2, ['vnw:r2'])],
    { ...base, llm: counted, auditorLlm: counted },
  );
  assert.equal(summary.published, 1);
  assert.equal(summary.deduped, 1);
  const callsForOne = calls;
  assert.ok(callsForOne > 0);
  const second = await publishProposal(db, proposalOf(2, ['vnw:r2']), { ...base, llm: counted, auditorLlm: counted });
  assert.equal(second.status, 'deduped');
  assert.equal(calls, callsForOne, 'đề xuất gộp trùng không gọi LLM');
  assert.equal(second.tokensIn + second.tokensOut, 0);
  assert.equal(count(db, 'card'), 1, 'cùng câu chuyện chỉ một thẻ');

  const card = db.prepare('SELECT id, record_ids_json FROM card').get() as {
    id: number;
    record_ids_json: string;
  };
  const ids = JSON.parse(card.record_ids_json) as string[];
  assert.deepEqual([...ids].sort(), ['vnw:r1', 'vnw:r2'], 'bản ghi của cả hai nguồn vào cùng thẻ');
  const rows = db
    .prepare('SELECT id, status, card_id FROM selection_proposal ORDER BY id')
    .all() as { id: number; status: string; card_id: number | null }[];
  assert.deepEqual(rows.map((row) => row.status), ['published', 'published']);
  assert.deepEqual(rows.map((row) => row.card_id), [card.id, card.id]);
});

// ===== 3. hai chuỗi sự kiện khác nhau, cùng tuần → hai thẻ =====

test('publish: hai chuỗi sự kiện khác nhau của cùng thực thể trong cùng tuần thành hai thẻ', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, {
    id: 'vnw:r1',
    title: 'Tuyển Giám đốc kỹ thuật cho phòng AI',
    text: 'Vị trí lãnh đạo kỹ thuật tại văn phòng Hà Nội.',
    quote: 'Vị trí lãnh đạo kỹ thuật tại văn phòng Hà Nội.',
  });
  insertRecord(db, {
    id: 'vnw:r2',
    title: 'Tuyển nhân viên chăm sóc khách hàng',
    text: 'Công việc trực tổng đài và xử lý khiếu nại tại Đà Nẵng.',
    quote: 'Công việc trực tổng đài và xử lý khiếu nại tại Đà Nẵng.',
  });
  // Hai sự kiện trong cùng tuần ISO, cách nhau 4 ngày → cửa sổ 1 ngày tách hai chuỗi.
  insertEvent(db, {
    eventId: 'vnw:e1',
    occurredAt: '2026-12-01T03:00:00.000Z',
    records: ['vnw:r1'],
    role: 'Giám đốc kỹ thuật',
  });
  insertEvent(db, {
    eventId: 'vnw:e2',
    occurredAt: '2026-12-05T03:00:00.000Z',
    records: ['vnw:r2'],
    role: 'Nhân viên chăm sóc khách hàng',
  });
  insertProposal(db, 1, ['vnw:r1']);
  insertProposal(db, 2, ['vnw:r2']);

  const summary = await publishProposals(
    db,
    [proposalOf(1, ['vnw:r1']), proposalOf(2, ['vnw:r2'])],
    await deps({
      pipelineConfigs: pipelineConfigsWith({ story_window_days: 1 }),
      similarityOf: () => 0,
    }),
  );
  assert.equal(summary.published, 2, JSON.stringify(summary.results));
  assert.equal(count(db, 'card'), 2);
  const ids = db.prepare('SELECT story_id FROM card ORDER BY id').all() as { story_id: string }[];
  assert.equal(new Set(ids.map((row) => row.story_id)).size, 2, 'hai chuỗi phải có hai story_id');
});

// ===== 4. bộ viết hoãn → không có thẻ =====

test('publish: bộ viết hoãn thì không có thẻ, giữ trạng thái compose_deferred', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, {
    id: 'vnw:r1',
    title: 'Business Development Manager - AI Solutions',
    text: 'You will be one of the first sales hires in our AI business.',
    quote: 'You will be one of the first sales hires in our AI business.',
  });
  insertEvent(db, {
    eventId: 'vnw:e1',
    occurredAt: '2026-12-04T02:00:00.000Z',
    records: ['vnw:r1'],
    role: 'Business Development Manager',
  });
  insertProposal(db, 1, ['vnw:r1']);

  const badLlm: Llm = async () => ({ text: '{"tieu_de":{"text":"x"}}', tokensIn: 10, tokensOut: 5 });
  const result = await publishProposal(
    db,
    proposalOf(1, ['vnw:r1']),
    await deps({ llm: badLlm, auditorLlm: badLlm }),
  );
  assert.equal(result.status, 'compose_deferred');
  assert.equal(count(db, 'card'), 0);
  const row = db
    .prepare('SELECT status FROM selection_proposal WHERE id = 1')
    .get() as { status: string };
  assert.equal(row.status, 'compose_deferred');
});

// ===== 5. trượt bộ kiểm thẻ → publish_failed kèm lý do =====

test('publish: trượt bộ kiểm thẻ thì publish_failed kèm lý do, không có thẻ', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  // Bản ghi không có link: bộ kiểm thẻ bắt "thiếu link".
  insertRecord(db, {
    id: 'vnw:r1',
    title: 'Business Development Manager - AI Solutions',
    text: 'You will be one of the first sales hires in our AI business.',
    quote: 'You will be one of the first sales hires in our AI business.',
    url: null,
  });
  insertEvent(db, {
    eventId: 'vnw:e1',
    occurredAt: '2026-12-04T02:00:00.000Z',
    records: ['vnw:r1'],
    role: 'Business Development Manager',
  });
  insertProposal(db, 1, ['vnw:r1']);

  const result = await publishProposal(db, proposalOf(1, ['vnw:r1']), await deps());
  assert.equal(result.status, 'publish_failed');
  assert.match(String(result.reason), /thiếu link/);
  assert.equal(count(db, 'card'), 0);
  const row = db
    .prepare('SELECT status, publish_error FROM selection_proposal WHERE id = 1')
    .get() as { status: string; publish_error: string | null };
  assert.equal(row.status, 'publish_failed');
  assert.match(String(row.publish_error), /thiếu link/);
});

// ===== 6. chữ thẻ đã đăng bất biến khi đăng thẻ mới =====

test('publish: đăng thẻ mới không đổi chữ thẻ cũ, card_eval theo card_version không mồ côi', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, {
    id: 'vnw:r1',
    title: 'Business Development Manager - AI Solutions',
    text: 'You will be one of the first sales hires in our AI business.',
    quote: 'You will be one of the first sales hires in our AI business.',
  });
  insertRecord(db, {
    id: 'vnw:r2',
    title: 'Tuyển nhân viên chăm sóc khách hàng',
    text: 'Công việc trực tổng đài và xử lý khiếu nại tại Đà Nẵng.',
    quote: 'Công việc trực tổng đài và xử lý khiếu nại tại Đà Nẵng.',
  });
  insertEvent(db, {
    eventId: 'vnw:e1',
    occurredAt: '2026-12-04T02:00:00.000Z',
    records: ['vnw:r1'],
    role: 'Business Development Manager',
  });
  insertEvent(db, {
    eventId: 'vnw:e2',
    occurredAt: '2026-12-05T03:00:00.000Z',
    records: ['vnw:r2'],
    role: 'Nhân viên chăm sóc khách hàng',
  });
  insertProposal(db, 1, ['vnw:r1']);
  insertProposal(db, 2, ['vnw:r2']);

  const first = await publishProposal(db, proposalOf(1, ['vnw:r1']), await deps());
  assert.equal(first.status, 'published', first.reason ?? '');
  const before = cardRow(db, first.cardId as number);
  db.prepare(
    `INSERT INTO card_eval (entity_id, card_version, prompt_version, model_version,
       factual, why_ok, vn_fit_ok, rater, created_at)
     VALUES (?, ?, 'pv-1', 'fake', 1, 1, 1, 'cpO', ?)`,
  ).run(ENTITY, String(before.card_version), T0.toISOString());

  // Thẻ thứ hai (chuyện khác) đăng bằng chữ khác: không được đụng thẻ đầu.
  const second = await publishProposal(
    db,
    proposalOf(2, ['vnw:r2']),
    await deps({ similarityOf: () => 0 }),
  );
  assert.equal(second.status, 'published', second.reason ?? '');
  const after = cardRow(db, first.cardId as number);
  assert.equal(after.headline_vi, before.headline_vi);
  assert.equal(after.body_vi, before.body_vi);
  assert.equal(after.consequence_vi, before.consequence_vi);
  assert.equal(after.card_version, before.card_version);
  assert.ok(
    db
      .prepare('SELECT 1 FROM card_eval WHERE entity_id = ? AND card_version = ?')
      .get(ENTITY, String(before.card_version)),
    'card_eval theo card_version cũ vẫn còn',
  );
  assert.equal(count(db, 'card'), 2);
});

// ===== 7. voiceLint không cắt số/viết tắt, vẫn bắt câu dài =====

test('voiceLint: "1.000.000", "TP.HCM" không bị cắt; câu 60 từ bị bắt', async () => {
  const pipeline = (await import(PIPELINE_URL)) as {
    voiceLint: (text: string, cfg: unknown, opts?: { maxWords?: boolean }) => string[];
  };
  const cfg = JSON.parse(readFileSync(join(process.cwd(), '..', 'config', 'voice_lint.json'), 'utf8')) as unknown;
  assert.deepEqual(pipeline.voiceLint('Giá gói dịch vụ là 1.000.000 đồng.', cfg), []);
  assert.deepEqual(pipeline.voiceLint('Trụ sở đặt tại TP.HCM.', cfg), []);
  const long = `${Array.from({ length: 60 }, (_, index) => `từ${index + 1}`).join(' ')}.`;
  const issues = pipeline.voiceLint(long, cfg);
  assert.ok(issues.length >= 1, 'câu 60 từ phải bị bắt');
  assert.ok(issues.some((issue) => issue.includes('50')), issues.join('; '));
});
