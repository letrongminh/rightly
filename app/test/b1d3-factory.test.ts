import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { composeCard } from '../src/compose/index.ts';
import { createFakeComposeLlm } from '../src/compose/fake.ts';
import { timeIssues } from '../src/compose/grounding.ts';
import { selectionKeyBenchSet, selectExamples } from '../src/compose/examples.ts';
import {
  activateTemplate,
  loadContentConfig,
  loadTemplateFile,
  mergeFacets,
  parseLegacyTemplate,
  parseTemplateFile,
  resolveTemplate,
} from '../src/compose/templates.ts';
import { validateTemplateEdit, writePromptDiffArtifact } from '../src/compose/template-edit.ts';
import { buildComposePrompt } from '../src/compose/prompt.ts';
import { buildVerifierPrompt, validateVerdicts } from '../src/compose/verifier.ts';
import type { ComposeProposal, ComposeRecord, Sentence } from '../src/compose/types.ts';
import type { Llm } from '../src/select/select.ts';
import { createTempDb, seedSource } from './helpers.ts';

const T0 = new Date('2026-12-05T03:00:00.000Z');
const SOURCE = 'vnw';
const RUN = 'vnw-20261205T0300';

function record(id: string, overrides: Partial<ComposeRecord> = {}): ComposeRecord {
  return {
    recordId: id,
    sourceId: SOURCE,
    externalId: id.split(':')[1] ?? id,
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
    dates: { published_at: '2026-12-04T02:00:00.000Z' },
    ...overrides,
  };
}

function sentence(text: string, refs: { recordId: string; field: string }[]): Sentence {
  return { text, valueRefs: refs, entityRefs: ['e1'], negated: false };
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
    id.split(':')[1] ?? id,
    'https://www.vietnamworks.com/job-2127650-jv',
    '2026-12-04T02:00:00.000Z',
    '2026-12-05T02:00:00.000Z',
    'Business Development Manager - AI Solutions for Businesses',
    'The role: You will be one of the first sales hires in our AI business.',
    'You will be one of the first sales hires in our AI business.',
    'Silkwires Digital Agency',
    T0.toISOString(),
    id,
    RUN,
  );
}

// ===== F1: hợp nhiều đoạn chứng từ nhiều bản ghi =====

test('kiểm chéo: số và tên chia ở hai đoạn chứng của hai bản ghi vẫn đạt (hợp đoạn)', () => {
  const r1 = record('a:1:1:a@1', { text: 'Alpha 12 ra mắt.' });
  const r2 = record('b:1:1:b@1', { text: 'Beta 34 gọi vốn.' });
  const template = loadContentConfig().templates.find((item) => item.section === 'verifier');
  assert.ok(template);
  const prompt = buildVerifierPrompt({
    template,
    records: [r1, r2],
    shortIds: new Map([
      [r1.recordId, 'r1'],
      [r2.recordId, 'r2'],
    ]),
    output: {
      tieuDe: sentence('không gửi auditor', []),
      tomTat: [
        sentence('Alpha 12 và Beta 34 cùng xuất hiện.', [
          { recordId: r1.recordId, field: 'text' },
          { recordId: r2.recordId, field: 'text' },
        ]),
      ],
      nhanDinh: [],
    },
  });
  const e1 = 'Alpha 12';
  const e2 = 'Beta 34';
  const raw = {
    verdicts: [
      {
        index: 0,
        verdict: 'supported',
        spans: [
          { record_id: 'r1', field: 'text', start: 0, end: e1.length, evidence: e1 },
          { record_id: 'r2', field: 'text', start: 0, end: e2.length, evidence: e2 },
        ],
      },
    ],
  };
  const result = validateVerdicts(raw, prompt, [], '');
  assert.deepEqual(result.issues, []);
  assert.equal(result.verdicts[0]?.spans.length, 2);
});

// ===== F1: tiêu đề không gửi Auditor =====

