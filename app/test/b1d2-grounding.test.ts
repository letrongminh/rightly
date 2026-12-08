import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { COMPOSE_CHECKS } from '../src/compose/checks.ts';
import { composeCard } from '../src/compose/index.ts';
import { createFakeComposeLlm } from '../src/compose/fake.ts';
import {
  attributionIssues,
  nameIssues,
  negationIssues,
  numberIssues,
  quoteIssues,
  timeIssues,
} from '../src/compose/grounding.ts';
import { entryBenchSet, parseBenchSet } from '../src/compose/holdout.ts';
import { loadContentConfig, seedTemplateActive, selectTemplate } from '../src/compose/templates.ts';
import {
  buildVerifierPrompt,
  validateVerdicts,
} from '../src/compose/verifier.ts';
import { loadVerifyFixtures, runVerifyBench } from '../src/compose/verify-bench.ts';
import type { ComposeProposal, ComposeRecord, Sentence } from '../src/compose/types.ts';
import type { Llm } from '../src/select/select.ts';
import { createTempDb, seedSource } from './helpers.ts';

const T0 = new Date('2026-12-05T03:00:00.000Z');
const SOURCE = 'vnw';
const RUN = 'vnw-20261205T0300';

function recordOf(overrides: Partial<ComposeRecord> = {}): ComposeRecord {
  return {
    recordId: 'vnw:2127650:1:vnw@2026-12-01',
    sourceId: SOURCE,
    externalId: '2127650',
    title: 'Business Development Manager - AI Solutions for Businesses',
    text: 'The role: You will be one of the first sales hires in our AI business.',
    quote: 'You will be one of the first sales hires in our AI business.',
    orgName: 'Silkwires Digital Agency',
    url: 'https://www.vietnamworks.com/job-2127650-jv',
    publishedAt: '2026-12-04T02:00:00.000Z',
    observedAt: '2026-12-05T02:00:00.000Z',
    eventTypes: ['hiring'],
    metrics: { count: 1 },
    attrs: { city: 'Hà Nội' },
    dates: {
      published_at: '2026-12-04T02:00:00.000Z',
      observed_at: '2026-12-05T02:00:00.000Z',
    },
    ...overrides,
  };
}

function record(id: string, overrides: Partial<ComposeRecord> = {}): ComposeRecord {
  return recordOf({ recordId: id, ...overrides });
}

function sentence(text: string, refs: { recordId: string; field: string }[], negated = false): Sentence {
  return { text, valueRefs: refs, entityRefs: ['e1'], negated };
}

function refsOf(recordId: string, field = 'title') {
  return [{ recordId, field }];
}

// ===== Số =====

test('kiểm số: chữ số không có trường có kiểu → bắt', () => {
  const r = recordOf();
  const issues = numberIssues(sentence('Silkwires tuyển 10 người bán.', refsOf(r.recordId)), [r]);
  assert.equal(issues.length, 1);
  assert.equal(issues[0]?.check, 'number');
});

test('kiểm số: số viết bằng chữ (mười lăm) cũng bị bắt', () => {
  const r = recordOf();
  const issues = numberIssues(
    sentence('Silkwires tuyển mười lăm người bán.', refsOf(r.recordId)),
    [r],
  );
  assert.equal(issues.length, 1);
  assert.match(issues[0]?.message ?? '', /mười lăm/);
});

test('kiểm số: số viết bằng chữ khớp trường metrics.count có kiểu → qua', () => {
  const r = recordOf();
  const issues = numberIssues(
    sentence('Silkwires tuyển một người bán.', refsOf(r.recordId, 'metrics.count')),
    [r],
  );
  assert.deepEqual(issues, []);
});

test('kiểm số: "500 tỷ" nhân đơn vị, không trường giữ giá trị → bắt', () => {
  const r = recordOf({ metrics: {} });
  const issues = numberIssues(sentence('Hợp đồng trị giá 500 tỷ đồng.', refsOf(r.recordId, 'text')), [r]);
  assert.ok(issues.length >= 1);
});

// ===== Tên =====

