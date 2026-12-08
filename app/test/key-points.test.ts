import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { applyComposedText, composeCard } from '../src/compose/index.ts';
import { checkKeyPoints, listCardsMissingKeyPoints, loadCardKeyPointInput, loadCardKeyPointRecords, storeCardKeyPoints, writeCardKeyPoints } from '../src/compose/key-points.ts';
import { readKeyPoints } from '../src/compose/parse.ts';
import { createFakeComposeLlm, fakeVerifierText, isVerifierPrompt } from '../src/compose/fake.ts';
import { loadContentConfig } from '../src/compose/templates.ts';
import { buildVerifierPrompt, validateVerdicts } from '../src/compose/verifier.ts';
import type {
  ComposeCheckContext,
  ComposeIssue,
  ComposeOutput,
  ComposeProposal,
  ComposeRecord,
  Sentence,
} from '../src/compose/types.ts';
import type { Llm } from '../src/select/select.ts';
import { createTempDb, seedSource } from './helpers.ts';

const T0 = new Date('2026-12-05T03:00:00.000Z');
const SOURCE = 'vnw';
const RUN = 'vnw-20261205T0300';
const RECORD_ID = 'vnw:2127650:1:vnw@2026-12-01';
const ENTITY = 'Silkwires Digital Agency';

function insertRun(db: Db): void {
  seedSource(db, SOURCE);
  db.prepare('INSERT INTO source_run (id, source_id, started_at) VALUES (?, ?, ?)').run(
    RUN,
    SOURCE,
    T0.toISOString(),
  );
}

function insertRecord(db: Db): void {
  const observedAt = '2026-12-05T02:00:00.000Z';
  db.prepare(
    `INSERT INTO source_record
       (record_id, source_id, external_id, content_version, content_hash, mapping_version,
        record_type, url, link_status, published_at, observed_at, title, text, quote, org_name,
        metrics_json, attrs_json, is_latest, created_at, external_key, run_id)
     VALUES (?, ?, ?, 1, 'hash', 'vnw@test', 'job_post', ?, 'verified', ?, ?, ?, ?, ?, ?,
             '{}', '{}', 1, ?, ?, ?)`,
  ).run(
    RECORD_ID,
    SOURCE,
    '2127650',
    'https://www.vietnamworks.com/job-2127650-jv',
    '2026-12-04T02:00:00.000Z',
    observedAt,
    'Business Development Manager - AI Solutions for Businesses',
    'The role: You will be one of the first sales hires in our AI business. Your mission is to acquire and sign new clients.',
    'You will be one of the first sales hires in our AI business.',
    ENTITY,
    observedAt,
    RECORD_ID,
    RUN,
  );
}

function insertProposal(db: Db): void {
  db.prepare(
    `INSERT INTO selection_proposal
       (id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json, publish,
        reason, confidence, status, prompt_version, model_version, created_at)
     VALUES (1, ?, ?, ?, NULL, ?, 'event', '[]', 1, 'lý do', 0.8,
             'proposed', 'pv-1', 'fake', ?)`,
  ).run(SOURCE, RUN, JSON.stringify([RECORD_ID]), ENTITY, T0.toISOString());
}

function insertCard(db: Db, id = 1): void {
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at)
     VALUES ('e-silk', 'company', ?, ?, ?)`,
  ).run(ENTITY, T0.toISOString(), T0.toISOString());
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, status, first_at, last_at, n_events,
                        computed_at)
     VALUES ('story:silk:2026-W49', '2026-W49', 7, 'new', ?, ?, 1, ?)`,
  ).run(T0.toISOString(), T0.toISOString(), T0.toISOString());
  db.prepare(
    `INSERT INTO card
       (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
        tags_json, score, card_version, selected_by, status, published_at, created_at, updated_at)
     VALUES (?, 'e-silk', 'story:silk:2026-W49', 'Silkwires tuyển người bán cho mảng AI', NULL, NULL,
             ?, 'event', '[]', 1, 'v0', 'llm', 'published', ?, ?, ?)`,
  ).run(id, JSON.stringify([RECORD_ID]), T0.toISOString(), T0.toISOString(), T0.toISOString());
}