test('kiểm chéo: prompt auditor không chứa tiêu đề, chỉ tóm tắt và nhận định', () => {
  const r = record('a:1:1:a@1');
  const template = loadContentConfig().templates.find((item) => item.section === 'verifier');
  assert.ok(template);
  const title = 'TIÊU ĐỀ KHÔNG ĐƯỢC GỬI';
  const prompt = buildVerifierPrompt({
    template,
    records: [r],
    shortIds: new Map([[r.recordId, 'r1']]),
    output: {
      tieuDe: sentence(title, []),
      tomTat: [sentence('Một câu tóm tắt.', [])],
      nhanDinh: [sentence('Một câu nhận định.', [])],
    },
  });
  assert.equal(prompt.sentences.length, 2);
  assert.ok(!prompt.prompt.includes(title), 'tiêu đề không lọt vào prompt');
  assert.ok(!prompt.prompt.includes('TIÊU ĐỀ KHÔNG ĐƯỢC GỬI'));
});

// ===== F1/3: ngày nguyên văn trong nguồn được nhận =====

test('thời gian: ngày nguyên văn trong chữ nguồn được nhận, từ tương đối vẫn bị bắt', () => {
  const r = record('a:1:1:a@1', {
    text: 'Sự kiện diễn ra ngày 05/12/2026 tại Hà Nội.',
    dates: {},
    publishedAt: null,
  });
  const ok = timeIssues(
    sentence('Sự kiện diễn ra ngày 05/12/2026.', [{ recordId: r.recordId, field: 'text' }]),
    [r],
  );
  assert.deepEqual(ok, []);
  const relative = timeIssues(
    sentence('Hôm qua công ty mở văn phòng.', [{ recordId: r.recordId, field: 'text' }]),
    [r],
  );
  assert.ok(relative.some((item) => item.check === 'time'));
});

// ===== F4: auditor bắt buộc, lỗi hạ tầng không tự đăng =====

test('auditor: thiếu vai Auditor → hoãn audit_infra, không có auditedBy', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm: createFakeComposeLlm(),
    now: T0,
    modelVersion: 'fake-compose',
    section: 'item',
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'audit_infra');
  assert.ok(result.issues.some((item) => item.check === 'audit_infra'));
});

test('auditor: 0 phán quyết → thử lại một lần rồi hoãn audit_infra', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  let calls = 0;
  const emptyAuditor: Llm = async () => {
    calls += 1;
    return { text: '{"verdicts":[]}', tokensIn: 10, tokensOut: 5 };
  };
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm: createFakeComposeLlm(),
    auditorLlm: emptyAuditor,
    auditorModel: 'qwen-auditor',
    now: T0,
    modelVersion: 'fake-compose',
    section: 'item',
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'audit_infra');
  assert.equal(calls, 2, 'thử lại đúng một lần');
  assert.equal(
    (db.prepare("SELECT COUNT(*) AS n FROM agent_action WHERE role = 'auditor'").get() as {
      n: number;
    }).n,
    2,
  );
});

// ===== F2: gộp facet =====

function miniTemplate(extra: Record<string, unknown> = {}): unknown {
  return {
    id: 'demo',
    version: 1,
    base: {
      frame: 'khung',
      voice: 'giọng',
      rules: ['A'],
      hedge_phrases: ['base-hedge'],
    },
    outputs: { item: { tieu_de: { max_chars: 90 } } },
    facets: [
      { id: 'f10', priority: 10, when: {}, rules: ['B'] },
      {
        id: 'f20',
        priority: 20,
        when: {},
        output: { item: { nhan_dinh: { max_chars: 200 } } },
        rules: ['C'],
      },
    ],
    examples: [],
    ...extra,
  };
}

test('facet: gộp theo priority, replace_rules thay cả luật, unless loại facet', () => {
  const raw = miniTemplate({
    facets: [
      { id: 'f10', priority: 10, when: {}, rules: ['B'] },
      {
        id: 'f20',
        priority: 20,
        when: {},
        output: { item: { nhan_dinh: { max_chars: 200 } } },
        rules: ['C'],
      },
      {
        id: 'f30',
        priority: 30,
        when: { lane: ['invest'] },
        replace_rules: true,
        rules: ['D'],
      },
      { id: 'f5', priority: 5, when: { source_family: ['community'], unless: { lane: ['invest'] } }, rules: ['E'] },
    ],
  });
  const file = parseTemplateFile(raw);
  const normal = resolveTemplate(file, 'item', { lane: 'event', sourceFamily: 'community' });
  assert.deepEqual(normal.rules, ['A', 'E', 'B', 'C']);
  assert.equal(normal.output.nhan_dinh?.max_chars, 200);

  const invest = resolveTemplate(file, 'item', { lane: 'invest', sourceFamily: 'community' });
  assert.deepEqual(invest.rules, ['D'], 'replace_rules thay toàn bộ luật đã gom');
  assert.ok(!invest.rules.includes('E'), 'unless loại facet cộng đồng khi lane invest');
});