test('kiểm tên: tên bịa và tên chung được miễn', () => {
  const r = recordOf();
  const invented = nameIssues(
    sentence('OpenAI hợp tác với Silkwires.', refsOf(r.recordId, 'text')),
    [r],
    'Silkwires Digital Agency',
    ['AI'],
  );
  assert.equal(invented.length, 1);
  assert.match(invented[0]?.offendingText ?? '', /OpenAI/);

  const generic = nameIssues(
    sentence('Silkwires dùng AI cho mảng tuyển dụng.', refsOf(r.recordId, 'title')),
    [r],
    'Silkwires Digital Agency',
    ['AI'],
  );
  assert.deepEqual(generic, []);
});

// ===== Phủ định =====

test('kiểm phủ định: câu phủ định nhưng nguồn không phủ định → bắt', () => {
  const r = recordOf();
  const issues = negationIssues(
    sentence('Silkwires không tuyển người bán.', refsOf(r.recordId, 'text')),
    [r],
  );
  assert.ok(issues.some((issue) => issue.check === 'negation'));
});

test('kiểm phủ định: cờ negated lệch câu cũng bị bắt', () => {
  const r = recordOf();
  const issues = negationIssues(
    sentence('Silkwires tuyển người bán.', refsOf(r.recordId), true),
    [r],
  );
  assert.ok(issues.some((issue) => issue.check === 'negation'));
});

// ===== Gán nhầm =====

test('kiểm gán nhầm: hai bản ghi khác chủ, gán cho một thực thể → bắt', () => {
  const hnRec = record('hn:50609708:1:hn@2026-12-02', {
    sourceId: 'hn',
    title: 'Show HN: Hermit CRM',
    orgName: 'Hermit CRM',
  });
  const g2Rec = record('g2:13981717:1:g2@2026-12-01', {
    sourceId: 'g2',
    title: 'Went off a cliff',
    orgName: 'Apollo',
  });
  const issues = attributionIssues(
    sentence('Hermit CRM đang bị phàn nàn trên G2.', [
      { recordId: hnRec.recordId, field: 'title' },
      { recordId: g2Rec.recordId, field: 'title' },
    ]),
    [hnRec, g2Rec],
  );
  assert.ok(issues.some((issue) => issue.check === 'attribution'));
});

// ===== Thời gian =====

test('kiểm thời gian: từ tương đối → bắt; ngày tuyệt đối lệch trường ngày có kiểu → bắt', () => {
  const r = recordOf();
  const relative = timeIssues(sentence('Hôm qua Silkwires mở vị trí.', refsOf(r.recordId)), [r]);
  assert.ok(relative.some((issue) => issue.check === 'time'));

  const wrongDate = timeIssues(
    sentence('Silkwires mở vị trí ngày 15/11/2026.', refsOf(r.recordId, 'text')),
    [r],
  );
  assert.ok(wrongDate.some((issue) => issue.check === 'time'));

  const rightDate = timeIssues(
    sentence('Silkwires mở vị trí ngày 04/12/2026.', refsOf(r.recordId, 'text')),
    [r],
  );
  assert.deepEqual(rightDate, []);
});

// ===== Trích dẫn =====

test('kiểm trích dẫn: đoạn trong ngoặc kép không có nguyên văn → bắt', () => {
  const r = recordOf();
  const issues = quoteIssues(
    sentence('Silkwires nói: “Chúng tôi sẽ tuyển 50 người”.', refsOf(r.recordId, 'text')),
    [r],
  );
  assert.equal(issues.length, 1);

  const verbatim = quoteIssues(
    sentence('Silkwires viết: “You will be one of the first sales hires in our AI business”.', refsOf(r.recordId, 'quote')),
    [r],
  );
  assert.deepEqual(verbatim, []);
});

// ===== Kiểm chéo: đoạn chứng =====

function verifierPromptFor() {
  const r = recordOf();
  const files = loadContentConfig();
  const template = files.templates.find((item) => item.section === 'verifier');
  assert.ok(template);
  return {
    prompt: buildVerifierPrompt({
      template,
      records: [r],
      shortIds: new Map([[r.recordId, 'r1']]),
      output: {
        tieuDe: sentence('tuyển người bán đầu tiên cho mảng AI', refsOf(r.recordId, 'text')),
        tomTat: [sentence('tuyển người bán đầu tiên cho mảng AI', refsOf(r.recordId, 'text'))],
        nhanDinh: [],
      },
    }),
  };
}