function recordOf(overrides: Partial<ComposeRecord> = {}): ComposeRecord {
  return {
    recordId: RECORD_ID,
    sourceId: SOURCE,
    externalId: '2127650',
    title: 'Business Development Manager - AI Solutions for Businesses',
    text: 'The role: You will be one of the first sales hires in our AI business. Your mission is to acquire and sign new clients.',
    quote: 'You will be one of the first sales hires in our AI business.',
    orgName: ENTITY,
    url: 'https://www.vietnamworks.com/job-2127650-jv',
    publishedAt: '2026-12-04T02:00:00.000Z',
    observedAt: '2026-12-05T02:00:00.000Z',
    eventTypes: ['hiring'],
    ...overrides,
  };
}

function proposalOf(): ComposeProposal {
  return {
    id: null,
    sourceId: SOURCE,
    runId: RUN,
    recordIds: [RECORD_ID],
    entityId: null,
    entityName: ENTITY,
    lane: 'event',
    tags: [],
    reason: 'lý do',
  };
}

function sentence(text: string, field = 'title'): Sentence {
  return {
    text,
    valueRefs: [{ recordId: 'r1', field }],
    entityRefs: [],
    negated: false,
  };
}

function itemOutput(bullets: Sentence[]): ComposeOutput {
  return {
    tieuDe: sentence('Silkwires tuyển người bán đầu tiên cho mảng AI'),
    tomTat: [sentence('Agency này cần người bán đầu tiên cho mảng giải pháp AI.')],
    nhanDinh: [sentence('Đội làm sản phẩm AI nên xem cách agency này xây kênh bán.', 'text')],
    yChinh: bullets,
  };
}

function checkContext(bullets: Sentence[]): ComposeCheckContext {
  const files = loadContentConfig();
  const template = files.templates.find((item) => item.section === 'item');
  assert.ok(template);
  return {
    raw: null,
    output: itemOutput(bullets),
    shapeIssues: [],
    template,
    records: [recordOf()],
    proposal: proposalOf(),
    shortIds: new Map([[RECORD_ID, 'r1']]),
    now: T0,
    eventAgeAsOf: null,
    genericNames: files.genericNames,
    maxEventAgeDays: 14,
  };
}

function writerOf(output: string): { llm: Llm; calls: () => number } {
  let calls = 0;
  const llm: Llm = async (prompt: string) => {
    if (isVerifierPrompt(prompt)) {
      return { text: fakeVerifierText(prompt), tokensIn: 100, tokensOut: 50 };
    }
    calls += 1;
    return { text: output, tokensIn: 100, tokensOut: 50 };
  };
  return { llm, calls: () => calls };
}

/* ----------------------------------- test ----------------------------------- */

test('016: bảng card có cột Ý chính và mặc định chưa viết', (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db);
  insertCard(db);
  const columns = (db.prepare('PRAGMA table_info(card)').all() as { name: string }[]).map(
    (row) => row.name,
  );
  assert.ok(columns.includes('key_points_json'));
  assert.ok(columns.includes('key_points_model_version'));
  assert.ok(columns.includes('key_points_written_at'));
  assert.ok(columns.includes('key_points_attempts'));
  const row = db
    .prepare('SELECT key_points_json, key_points_attempts FROM card WHERE id = 1')
    .get() as { key_points_json: string | null; key_points_attempts: number };
  assert.equal(row.key_points_json, null);
  assert.equal(row.key_points_attempts, 0);
});