test('facet: hai facet cùng priority đặt hai giá trị khác nhau là lỗi cấu hình', () => {
  const raw = miniTemplate({
    facets: [
      { id: 'a', priority: 20, when: {}, output: { item: { nhan_dinh: { max_chars: 200 } } } },
      { id: 'b', priority: 20, when: {}, output: { item: { nhan_dinh: { max_chars: 240 } } } },
    ],
  });
  const file = parseTemplateFile(raw);
  assert.throws(() => mergeFacets(file, 'item', file.facets), /xung đột/);
});

test('facet: khoá gắn mã nguồn/bản ghi bị từ chối; priority không nguyên bị từ chối', () => {
  assert.throws(
    () =>
      parseTemplateFile(
        miniTemplate({
          facets: [{ id: 'x', priority: 10, when: { source_id: ['vnw'] }, rules: ['B'] }],
        }),
      ),
    /source_id/,
  );
  assert.throws(
    () =>
      parseTemplateFile(
        miniTemplate({ facets: [{ id: 'x', priority: 1.5, when: {}, rules: ['B'] }] }),
      ),
    /priority/,
  );
});

test('facet: băm template đã gộp khác nhau khi facet áp khác nhau', () => {
  const file = parseTemplateFile(
    miniTemplate({
      facets: [
        { id: 'base', priority: 10, when: {}, rules: ['B'] },
        { id: 'invest', priority: 20, when: { lane: ['invest'] }, rules: ['C'] },
      ],
    }),
  );
  const a = resolveTemplate(file, 'item', { lane: 'event' });
  const b = resolveTemplate(file, 'item', { lane: 'invest' });
  assert.ok(a.resolvedHash);
  assert.ok(b.resolvedHash);
  assert.notEqual(a.resolvedHash, b.resolvedHash);
  assert.match(a.resolvedId ?? '', /^demo@1#[0-9a-f]+$/u);
});

// ===== F2/7: chọn ví dụ, trần, holdout =====

function holdoutKey(): string {
  for (let i = 0; i < 500; i += 1) {
    const key = `k|${i}`;
    if (selectionKeyBenchSet(key) === 'holdout') return key;
  }
  throw new Error('không tìm được khoá holdout');
}

test('ví dụ: bỏ ví dụ thuộc tập giữ khi bench holdout, tôn trọng trần số và ký tự', () => {
  const hk = holdoutKey();
  const examples = [
    { selection_key: hk, input_ref: 'a', tags: ['output:item'], good: { x: 'HOLD' } },
    { selection_key: 'tune|1', input_ref: 'b', tags: ['output:item'], good: { x: 'TUNE' } },
    { selection_key: 'tune|2', input_ref: 'c', tags: ['output:item'], good: { x: 'TUNE2' } },
    { selection_key: 'tune|3', input_ref: 'd', tags: ['output:lead'], good: { x: 'LEAD' } },
  ];
  const holdout = selectExamples(examples, 'item', { benchSet: 'holdout' }, { max_examples: 4 });
  assert.ok(!holdout.some((item) => item.selection_key === hk), 'không dùng ví dụ tập giữ');
  assert.ok(holdout.every((item) => (item.tags ?? []).includes('output:item')));

  const capped = selectExamples(examples, 'item', { benchSet: 'all' }, { max_examples: 1 });
  assert.equal(capped.length, 1);

  const tight = selectExamples(
    examples,
    'item',
    { benchSet: 'all' },
    { max_examples: 4, max_example_chars: 20 },
  );
  assert.ok(tight.length <= 4);
  assert.ok(tight.length < 4, 'trần ký tự cắt bớt ví dụ');
});

// ===== F2/8: bản chụp bất biến + con trỏ =====

test('phiên bản: kích hoạt tạo bản chụp bất biến, con trỏ giữ previous, không ghi đè bản cũ', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-tpl-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(dir, { recursive: true });
  const template = (version: number, rule: string) =>
    JSON.stringify({
      id: 'radar',
      version,
      base: { frame: 'khung', voice: 'giọng', rules: [rule] },
      outputs: { item: { tieu_de: { max_chars: 90 } } },
      facets: [],
      examples: [],
    });

  writeFileSync(join(dir, 'template.json'), template(4, 'A'));
  const first = activateTemplate(dir, new Date('2026-12-05T00:00:00.000Z'));
  const firstContent = readFileSync(first.snapshot, 'utf8');

  writeFileSync(join(dir, 'template.json'), template(5, 'B'));
  const second = activateTemplate(dir, new Date('2026-12-06T00:00:00.000Z'));

  assert.notEqual(first.hash, second.hash);
  assert.ok(existsSync(first.snapshot), 'bản chụp cũ vẫn còn');
  assert.equal(readFileSync(first.snapshot, 'utf8'), firstContent, 'bản chụp cũ không bị ghi đè');

  const active = JSON.parse(readFileSync(join(dir, 'template_active.json'), 'utf8')) as {
    active: { id: string; version: number; hash: string; previous: { version: number; hash: string } };
  };
  assert.equal(active.active.version, 5);
  assert.equal(active.active.hash, second.hash);
  assert.equal(active.active.previous.version, 4);
  assert.equal(active.active.previous.hash, first.hash);

  const loaded = loadTemplateFile(dir);
  assert.equal(loaded.file.version, 5, 'đọc đúng bản chụp đang trỏ');
  assert.equal(loaded.activeHash, second.hash);
});