test('kiểm chéo: đoạn chứng thật (đúng offset) được nhận', () => {
  const { prompt } = verifierPromptFor();
  const text = 'The role: You will be one of the first sales hires in our AI business.';
  const needle = 'first sales hires';
  const start = text.indexOf(needle);
  const raw = {
    verdicts: [
      {
        index: 0,
        record_id: 'r1',
        field: 'text',
        start,
        end: start + needle.length,
        evidence: needle,
        verdict: 'supported',
      },
    ],
  };
  const result = validateVerdicts(raw, prompt, ['AI'], 'Silkwires Digital Agency');
  assert.deepEqual(result.issues, []);
});

test('kiểm chéo: offset bịa hoặc evidence lệch → unsupported', () => {
  const { prompt } = verifierPromptFor();
  const raw = {
    verdicts: [
      {
        index: 0,
        record_id: 'r1',
        field: 'text',
        start: 0,
        end: 5,
        evidence: 'KHÔNG PHẢI',
        verdict: 'supported',
      },
    ],
  };
  const result = validateVerdicts(raw, prompt, ['AI'], 'Silkwires Digital Agency');
  assert.ok(result.issues.some((issue) => issue.check === 'verifier'));
});

test('kiểm chéo: số trong câu không nằm trong đoạn chứng → bắt', () => {
  const { prompt } = verifierPromptFor();
  const text = 'The role: You will be one of the first sales hires in our AI business.';
  const needle = 'first sales hires';
  const start = text.indexOf(needle);
  // Câu nói "3 người" nhưng đoạn chứng không có số 3.
  prompt.sentences[0] = {
    ...(prompt.sentences[0] as (typeof prompt.sentences)[number]),
    text: 'tuyển 3 người bán cho mảng AI',
  };
  const raw = {
    verdicts: [
      {
        index: 0,
        record_id: 'r1',
        field: 'text',
        start,
        end: start + needle.length,
        evidence: needle,
        verdict: 'supported',
      },
    ],
  };
  const result = validateVerdicts(raw, prompt, ['AI'], 'Silkwires Digital Agency');
  assert.ok(result.issues.some((issue) => issue.message.includes('số')));
});

test('kiểm chéo: không có đoạn chứng hợp lệ → unsupported', () => {
  const { prompt } = verifierPromptFor();
  const result = validateVerdicts({ verdicts: [] }, prompt, ['AI'], 'Silkwires Digital Agency');
  assert.ok(result.issues.length > 0);
});

// ===== Vòng sửa nhận lỗi kiểm chéo =====

function insertRun(db: Db): void {
  seedSource(db, SOURCE);
  db.prepare(`INSERT INTO source_run (id, source_id, started_at) VALUES (?, ?, ?)`).run(
    RUN,
    SOURCE,
    T0.toISOString(),
  );
}

function insertRecord(db: Db, id: string): void {
  db.prepare(
    `INSERT INTO source_record
       (record_id, source_id, external_id, content_version, content_hash, mapping_version,
        record_type, url, link_status, published_at, observed_at, title, text, quote, org_name,
        metrics_json, attrs_json, is_latest, created_at, external_key, run_id)
     VALUES (?, ?, ?, 1, 'hash', 'vnw@test', 'job_post', ?, 'verified', ?, ?, ?, ?, ?, ?,
             '{"count":1}', '{}', 1, ?, ?, ?)`,
  ).run(
    id,
    SOURCE,
    '2127650',
    'https://www.vietnamworks.com/job-2127650-jv',
    '2026-12-04T02:00:00.000Z',
    '2026-12-05T02:00:00.000Z',
    'Business Development Manager - AI Solutions for Businesses',
    'The role: You will be one of the first sales hires in our AI business.',
    'You will be one of the first sales hires in our AI business.',
    'Silkwires Digital Agency',
    '2026-12-05T02:00:00.000Z',
    id,
    RUN,
  );
}

function proposalOf(recordIds: string[]): ComposeProposal {
  return {
    id: null,
    sourceId: SOURCE,
    runId: RUN,
    recordIds,
    entityId: null,
    entityName: 'Silkwires Digital Agency',
    lane: 'event',
    tags: [],
    reason: null,
  };
}