test('đọc y_chinh: câu hỏng chỉ bị bỏ, mọi lỗi là cảnh báo không chặn', () => {
  const issues: ComposeIssue[] = [];
  const bullets = readKeyPoints(
    [
      { text: 'Agency mở vị trí bán hàng cho mảng AI.', value_refs: [{ record_id: 'r1', field: 'text' }], entity_refs: [] },
      { text: '   ', value_refs: [], entity_refs: [] },
      'không phải object',
      { text: 'Câu có mã lạ.', value_refs: [{ record_id: 'r9', field: 'text' }], entity_refs: [] },
    ],
    new Map([[RECORD_ID, 'r1']]),
    issues,
  );
  assert.equal(bullets.length, 2, 'bỏ câu rỗng và câu không phải object');
  assert.ok(issues.length > 0);
  assert.ok(issues.every((issue) => issue.warning === true), 'lỗi Ý chính không bao giờ chặn thẻ');
  assert.ok(issues.some((issue) => issue.message.includes('r9')));
});

test('kiểm máy từng ý: ý có số không có nguồn bị bỏ, ý sạch vẫn qua', () => {
  const good = sentence('Agency này mở vị trí bán hàng cho mảng giải pháp AI.', 'text');
  const bad = sentence('Agency này đã ký 500 khách hàng mới.', 'text');
  const checked = checkKeyPoints(checkContext([good, bad]), [good, bad]);
  assert.equal(checked.passing.length, 1);
  assert.equal(checked.passing[0]?.text, good.text);
  assert.ok(checked.issues.some((issue) => issue.warning === true && issue.message.includes('500')));
  assert.ok(checked.issues.every((issue) => issue.warning === true));
});

test('kiểm chéo: ý unsupported bị bỏ, không chặn thẻ', () => {
  const files = loadContentConfig();
  const verifierTemplate = files.templates.find((item) => item.section === 'verifier');
  assert.ok(verifierTemplate);
  const good = sentence('Agency này mở vị trí bán hàng cho mảng giải pháp AI.', 'text');
  const bad = sentence('Agency này đang mở rộng sang thị trường mới.', 'text');
  const prompt = buildVerifierPrompt({
    template: verifierTemplate,
    records: [recordOf()],
    output: itemOutput([good, bad]),
    shortIds: new Map([[RECORD_ID, 'r1']]),
  });
  const text = 'The role: You will be one of the first sales hires in our AI business.';
  const start = text.indexOf('first sales hires');
  const raw = {
    verdicts: [
      {
        index: 2,
        record_id: 'r1',
        field: 'text',
        start,
        end: start + 'first sales hires'.length,
        evidence: 'first sales hires',
        verdict: 'supported',
      },
      {
        index: 3,
        record_id: 'r1',
        field: 'text',
        start: 0,
        end: 8,
        evidence: 'The role',
        verdict: 'unsupported',
      },
    ],
  };
  const result = validateVerdicts(raw, prompt, files.genericNames, ENTITY);
  assert.equal(result.infra, false);
  assert.equal(result.keyPointVerdicts.length, 1);
  assert.equal(result.keyPointVerdicts[0]?.index, 2);
  assert.ok(result.issues.some((issue) => issue.warning === true && issue.message.includes('unsupported')));
  assert.ok(result.issues.filter((issue) => issue.warning !== true).length === 0);
});