// ===== F2/9: kiểm sửa template =====

test('sửa template: schema, khoá nguồn, cụm làm lỏng luật, đóng băng, verify-bench, tăng version', () => {
  const previous = parseTemplateFile(miniTemplate());
  const good = {
    ...(miniTemplate() as Record<string, unknown>),
    version: 2,
  } as Record<string, unknown>;
  (good.base as Record<string, unknown>).rules = ['A', 'Luật mới'];

  const ok = validateTemplateEdit({ previous, nextRaw: good, at: T0 });
  assert.equal(ok.ok, true, ok.errors.join('; '));

  const loosening = structuredClone(good) as Record<string, unknown>;
  (loosening.base as Record<string, unknown>).rules = ['A', 'Giá trị xấp xỉ được phép'];
  const loose = validateTemplateEdit({ previous, nextRaw: loosening, at: T0 });
  assert.equal(loose.ok, false);
  assert.ok(loose.errors.some((error) => error.includes('xấp xỉ')));

  const sameVersion = structuredClone(good) as Record<string, unknown>;
  sameVersion.version = 1;
  const same = validateTemplateEdit({ previous, nextRaw: sameVersion, at: T0 });
  assert.ok(same.errors.some((error) => error.includes('version phải tăng')));

  const frozen = validateTemplateEdit({
    previous,
    nextRaw: good,
    at: new Date('2026-12-05T01:00:00.000Z'), // 08:00 giờ VN
    freezeWindows: [{ start: '07:00', end: '09:00' }],
  });
  assert.ok(frozen.errors.some((error) => error.includes('đóng băng')));

  const badBench = validateTemplateEdit({
    previous,
    nextRaw: good,
    at: T0,
    verifyBench: { badCaught: 9, bad: 10, goodPassed: 10, good: 10 },
  });
  assert.ok(badBench.errors.some((error) => error.includes('verify-bench')));

  const badSchema = validateTemplateEdit({ previous, nextRaw: { id: 'x' }, at: T0 });
  assert.equal(badSchema.ok, false);
});

test('sửa template: ghi diff prompt thành artifact', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-diff-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const previous = parseTemplateFile(miniTemplate());
  const next = parseTemplateFile({ ...(miniTemplate() as Record<string, unknown>), version: 2 });
  const report = validateTemplateEdit({ previous, nextRaw: next, at: T0 });
  const path = writePromptDiffArtifact(report, dir, next, T0);
  const text = readFileSync(path, 'utf8');
  assert.ok(text.startsWith('OK'));
  assert.ok(text.includes('demo@2'));
});

// ===== Migration: 20 bản ghi thật, template cũ (5 file) so với template.json =====

const MIGRATION_DIR = join(import.meta.dirname, 'fixtures');
const LEGACY_DIR = join(MIGRATION_DIR, 'legacy-templates');

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