const rejectingVerifier: Llm = async () => ({
  text: JSON.stringify({
    verdicts: [{ index: 0, verdict: 'contradicted', spans: [] }],
  }),
  tokensIn: 10,
  tokensOut: 5,
});

test('vòng sửa: lỗi kiểm chéo vào prompt sửa và tin bị hoãn lý do verifier', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  const writerPrompts: string[] = [];
  const fake = createFakeComposeLlm();
  const writer: Llm = async (prompt, options) => {
    writerPrompts.push(prompt);
    return fake(prompt, options);
  };
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm: writer,
    verifierLlm: rejectingVerifier,
    now: T0,
    modelVersion: 'fake-compose',
    section: 'item',
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'verifier');
  assert.ok(result.issues.some((issue) => issue.check === 'verifier'));
  assert.ok(
    writerPrompts
      .slice(1)
      .some((prompt) => prompt.includes('đoạn chứng') || prompt.includes('verifier')),
    'prompt sửa nhận lỗi kiểm chéo',
  );
  const verifierRows = db
    .prepare("SELECT COUNT(*) AS n FROM agent_action WHERE role = 'auditor'")
    .get() as { n: number };
  assert.equal(verifierRows.n, 3, 'ba lượt kiểm chéo cho ba lượt viết');
});

// ===== Tuổi tin theo freshness =====

test('tuổi tin: ad_running và hiring dùng observed_at, launch dùng published_at', () => {
  const eventAge = COMPOSE_CHECKS.find((check) => check.name === 'event_age');
  assert.ok(eventAge);
  const context = (records: ComposeRecord[]) =>
    ({ records, now: T0, maxEventAgeDays: 14 }) as unknown as Parameters<typeof eventAge.run>[0];

  const observedRecord = recordOf({
    eventTypes: ['ad_running'],
    publishedAt: '2026-11-01T02:00:00.000Z',
    observedAt: '2026-12-05T02:00:00.000Z',
  });
  assert.deepEqual(eventAge.run(context([observedRecord])), [], 'quan sát mới thì tin không quá cũ');

  // Tin tuyển còn hạn là trạng thái đang diễn ra: tính theo lần thấy gần nhất (Claude review B1d2).
  const hiringRecord = recordOf({
    eventTypes: ['hiring'],
    publishedAt: '2026-11-01T02:00:00.000Z',
    observedAt: '2026-12-05T02:00:00.000Z',
  });
  assert.deepEqual(eventAge.run(context([hiringRecord])), [], 'tin tuyển còn thấy thì không quá cũ');

  const occurredRecord = recordOf({
    eventTypes: ['launch'],
    publishedAt: '2026-11-01T02:00:00.000Z',
    observedAt: '2026-12-05T02:00:00.000Z',
  });
  const issues = eventAge.run(context([occurredRecord]));
  assert.equal(issues.length, 1);
  assert.equal(issues[0]?.check, 'event_age');
});

// ===== Template chuẩn hoá + con trỏ mặc định =====