test('compose: ý hỏng bị bỏ, thẻ vẫn đăng và ghi key_points_json', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db);
  insertProposal(db);
  insertCard(db);
  const good = 'Agency này mở vị trí bán hàng cho mảng giải pháp AI.';
  const raw = JSON.stringify({
    tieu_de: {
      text: 'Silkwires tuyển người bán đầu tiên cho mảng AI',
      value_refs: [{ record_id: 'r1', field: 'title' }],
      entity_refs: ['e1'],
      negated: false,
    },
    tom_tat: [
      {
        text: 'Agency này cần người bán đầu tiên cho mảng giải pháp AI.',
        value_refs: [{ record_id: 'r1', field: 'text' }],
        entity_refs: ['e1'],
        negated: false,
      },
    ],
    nhan_dinh: [
      {
        text: 'Đội làm sản phẩm AI nên xem cách agency này xây kênh bán.',
        value_refs: [{ record_id: 'r1', field: 'text' }],
        entity_refs: ['e1'],
        negated: false,
      },
    ],
    y_chinh: [
      { text: good, value_refs: [{ record_id: 'r1', field: 'text' }], entity_refs: ['e1'], negated: false },
      {
        text: 'Agency này đã ký 500 khách hàng mới.',
        value_refs: [{ record_id: 'r1', field: 'text' }],
        entity_refs: ['e1'],
        negated: false,
      },
    ],
  });
  const writer = writerOf(raw);
  const result = await composeCard(db, proposalOf(), {
    llm: writer.llm,
    auditorLlm: createFakeComposeLlm(),
    auditorModel: 'qwen-auditor',
    now: T0,
    modelVersion: 'fake-compose',
    section: 'item',
  });
  assert.equal(result.status, 'published-ready', result.status === 'deferred' ? result.reason ?? '' : '');
  if (result.status !== 'published-ready') return;
  assert.equal(result.keyPoints.length, 1, 'chỉ ý đạt kiểm được giữ');
  assert.equal(result.keyPoints[0]?.text, good);
  assert.ok((result.keyPoints[0]?.spans.length ?? 0) > 0);
  assert.ok(result.keyPoints[0]?.spans.every((span) => span.recordId === RECORD_ID));
  assert.equal(writer.calls(), 1, 'một ý hỏng không làm phải viết lại thẻ');

  applyComposedText(db, 1, result, { now: T0 });
  const row = db
    .prepare(
      'SELECT key_points_json, key_points_model_version, key_points_written_at, key_points_attempts FROM card WHERE id = 1',
    )
    .get() as {
    key_points_json: string;
    key_points_model_version: string;
    key_points_written_at: string;
    key_points_attempts: number;
  };
  const stored = JSON.parse(row.key_points_json) as {
    text: string;
    spans: { record_id: string; evidence: string }[];
  }[];
  assert.equal(stored.length, 1);
  assert.equal(stored[0]?.text, good);
  assert.ok((stored[0]?.spans[0]?.evidence ?? '').length > 0);
  assert.equal(stored[0]?.spans[0]?.record_id, RECORD_ID, 'lưu record_id như cột DB');
  assert.equal(row.key_points_model_version, 'fake-compose');
  assert.ok(row.key_points_written_at.length > 0);
  assert.equal(row.key_points_attempts, 1);
});

test('viết Ý chính cho thẻ đã đăng: lưu 3 ý, lần sau không viết lại', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db);
  insertCard(db);
  const card = loadCardKeyPointInput(db, 1);
  assert.ok(card);
  assert.equal(listCardsMissingKeyPoints(db).length, 1);
  const records = loadCardKeyPointRecords(db, card);
  assert.equal(records.length, 1);

  const written = await writeCardKeyPoints(db, card, records, {
    llm: createFakeComposeLlm(),
    auditorLlm: createFakeComposeLlm(),
    auditorModel: 'qwen-auditor',
    now: T0,
    modelVersion: 'fake-compose',
    compose: { reserveTokens: 1_000_000 },
  });
  assert.equal(written.status, 'ok', written.reason ?? '');
  assert.equal(written.keyPoints.length, 3);
  assert.ok(written.keyPoints.every((point) => point.spans.length > 0));
  assert.ok(written.keyPoints.every((point) => point.spans.every((span) => span.recordId === RECORD_ID)));

  storeCardKeyPoints(db, 1, written.keyPoints, { modelVersion: written.modelVersion, now: T0 });
  assert.equal(listCardsMissingKeyPoints(db).length, 0, 'đã có key_points_json thì không xét lại');
  const row = db
    .prepare('SELECT key_points_json, key_points_attempts FROM card WHERE id = 1')
    .get() as { key_points_json: string; key_points_attempts: number };
  const stored = JSON.parse(row.key_points_json) as { text: string }[];
  assert.equal(stored.length, 3);
  assert.equal(row.key_points_attempts, 1);
});