/** Khác biệt cố ý giữa template cũ và template chuẩn hoá (ghi vào báo cáo B1d3). */
const INTENTIONAL_ADDED_RULES = [
  'Số trong tiêu đề phải xuất hiện ở một câu tóm tắt đã đạt kiểm chéo; tên trong tiêu đề phải là thực thể của tin hoặc có nguyên văn trong nguồn.',
  'Tin chính: nhận định dài hơn tin mục, nói rõ điều này đổi gì cho người đọc, nhưng mở bằng chi tiết thật của tin.',
  'Nhận định phải trả lời: điều này đổi gì cho người đọc (người làm sản phẩm AI/automation): cơ hội, rủi ro, chi phí hay lựa chọn nào thay đổi. Mở câu bằng điều cụ thể của chính tin.',
  'Tiêu đề không chép lại câu Tóm tắt: tiêu đề nêu sự kiện gọn, Tóm tắt thêm chi tiết khác.',
  'Câu tiếng Việt ngắn: mỗi câu tối đa 50 từ, không kể tên riêng.',
  'Không dùng từ chỉ thời gian tương đối (hôm nay, hôm qua, tuần này…).',
  'Không xưng bạn/anh/chị trực tiếp với người đọc, không câu mệnh lệnh.',
  // v6 (07/12/2026): học cách viết của AlphaSignal, kien-truc/07 §12.
  "Không mở nhận định bằng khuôn \"Việc … giúp …\" hay \"… giúp người làm AI …\". Mở bằng chính chi tiết của tin (con số, nhóm khách, điều kiện) rồi nói quyết định nào đổi.",
  "Tiêu đề kiểu bản tin công nghệ: thực thể + động từ hành động cụ thể + chi tiết cụ thể nhất có trong DATA (con số, giá, nền tảng, nhóm khách, điều kiện). Tránh động từ chung như \"ra mắt\", \"cung cấp\", \"giới thiệu\" khi DATA cho phép một động từ cụ thể hơn.",
  "Nếu DATA nêu điểm khác biệt (lần đầu, đi trước ai, rẻ hơn, chạy trên ít tài nguyên hơn), đặt điểm đó ở cuối tiêu đề. Không tự suy ra so sánh mà DATA không nói.",
  "Tóm tắt mở bằng tên thực thể và gói 2–3 chi tiết của nguồn: làm gì, cho ai, bằng cách nào, giá hay điều kiện. Nguồn nêu giới hạn hay điều kiện thì giữ lại giới hạn đó.",
  "Nhận định trả lời \"tin này mở ra gì\": nêu một quyết định cụ thể của người làm hay người bán sản phẩm AI có thể đổi (thử, so sánh, chào bán, định giá, tránh), mở bằng chi tiết của tin.",
  "Số liệu do chính công ty công bố (hiệu năng, số khách, tăng trưởng) thì ghi rõ là số công ty tự công bố.",
  // v8 (08/12/2026): Ý chính trên trang tin, planning/doc-nhu-san-pham-tin-ai.md Việc 5.
  'Ý chính: 3–6 gạch đầu dòng, mỗi dòng MỘT sự thật cụ thể đọc được từ DATA: con số, tên, giá, thời hạn, điều kiện, nhóm khách.',
  'Mỗi dòng Ý chính tối đa 140 ký tự; không lặp lại nguyên câu Tóm tắt; không thêm sự kiện ngoài DATA.',
  'Mỗi dòng Ý chính phải có ít nhất một đoạn nguồn nguyên văn mở được; dòng không có đoạn nguồn bị bỏ.',
  // v9 (08/12/2026): học cách viết của The Batch cho tin AI News (Việc 4).
  'Mở bằng chính cái mới: tiêu đề và câu đầu Tóm tắt nêu ngay thứ vừa ra hay vừa thay đổi, không mở bằng bối cảnh chung hay lịch sử.',
  'Ý chính có một dòng nói cụ thể cách hoạt động (cơ chế, cách làm, kiến trúc hay quy trình) đúng như nguồn nêu, viết bằng lời của RIGHTLY.',
  'Nhận định có một câu nói vì sao điều này quan trọng: nó đổi gì cho người làm sản phẩm AI hay automation.',
];