test('template: một file radar phủ 6 section, có luật cấm công thức, seed chạy hai lần không nhân đôi', (t) => {
  const files = loadContentConfig();
  assert.equal(files.templateFile.id, 'radar');
  assert.equal(files.templateFile.version, 10);
  // v6 học cách viết của AlphaSignal (kien-truc/07 §12): tiêu đề có chi tiết cụ thể, nhận định = tin này mở ra gì.
  const rules = files.templateFile.base.rules.join('\n');
  assert.match(rules, /chi tiết cụ thể nhất có trong DATA/);
  assert.match(rules, /tin này mở ra gì/);
  assert.match(rules, /tự công bố/);
  assert.match(rules, /Không xưng bạn\/anh\/chị/, 'v6 vẫn giữ luật không xưng hô trực tiếp');
  // v9 học cách viết của The Batch (08/12/2026): mở bằng cái mới, một dòng cách hoạt động, một câu vì sao quan trọng.
  assert.match(rules, /Mở bằng chính cái mới/);
  assert.match(rules, /cách hoạt động/);
  assert.match(rules, /vì sao điều này quan trọng/);
  assert.deepEqual(
    files.templates.map((item) => item.section).sort(),
    ['issue_brief', 'issue_intro', 'item', 'lead', 'noi_ca_nhan', 'verifier'],
  );
  for (const template of files.templates) {
    assert.equal(template.id, 'radar');
    assert.ok(template.resolvedHash, 'mỗi section có băm nội dung đã gộp');
  }
  assert.deepEqual(
    files.templateFile.roles?.writer,
    ['item', 'lead', 'issue_intro', 'noi_ca_nhan'],
    'file template khai vai Viết phụ trách bốn section',
  );
  assert.deepEqual(files.templateFile.roles?.auditor, ['verifier'], 'vai Auditor giữ section kiểm chéo');
  const item = files.templates.find((template) => template.section === 'item');
  assert.ok(
    item?.rules.some((rule) => rule.includes('Người làm AI nên lưu ý')),
    'base có luật cấm mở bằng công thức cố định',
  );
  assert.ok(
    files.templateActive.some(
      (pointer) => pointer.section === 'item' && pointer.templateId === 'radar' && pointer.templateVersion === 3,
    ),
  );

  const { db } = createTempDb(t);
  assert.equal(seedTemplateActive(db, files, T0), 2);
  assert.equal(seedTemplateActive(db, files, T0), 0, 'gieo lần hai không thêm dòng');
  assert.equal(
    selectTemplate(db, files, { section: 'item', eventType: 'hiring', lane: 'event' })?.version,
    10,
  );
});

// ===== Chia tune/holdout =====

test('chia bộ: cùng một mục luôn rơi cùng bộ, --set sai bị từ chối', () => {
  const entry = { entity: 'hermit-crm', name: 'Hermit CRM', ids: ['50609708'], lane: 'product' };
  const first = entryBenchSet('hn', entry);
  for (let i = 0; i < 20; i += 1) assert.equal(entryBenchSet('hn', entry), first);
  assert.ok(['tune', 'holdout'].includes(first));
  assert.equal(parseBenchSet('tune'), 'tune');
  assert.equal(parseBenchSet(undefined), 'all');
  assert.throws(() => parseBenchSet('banana'));
});

// ===== Bộ ca kiểm máy =====

test('verify-bench: bắt 100% câu sai và cho qua 100% câu đúng', () => {
  const files = loadContentConfig();
  const fixtures = loadVerifyFixtures(
    join(import.meta.dirname, '..', '..', 'config', 'content', 'verify_bench.json'),
  );
  const stats = runVerifyBench(fixtures, files.genericNames);
  assert.ok(fixtures.cases.filter((item) => item.expect === 'bad').length >= 15);
  for (const row of stats) {
    assert.equal(row.badCaught, row.bad, `nhóm ${row.category} bắt đủ câu sai`);
    assert.equal(row.goodPassed, row.good, `nhóm ${row.category} cho qua đủ câu đúng`);
  }
});

// ===== Claude review B1d2: tên bịa ghép với tên chung, khớp số nguyên token =====
test('tên bịa ghép với AI/API bị bắt; tên lẫn từ chung có thật thì qua', async () => {
  const { nameIssues } = await import('../src/compose/grounding.ts');
  const generic = ['AI', 'API', 'Agent'];
  const rec = {
    recordId: 'r1', sourceId: 'ph', title: 'Garimpo launches open-source lead finder',
    text: 'Garimpo finds businesses on Google Maps and sends WhatsApp messages.',
    observedAt: '2026-12-01T00:00:00Z', metrics: {}, attrs: {}, dates: {},
  };
  const s = (text: string) => ({ text, valueRefs: [{ recordId: 'r1', field: 'title' }], entityRefs: ['e1'], negated: false });
  assert.ok(nameIssues(s('Fooco AI hợp tác với Garimpo.'), [rec], 'Garimpo', generic).length > 0);
  assert.ok(nameIssues(s('Zeta API nối với Garimpo.'), [rec], 'Garimpo', generic).length > 0);
  assert.ok(nameIssues(s('Google đầu tư vào Garimpo.'), [{ ...rec, text: 'Garimpo sends WhatsApp messages.' }], 'Garimpo', generic).length > 0);
  assert.equal(nameIssues(s('Garimpo dùng Google Maps API.'), [rec], 'Garimpo', generic).length, 0);
  assert.equal(nameIssues(s('AI Agent giúp Garimpo.'), [rec], 'Garimpo', generic).length, 0);
});