/** Luật cũ được gộp câu chữ, không phải bị bỏ (F1 gộp tiêu đề; F2 gộp nhận định tin chính). */
const INTENTIONAL_MERGED_RULES: { legacy: string; into: string }[] = [
  {
    legacy: 'Tiêu đề nêu sự kiện, chủ ngữ là thực thể.',
    into: 'Tiêu đề: chủ ngữ là thực thể, động từ là sự kiện nguồn nói.',
  },
  {
    legacy:
      'Nhận định dài hơn tin mục, trả lời vì sao người làm AI/automation nên để ý, nhưng mở bằng chi tiết thật của tin.',
    into:
      'Tin chính: nhận định dài hơn tin mục, nói rõ điều này đổi gì cho người đọc, nhưng mở bằng chi tiết thật của tin.',
  },
  // radar v5 (CPO 05/12/2026): Nhận định được tới 35 từ mỗi câu.
  {
    legacy: 'Mỗi câu tiếng Việt ngắn, tối đa 25 từ.',
    into: 'Câu tiếng Việt ngắn: mỗi câu tối đa 50 từ, không kể tên riêng.',
  },
  // radar v10 (CPO 08/12/2026): mọi câu tối đa 50 từ, không kể tên riêng.
  {
    legacy: 'Câu tiếng Việt ngắn: Tiêu đề và Tóm tắt tối đa 25 từ mỗi câu, Nhận định tối đa 35 từ mỗi câu.',
    into: 'Câu tiếng Việt ngắn: mỗi câu tối đa 50 từ, không kể tên riêng.',
  },
  // radar v4 (CPO 05/12/2026): Nhận định phải trả lời "điều này đổi gì cho người đọc".
  {
    legacy:
      'Nhận định trả lời: người làm sản phẩm AI/automation nên làm gì hay để ý gì, nhưng mở câu bằng điều cụ thể của chính tin.',
    into:
      'Nhận định phải trả lời: điều này đổi gì cho người đọc (người làm sản phẩm AI/automation): cơ hội, rủi ro, chi phí hay lựa chọn nào thay đổi. Mở câu bằng điều cụ thể của chính tin.',
  },
  {
    legacy:
      'Tin chính: nhận định dài hơn tin mục, trả lời vì sao người làm AI/automation nên để ý, nhưng mở bằng chi tiết thật của tin.',
    into:
      'Tin chính: nhận định dài hơn tin mục, nói rõ điều này đổi gì cho người đọc, nhưng mở bằng chi tiết thật của tin.',
  },
];

function dataBlockOf(promptText: string): string {
  const start = promptText.indexOf('<<<DATA\n') + '<<<DATA\n'.length;
  const end = promptText.lastIndexOf('\nDATA>>>');
  return promptText.slice(start, end);
}

test('migration: 20 bản ghi thật cho prompt tương đương giữa template cũ và template.json', () => {
  const rawRecords = readJson(join(MIGRATION_DIR, 'migration-records.json')) as Array<
    Omit<ComposeRecord, 'orgName'> & { orgName?: unknown }
  >;
  assert.equal(rawRecords.length, 20);
  const records: ComposeRecord[] = rawRecords.map((item) => ({
    ...item,
    orgName:
      typeof item.orgName === 'string'
        ? item.orgName
        : ((item.orgName as { name?: string } | undefined)?.name ?? null),
  }));
  const files = loadContentConfig();
  const unified = {
    item: files.templates.find((template) => template.section === 'item'),
    lead: files.templates.find((template) => template.section === 'lead'),
  };
  assert.ok(unified.item);
  assert.ok(unified.lead);
  const legacy = {
    item: parseLegacyTemplate(readJson(join(LEGACY_DIR, 'tin_muc.json')), 'tin_muc.json'),
    lead: parseLegacyTemplate(readJson(join(LEGACY_DIR, 'tin_chinh.json')), 'tin_chinh.json'),
  };

  const seenRules = new Set<string>();
  for (const recordItem of records) {
    const proposal: ComposeProposal = {
      id: null,
      sourceId: recordItem.sourceId,
      runId: `${recordItem.sourceId}@migration`,
      recordIds: [recordItem.recordId],
      entityId: null,
      entityName: recordItem.orgName ?? '',
      lane: 'event',
      tags: [],
      reason: null,
    };
    for (const section of ['item', 'lead'] as const) {
      const oldTemplate = legacy[section];
      const newTemplate = unified[section];
      assert.ok(newTemplate);
      const oldPrompt = buildComposePrompt({
        template: oldTemplate,
        proposal,
        records: [recordItem],
        genericNames: ['AI'],
      });
      const newPrompt = buildComposePrompt({
        template: newTemplate,
        proposal,
        records: [recordItem],
        genericNames: ['AI'],
      });

      // Cùng dữ liệu vào: khối DATA chỉ khác phần `template` (id/version/rules/output).
      const oldData = JSON.parse(dataBlockOf(oldPrompt.prompt)) as Record<string, unknown>;
      const newData = JSON.parse(dataBlockOf(newPrompt.prompt)) as Record<string, unknown>;
      delete oldData.template;
      delete newData.template;
      assert.deepEqual(newData, oldData, `dữ liệu vào giống nhau cho ${recordItem.recordId} (${section})`);

      // Trần độ dài giữ nguyên cho các phần cũ; `y_chinh` là phần mới (Việc 5).
      const oldSpecs = oldTemplate.output;
      const carried = Object.fromEntries(
        Object.entries(newTemplate.output).filter(([field]) => field in oldSpecs),
      );
      assert.deepEqual(carried, oldSpecs, `trần độ dài ${section} giữ nguyên`);
      if (section === 'item') {
        const keyPoints = newTemplate.output.y_chinh;
        assert.deepEqual(
          { min_items: keyPoints?.min_items, max_items: keyPoints?.max_items, max_chars: keyPoints?.max_chars },
          { min_items: 3, max_items: 6, max_chars: 140 },
          'item.y_chinh: 3–6 ý, mỗi ý tối đa 140 ký tự',
        );
      }

      // Mọi luật cũ vẫn còn trong prompt mới, hoặc nằm trong danh sách gộp cố ý.
      for (const rule of oldTemplate.rules) {
        seenRules.add(rule);
        if (newTemplate.rules.includes(rule)) continue;
        const merged = INTENTIONAL_MERGED_RULES.find((item) => item.legacy === rule);
        if (merged) {
          assert.ok(
            newTemplate.rules.includes(merged.into),
            `luật cũ "${rule}" được gộp thành "${merged.into}"`,
          );
          continue;
        }
        assert.fail(`luật cũ mất khỏi template mới: ${rule}`);
      }

      // Khối luật của vai Viết không chứa chữ của vai khác (khối ví dụ/DATA có
      // thể chứa chữ "Manager" của chức danh nguồn — không phải vai).
      const rulesStart = newPrompt.prompt.indexOf('Luật của template:');
      const rulesEnd = newPrompt.prompt.indexOf('Giới hạn độ dài');
      assert.ok(rulesStart > 0 && rulesEnd > rulesStart);
      const instructionPart = newPrompt.prompt.slice(rulesStart, rulesEnd).toLowerCase();
      for (const word of ['auditor', 'editor', 'manager']) {
        assert.ok(!instructionPart.includes(word), `prompt vai Viết không chứa "${word}" (${section})`);
      }
      assert.ok(!newPrompt.prompt.includes('Bạn là Auditor'));
      assert.ok(!newPrompt.prompt.includes('verifier_rules'));
    }
  }

  // Khác biệt cố ý: đúng bằng danh sách đã ghi, không phát sinh thêm.
  const unifiedItem = unified.item;
  assert.ok(unifiedItem);
  for (const rule of INTENTIONAL_ADDED_RULES) {
    assert.ok(unifiedItem.rules.includes(rule), `luật thêm cố ý có mặt: ${rule}`);
  }
  const oldItemRules = legacy.item.rules;
  const added = unifiedItem.rules.filter((rule) => !oldItemRules.includes(rule));
  assert.deepEqual(
    added.sort(),
    [...INTENTIONAL_ADDED_RULES].sort(),
    'chỉ thêm đúng các luật đã ghi trong báo cáo',
  );
  // Luật cũ chỉ được rời khỏi template khi đã ghi là gộp/thay cố ý (INTENTIONAL_MERGED_RULES).
  const removed = oldItemRules.filter(
    (rule) =>
      !unifiedItem.rules.includes(rule) &&
      !INTENTIONAL_MERGED_RULES.some((item) => item.legacy === rule && unifiedItem.rules.includes(item.into)),
  );
  assert.deepEqual(removed, [], 'tin_muc: không bỏ luật nào ngoài danh sách thay cố ý');
  assert.ok(seenRules.size >= 7, 'đã đi qua đủ bộ luật cũ');
});