// ===== Claude review B1d3: liệt kê tên cách bằng dấu phẩy là nhiều tên =====
test('liệt kê "A, B, C" kiểm từng tên; tên bịa trong danh sách vẫn bị bắt', async () => {
  const { nameIssues, namesNeedingEvidence } = await import('../src/compose/grounding.ts');
  const rec = {
    recordId: 'r1', sourceId: 'reddit', title: 'Lead tools compared',
    text: 'We tried HubSpot, Apollo and Clay before moving to Salesforce.',
    observedAt: '2026-12-01T00:00:00Z', metrics: {}, attrs: {}, dates: {},
  };
  const s = (text: string) => ({ text, valueRefs: [{ recordId: 'r1', field: 'text' }], entityRefs: ['e1'], negated: false });
  assert.deepEqual(namesNeedingEvidence('Nhóm dùng HubSpot, Apollo, Clay và Salesforce.', []), ['HubSpot', 'Apollo', 'Clay', 'Salesforce']);
  assert.equal(nameIssues(s('Nhóm dùng HubSpot, Apollo, Clay và Salesforce.'), [rec], '', []).length, 0);
  const bad = nameIssues(s('Nhóm dùng HubSpot, Fooco, Clay.'), [rec], '', []);
  assert.equal(bad.length, 1);
  assert.match(bad[0]?.message ?? '', /Fooco/u);
  // Hai từ viết hoa liền nhau không dấu câu vẫn là một tên.
  assert.deepEqual(namesNeedingEvidence('Họ chuyển sang Google Maps.', []), ['Google Maps']);
});

// ===== Claude review B1d3: Auditor đổi dấu gạch/khoảng trắng hay đếm sai vị trí =====
test('định vị đoạn chứng theo nội dung: dấu gạch, khoảng trắng, đoạn ngắn', async () => {
  const { locateEvidence } = await import('../src/compose/verifier.ts');
  const text = 'In 2025 the report lists Vietnam - $5.6B and  Singapore – $13.2B.';
  const dash = locateEvidence(text, 'Vietnam – $5.6B', 0);
  assert.ok(dash);
  assert.equal(text.slice(dash.start, dash.end), 'Vietnam - $5.6B');
  const space = locateEvidence(text, 'and Singapore', 0);
  assert.ok(space);
  assert.equal(text.slice(space.start, space.end), 'and  Singapore');
  const short = locateEvidence(text, '2025', 40);
  assert.ok(short);
  assert.equal(short.start, 3);
  assert.equal(locateEvidence(text, 'Thailand – $3B', 0), null);
});

test('kiểm chéo: đoạn chứng bịa bị bỏ; câu có số mà chỉ có đoạn bịa vẫn bị chặn', () => {
  const { prompt } = verifierPromptFor();
  prompt.sentences[0] = {
    ...(prompt.sentences[0] as (typeof prompt.sentences)[number]),
    text: 'tuyển 3 người bán cho mảng AI',
  };
  const raw = {
    verdicts: [
      {
        index: 0,
        spans: [{ record_id: 'r1', field: 'text', start: 0, end: 12, evidence: '3 sales hires' }],
        verdict: 'supported',
      },
    ],
  };
  const result = validateVerdicts(raw, prompt, ['AI'], 'Silkwires Digital Agency');
  const blocking = result.issues.filter((item) => item.warning !== true);
  assert.ok(blocking.some((item) => /số "3"/u.test(item.message)));
  assert.ok(result.issues.some((item) => item.warning === true && /bỏ đoạn này/u.test(item.message)));
});