test('migration: issue_intro/noi_ca_nhan/verifier giữ trần và luật riêng, tách khỏi prompt vai Viết', () => {
  const files = loadContentConfig();
  const legacy = {
    issue_intro: parseLegacyTemplate(readJson(join(LEGACY_DIR, 'mo_so.json')), 'mo_so.json'),
    noi_ca_nhan: parseLegacyTemplate(
      readJson(join(LEGACY_DIR, 'noi_ca_nhan.json')),
      'noi_ca_nhan.json',
    ),
    verifier: parseLegacyTemplate(readJson(join(LEGACY_DIR, 'kiem_cheo.json')), 'kiem_cheo.json'),
  };
  for (const section of ['issue_intro', 'noi_ca_nhan', 'verifier'] as const) {
    const template = files.templates.find((item) => item.section === section);
    assert.ok(template, `có template cho ${section}`);
    for (const [field, spec] of Object.entries(legacy[section].output)) {
      const fieldSpec: { max_chars?: number; max_items?: number } | undefined = template.output[field];
      assert.ok(fieldSpec, `${section}.${field} còn trong template mới`);
      assert.equal(fieldSpec.max_chars, spec.max_chars, `trần ký tự ${section}.${field} giữ nguyên`);
      assert.equal(fieldSpec.max_items, spec.max_items, `trần số mục ${section}.${field} giữ nguyên`);
    }
    // Luật riêng của section vẫn còn (gắn vào trường output), hoặc đã được luật
    // base phủ bằng câu rộng hơn — liệt kê đúng các trường hợp đó.
    const BASE_COVERED: { legacy: string; prefix: string }[] = [
      { legacy: 'Không dùng từ chỉ thời gian tương đối.', prefix: 'Không dùng từ chỉ thời gian tương đối' },
      { legacy: 'Không viết link.', prefix: 'Không viết link' },
      {
        legacy: 'Không xưng bạn/anh/chị trực tiếp, không câu mệnh lệnh.',
        prefix: 'Không xưng bạn/anh/chị',
      },
    ];
    for (const rule of legacy[section].rules) {
      if (section === 'verifier') break;
      if (template.rules.includes(rule)) continue;
      const covered = BASE_COVERED.find((item) => item.legacy === rule);
      if (covered) {
        assert.ok(
          template.rules.some((item) => item.startsWith(covered.prefix)),
          `luật "${rule}" được luật base phủ`,
        );
        continue;
      }
      assert.fail(`luật ${section} mất khỏi template mới: ${rule}`);
    }
  }
  const verifier = files.templates.find((item) => item.section === 'verifier');
  assert.ok(verifier);
  // F1 đổi luật đoạn chứng: nhiều đoạn chứng trên nhiều bản ghi; câu không số/tên
  // không cần đoạn chứng. Đây là khác biệt cố ý, ghi trong báo cáo.
  const INTENTIONAL_VERIFIER_CHANGES: { legacy: string; into: string }[] = [
    {
      legacy: 'Đoạn chứng phải là chuỗi con nguyên văn của đúng record.text đã tham chiếu.',
      into: 'chuỗi con nguyên văn của đúng trường chữ đã tham chiếu',
    },
    {
      legacy: 'Không có đoạn chứng hợp lệ thì câu là unsupported.',
      into: 'HỢP các đoạn chứng',
    },
  ];
  for (const rule of legacy.verifier.rules) {
    if (verifier.rules.includes(rule)) continue;
    const changed = INTENTIONAL_VERIFIER_CHANGES.find((item) => item.legacy === rule);
    if (changed) {
      assert.ok(
        verifier.rules.some((item) => item.includes(changed.into)),
        `luật kiểm chéo đổi cố ý: ${rule}`,
      );
      continue;
    }
    assert.fail(`luật kiểm chéo mất: ${rule}`);
  }
  // Prompt vai Viết không lẫn luật kiểm chéo.
  const item = files.templates.find((item) => item.section === 'item');
  assert.ok(item);
  assert.ok(!item.rules.includes('Đọc nguồn trước, chữ đã viết sau; không tin lời dẫn của vai Viết.'));
});