// ===== Claude review B1d3: số theo giá trị, chữ số trong mã =====
test('số trong mã B2B/H100 không phải số; 1.800 khớp 1,800 theo giá trị', async () => {
  const { numberMentions } = await import('../src/compose/grounding.ts');
  assert.deepEqual(numberMentions('Bán B2B và B2G trên H100.'), []);
  assert.deepEqual(numberMentions('GPT-4 ra mắt.').map((m) => m.value), [4]);
  const { prompt } = verifierPromptFor();
  const text = 'The role: You will be one of the first sales hires in our AI business.';
  prompt.sentences[0] = {
    ...(prompt.sentences[0] as (typeof prompt.sentences)[number]),
    text: 'gửi 1.800 email mỗi ngày',
  };
  const fields = prompt.fields.get('r1') as Record<string, string>;
  prompt.fields.set('r1', { ...fields, text: `${text} It sends 1,800 emails a day.` });
  const evidence = 'sends 1,800 emails a day';
  const raw = {
    verdicts: [{ index: 0, spans: [{ record_id: 'r1', field: 'text', start: 0, end: 1, evidence }], verdict: 'supported' }],
  };
  const ok = validateVerdicts(raw, prompt, ['AI'], 'Silkwires Digital Agency');
  assert.deepEqual(ok.issues.filter((item) => item.warning !== true), []);
  prompt.sentences[0] = { ...(prompt.sentences[0] as (typeof prompt.sentences)[number]), text: 'gửi 1.900 email mỗi ngày' };
  const bad = validateVerdicts(raw, prompt, ['AI'], 'Silkwires Digital Agency');
  assert.ok(bad.issues.some((item) => item.warning !== true && /1\.900/u.test(item.message)));
});

// ===== CPO 05/12/2026: tiêu đề không chép lại câu Tóm tắt =====
test('tiêu đề trùng câu Tóm tắt bị chặn; tiêu đề gọn khác câu thì qua', async () => {
  const { wordOverlap } = await import('../src/compose/checks.ts');
  const voice = COMPOSE_CHECKS.find((check) => check.name === 'voice');
  assert.ok(voice);
  const sent = (text: string) => ({ text, valueRefs: [], entityRefs: [], negated: false });
  const run = (title: string, summary: string) =>
    voice.run({
      output: { tieuDe: sent(title), tomTat: [sent(summary)], nhanDinh: [sent('Giá theo lead đổi cách tính chi phí tìm khách.')] },
      records: [],
    } as never);
  const dup = run('HubSpot Prospecting Agent thu phí 1 USD cho mỗi lead gợi ý', 'HubSpot Prospecting Agent thu phí 1 USD cho mỗi lead gợi ý.');
  assert.ok(dup.some((item) => /tiêu đề trùng câu Tóm tắt/u.test(item.message)));
  const ok = run('HubSpot tính phí Prospecting Agent theo lead', 'Mỗi lead gợi ý có giá 1 USD, áp dụng cho gói Sales Hub.');
  assert.ok(!ok.some((item) => /tiêu đề trùng/u.test(item.message)));
  assert.equal(wordOverlap('A b c', 'a B c.'), 1);
});

// ===== CPO 08/12/2026: mọi câu tối đa 50 từ, không đếm tên riêng =====
test('trần số từ: 50 từ qua, 51 từ bị chặn; từ viết hoa (tên riêng) không đếm', () => {
  const voice = COMPOSE_CHECKS.find((check) => check.name === 'voice');
  assert.ok(voice);
  const sent = (text: string) => ({ text, valueRefs: [], entityRefs: [], negated: false });
  const words = (n: number) => `${Array.from({ length: n }, (_, i) => `từ${i}`).join(' ')}.`;
  const run = (summary: string, insight: string) =>
    voice.run({ output: { tieuDe: sent('Tiêu đề gọn'), tomTat: [sent(summary)], nhanDinh: [sent(insight)] }, records: [], proposal: { entityName: '' } } as never);
  assert.ok(!run(words(50), words(50)).some((item) => /câu dài/u.test(item.message)));
  assert.ok(run(words(51), words(10)).some((item) => /câu dài 51 từ không kể tên riêng \(tối đa 50\)/u.test(item.message)));
  assert.ok(run(words(10), words(51)).some((item) => /câu dài 51 từ không kể tên riêng \(tối đa 50\)/u.test(item.message)));
  const named = `${'Bộ Nông Nghiệp Và Môi Trường '.repeat(5)}${words(45)}`;
  assert.ok(!run(named, words(10)).some((item) => /câu dài/u.test(item.message)), '25 từ viết hoa + 45 từ thường = 45');
});
