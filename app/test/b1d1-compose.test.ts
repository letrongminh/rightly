import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { DEFAULT_MIGRATIONS_DIR, migrate } from '../src/db/migrate.ts';
import { applyComposedText, composeCard } from '../src/compose/index.ts';
import { llmTokensSpentToday } from '../src/compose/budget.ts';
import { createFakeComposeLlm, fakeVerifierText, isVerifierPrompt } from '../src/compose/fake.ts';
import { loadContentConfig, selectTemplate } from '../src/compose/templates.ts';
import { listComposeCandidates } from '../src/compose/proposal.ts';
import type { ComposeProposal, ComposeRecord } from '../src/compose/types.ts';
import { selectRecords } from '../src/select/select.ts';
import type { Llm } from '../src/select/select.ts';
import { createTempDb, seedSource } from './helpers.ts';

const T0 = new Date('2026-12-05T03:00:00.000Z');
const SOURCE = 'vnw';
const RUN = 'vnw-20261205T0300';

function insertRun(db: Db): void {
  seedSource(db, SOURCE);
  db.prepare(
    `INSERT INTO source_run (id, source_id, started_at)
     VALUES (?, ?, ?)`,
  ).run(RUN, SOURCE, T0.toISOString());
}

function insertRecord(
  db: Db,
  id: string,
  overrides: Partial<{
    title: string;
    text: string;
    quote: string;
    orgName: string;
    url: string;
    publishedAt: string;
    observedAt: string;
  }> = {},
): void {
  const observedAt = overrides.observedAt ?? '2026-12-05T02:00:00.000Z';
  db.prepare(
    `INSERT INTO source_record
       (record_id, source_id, external_id, content_version, content_hash, mapping_version,
        record_type, url, link_status, published_at, observed_at, title, text, quote, org_name,
        metrics_json, attrs_json, is_latest, created_at, external_key, run_id)
     VALUES (?, ?, ?, 1, 'hash', 'vnw@test', 'job_post', ?, 'verified', ?, ?, ?, ?, ?, ?,
             '{}', '{}', 1, ?, ?, ?)`,
  ).run(
    id,
    SOURCE,
    id.split(':')[1] ?? id,
    overrides.url ?? 'https://www.vietnamworks.com/job-2127650-jv',
    overrides.publishedAt ?? '2026-12-04T02:00:00.000Z',
    observedAt,
    overrides.title ?? 'Business Development Manager - AI Solutions for Businesses',
    overrides.text ??
      'The role: You will be one of the first sales hires in our AI business. Your mission is to acquire and sign new clients.',
    overrides.quote ?? 'You will be one of the first sales hires in our AI business.',
    overrides.orgName ?? 'Silkwires Digital Agency',
    observedAt,
    id,
    RUN,
  );
}

function insertProposal(db: Db, recordIds: string[], id = 1): void {
  db.prepare(
    `INSERT INTO selection_proposal
       (id, source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json, publish,
        reason, confidence, status, prompt_version, model_version, created_at)
     VALUES (?, ?, ?, ?, NULL, 'Silkwires Digital Agency', 'event', '[]', 1, 'lý do', 0.8,
             'proposed', 'pv-1', 'fake', ?)`,
  ).run(id, SOURCE, RUN, JSON.stringify(recordIds), T0.toISOString());
}

function proposalOf(recordIds: string[], id: number | null = null): ComposeProposal {
  return {
    id,
    sourceId: SOURCE,
    runId: RUN,
    recordIds,
    entityId: null,
    entityName: 'Silkwires Digital Agency',
    lane: 'event',
    tags: [],
    reason: 'lý do',
  };
}

function recordOf(overrides: Partial<ComposeRecord> = {}): ComposeRecord {
  return {
    recordId: 'vnw:2127650:1:vnw@2026-12-01',
    sourceId: SOURCE,
    title: 'Business Development Manager - AI Solutions for Businesses',
    text: 'You will be one of the first sales hires in our AI business.',
    quote: 'You will be one of the first sales hires in our AI business.',
    orgName: 'Silkwires Digital Agency',
    url: 'https://www.vietnamworks.com/job-2127650-jv',
    publishedAt: '2026-12-04T02:00:00.000Z',
    observedAt: '2026-12-05T02:00:00.000Z',
    eventTypes: ['hiring'],
    ...overrides,
  };
}

function sentence(text: string, recordId = 'r1', field = 'title') {
  return {
    text,
    value_refs: [{ record_id: recordId, field }],
    entity_refs: ['e1'],
    negated: false,
  };
}

function output(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    tieu_de: {
      text: 'Silkwires tuyển người bán đầu tiên cho mảng AI',
      value_refs: [{ record_id: 'r1', field: 'title' }],
      entity_refs: ['e1'],
      negated: false,
    },
    // Tóm tắt khác tiêu đề (luật tiêu đề không chép câu Tóm tắt, CPO 05/12/2026).
    tom_tat: [sentence('Agency này cần người bán đầu tiên cho mảng giải pháp AI.')],
    nhan_dinh: [sentence('Đội làm sản phẩm AI nên xem cách agency này xây kênh bán.', 'r1', 'text')],
    ...overrides,
  });
}

function llmOf(texts: string[]): { llm: Llm; prompts: string[] } {
  const prompts: string[] = [];
  let index = 0;
  return {
    prompts,
    llm: async (prompt: string) => {
      prompts.push(prompt);
      if (isVerifierPrompt(prompt)) {
        // Lượt kiểm chéo: trả phán quyết giả để không đụng tới kịch bản viết.
        return { text: fakeVerifierText(prompt), tokensIn: 100, tokensOut: 50 };
      }
      const text = texts[Math.min(index, texts.length - 1)] ?? '';
      index += 1;
      return { text, tokensIn: 100, tokensOut: 50 };
    },
  };
}

function insertCard(db: Db, id = 1): void {
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at)
     VALUES ('e-silk', 'company', 'Silkwires Digital Agency', ?, ?)`,
  ).run(T0.toISOString(), T0.toISOString());
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, status, first_at, last_at, n_events,
                        computed_at)
     VALUES ('story:silk:2026-W49', '2026-W49', 7, 'new', ?, ?, 1, ?)`,
  ).run(T0.toISOString(), T0.toISOString(), T0.toISOString());
  db.prepare(
    `INSERT INTO card
       (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
        tags_json, score, card_version, selected_by, status, published_at, created_at, updated_at)
     VALUES (?, 'e-silk', 'story:silk:2026-W49', NULL, NULL, NULL, '[]', 'event', '[]', 1,
             'v0', 'llm', 'published', ?, ?, ?)`,
  ).run(id, T0.toISOString(), T0.toISOString(), T0.toISOString());
}

// ===== Migration 008 =====

test('008: giữ UNIQUE + chỉ mục, nhận compose_deferred/deferred, agent_action chỉ thêm', (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');

  // Upsert thật của select.ts vẫn chạy trên bảng dựng lại.
  const sql = `INSERT INTO selection_proposal
      (source_id, run_id, record_ids_json, entity_name, status, prompt_version, model_version, created_at)
    VALUES (?, ?, '["r1"]', 'A', 'proposed', 'pv', 'm', ?)
    ON CONFLICT (source_id, prompt_version, record_ids_json) DO NOTHING`;
  db.prepare(sql).run(SOURCE, RUN, T0.toISOString());
  db.prepare(sql).run(SOURCE, RUN, T0.toISOString());
  assert.equal(
    (db.prepare('SELECT COUNT(*) AS n FROM selection_proposal').get() as { n: number }).n,
    1,
    'UNIQUE (source_id, prompt_version, record_ids_json) được giữ',
  );

  const indexes = (db.prepare('PRAGMA index_list(selection_proposal)').all() as { name: string }[]).map(
    (row) => row.name,
  );
  assert.ok(indexes.includes('idx_selection_proposal_run'));
  assert.ok(indexes.includes('idx_selection_proposal_entity'));
  const composeIndexes = (
    db.prepare('PRAGMA index_list(compose_batch)').all() as { name: string }[]
  ).map((row) => row.name);
  assert.ok(composeIndexes.includes('idx_compose_batch_created'));
  assert.ok(composeIndexes.includes('idx_compose_batch_card'));
  assert.ok(composeIndexes.includes('idx_compose_batch_proposal'));

  db.prepare("UPDATE selection_proposal SET status = 'compose_deferred'").run();
  db.prepare(
    `INSERT INTO compose_batch (status, created_at) VALUES ('deferred', ?)`,
  ).run(T0.toISOString());
  assert.throws(
    () => db.prepare("UPDATE selection_proposal SET status = 'banana'").run(),
    /CHECK constraint failed/,
  );

  const actionId = db
    .prepare(
      `INSERT INTO agent_action (role, action, created_at) VALUES ('writer', 'compose', ?)`,
    )
    .run(T0.toISOString()).lastInsertRowid;
  assert.throws(
    () => db.prepare('UPDATE agent_action SET role = ? WHERE id = ?').run('editor', actionId),
    /append-only/,
  );
  assert.throws(
    () => db.prepare('DELETE FROM agent_action WHERE id = ?').run(actionId),
    /append-only/,
  );

  for (const table of ['model_binding', 'template_active', 'issue_skipped', 'issue_correction']) {
    assert.ok(
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(table),
      `có bảng ${table}`,
    );
  }
});

// ===== Một đường trọn: đề xuất → chữ LLM → thẻ =====

test('compose: một template chạy trọn từ đề xuất tới thẻ text_origin=llm', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  insertCard(db);

  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm: createFakeComposeLlm(),
    auditorLlm: createFakeComposeLlm(),
    auditorModel: 'qwen-auditor',
    now: T0,
    modelVersion: 'fake-compose',
    section: 'item',
  });
  assert.equal(result.status, 'published-ready');
  if (result.status !== 'published-ready') return;

  const batch = db
    .prepare("SELECT * FROM compose_batch WHERE template_id = 'radar' ORDER BY id DESC LIMIT 1")
    .get() as {
    status: string;
    template_id: string;
    prompt_hash: string;
    tokens_in: number;
    tokens_out: number;
  };
  assert.equal(batch.status, 'ok');
  assert.equal(batch.template_id, 'radar');
  assert.ok(batch.prompt_hash.length > 0);
  assert.ok(batch.tokens_in + batch.tokens_out > 0);

  const action = db
    .prepare("SELECT * FROM agent_action WHERE role = 'writer' ORDER BY id DESC LIMIT 1")
    .get() as {
    role: string;
    attempt: number;
    raw_output_text: string;
    raw_output_hash: string;
    template_id: string;
    template_version: number;
  };
  assert.equal(action.role, 'writer');
  assert.equal(action.attempt, 0);
  assert.ok(action.raw_output_text.length > 0);
  assert.ok(action.raw_output_hash.length > 0);
  assert.equal(action.template_id, 'radar');
  assert.equal(action.template_version, 10);

  const cost = db
    .prepare("SELECT * FROM cost_event WHERE origin = 'compose'")
    .all() as { run_id: string | null; quantity: number; actor_id: string }[];
  assert.ok(cost.length >= 1, 'mỗi lượt gọi LLM (viết + kiểm chéo) một dòng chi phí');
  assert.ok(cost.every((row) => row.run_id === null));
  assert.ok(cost.every((row) => row.quantity > 0));
  assert.ok(
    cost.some((row) => row.actor_id === 'qwen-auditor'),
    'dòng chi phí của Auditor mang model Qwen',
  );
  // Kiểm chéo có dòng agent_action riêng, cùng ngân sách ngày.
  const verifierAction = db
    .prepare("SELECT * FROM agent_action WHERE role = 'auditor' ORDER BY id DESC LIMIT 1")
    .get() as { action: string; outcome: string; decision_json: string } | undefined;
  assert.ok(verifierAction, 'có agent_action của vai auditor');
  assert.equal(verifierAction?.action, 'cross_check');
  assert.equal(verifierAction?.outcome, 'accepted');
  assert.ok(
    verifierAction?.decision_json.includes('auditor:qwen-auditor'),
    'agent_action ghi audited_by',
  );
  assert.equal(result.auditedBy, 'auditor:qwen-auditor');

  applyComposedText(db, 1, result, { now: T0 });
  const card = db.prepare('SELECT * FROM card WHERE id = 1').get() as {
    headline_vi: string;
    body_vi: string;
    consequence_vi: string;
    text_origin: string;
    template_id: string;
    prompt_hash: string;
  };
  assert.equal(card.text_origin, 'llm');
  assert.equal(card.headline_vi, result.text.tieuDe);
  assert.equal(card.body_vi, result.text.tomTat);
  assert.equal(card.consequence_vi, result.text.nhanDinh);
  assert.equal(card.template_id, 'radar');
  assert.equal(card.prompt_hash, result.promptHash);
});

test('compose --dry: che email/SĐT trong DATA, không gọi LLM', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01', {
    text: 'Liên hệ a@b.com hoặc 0912345678 <script>alert(1)</script> để ứng tuyển.',
  });
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm: async () => {
      throw new Error('không được gọi LLM khi dry');
    },
    now: T0,
    dryRun: true,
    records: [
      recordOf({
        text: 'Liên hệ a@b.com hoặc 0912345678 <script>alert(1)</script> để ứng tuyển.',
      }),
    ],
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'dry_run');
  assert.ok(result.prompt);
  assert.ok(result.prompt?.includes('[email]'));
  assert.ok(result.prompt?.includes('[sđt]'));
  assert.ok(!result.prompt?.includes('a@b.com'));
  assert.ok(!result.prompt?.includes('0912345678'));
  assert.ok(result.prompt?.includes('\\u003cscript\\u003e'), 'thẻ trong DATA bị thoát');
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM compose_batch').get() as { n: number }).n, 0);
});

// ===== Bộ kiểm B1d1: mỗi luật một ca trượt =====

test('kiểm shape: thiếu tham chiếu → hoãn, không đăng', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const { llm } = llmOf([
    JSON.stringify({
      tieu_de: { text: 'Silkwires tuyển người bán', entity_refs: ['e1'] },
      tom_tat: [sentence('Silkwires tuyển người bán đầu tiên cho mảng AI.')],
      nhan_dinh: [sentence('Đội làm sản phẩm AI nên xem tín hiệu này.')],
    }),
  ]);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm,
    now: T0,
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'shape');
  assert.ok(result.issues.some((issue) => issue.check === 'shape'));
});

test('kiểm độ dài: tiêu đề quá 90 ký tự → hoãn', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const { llm } = llmOf([
    output({
      tieu_de: {
        text: 'Silkwires tuyển người bán đầu tiên cho mảng giải pháp AI và mở rộng sang nhà hàng khách sạn bán lẻ sản xuất',
        value_refs: [{ record_id: 'r1', field: 'title' }],
        entity_refs: ['e1'],
        negated: false,
      },
    }),
  ]);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm,
    now: T0,
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'length');
});

test('kiểm giọng: cụm bị cấm và dấu "!" → hoãn', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const { llm } = llmOf([
    output({
      nhan_dinh: [sentence('Đây là cú đột phá của thị trường AI!')],
    }),
  ]);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm,
    now: T0,
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'voice');
  assert.ok(result.issues.some((issue) => issue.message.includes('đột phá')));
});

test('kiểm link: URL trong chữ → hoãn', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const { llm } = llmOf([
    output({
      tom_tat: [sentence('Xem thêm tại https://example.com/tin-tuc để biết chi tiết.')],
    }),
  ]);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm,
    now: T0,
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'link');
});

test('kiểm ngôn ngữ: chữ tiếng Anh chỉ cảnh báo, vẫn đăng', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const english = {
    text: 'Silkwires builds AI sales teams for restaurants and hotels.',
    value_refs: [{ record_id: 'r1', field: 'text' }],
    entity_refs: ['e1'],
    negated: false,
  };
  const { llm } = llmOf([
    JSON.stringify({
      tieu_de: english,
      tom_tat: [{ ...english, text: 'The agency hires its first seller for AI work.' }],
      nhan_dinh: [english],
    }),
  ]);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01']), {
    llm,
    auditorLlm: llm,
    now: T0,
  });
  assert.equal(result.status, 'published-ready');
  if (result.status !== 'published-ready') return;
  const language = result.checks.find((check) => check.name === 'language');
  assert.ok(language);
  assert.equal(language?.blocking, false);
  assert.equal(language?.passed, true);
  assert.ok(language?.issues.some((issue) => issue.warning === true));
  assert.ok(
    (db.prepare("SELECT COUNT(*) AS n FROM compose_check WHERE check_name = 'language'").get() as {
      n: number;
    }).n > 0,
  );
});

test('kiểm tuổi tin: sự kiện cũ hơn 14 ngày → hoãn ngay, không sửa 2 vòng', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01', {
    publishedAt: '2026-11-01T02:00:00.000Z',
  });
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const { llm, prompts } = llmOf([output()]);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01'], 1), {
    llm,
    now: T0,
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'event_age');
  assert.equal(prompts.length, 1, 'lỗi dữ liệu không sửa bằng cách viết lại');
  const row = db
    .prepare('SELECT status, defer_count, last_error_json FROM selection_proposal WHERE id = 1')
    .get() as { status: string; defer_count: number; last_error_json: string };
  assert.equal(row.status, 'compose_deferred');
  assert.equal(row.defer_count, 1);
  assert.ok(row.last_error_json.includes('event_age'));
});

// ===== Vòng sửa và hoãn =====

test('sửa tối đa 2 vòng: 3 lần gọi, vẫn trượt thì compose_deferred (không chữ mẫu)', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const { llm, prompts } = llmOf(['không phải JSON', 'vẫn không phải JSON', 'vẫn sai']);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01'], 1), {
    llm,
    now: T0,
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'shape');
  assert.equal(prompts.length, 3, '1 lượt viết + 2 lượt sửa');
  assert.ok(prompts[1]?.includes('LẦN VIẾT TRƯỚC BỊ TỪ CHỐI'));
  assert.ok(prompts[1]?.includes('không phải JSON'));

  const batches = db.prepare('SELECT status FROM compose_batch ORDER BY id').all() as {
    status: string;
  }[];
  assert.equal(batches.filter((batch) => batch.status === 'ok').length, 3);
  assert.equal(batches.filter((batch) => batch.status === 'deferred').length, 1);

  const actions = db.prepare('SELECT role, attempt, outcome FROM agent_action ORDER BY id').all() as {
    role: string;
    attempt: number;
    outcome: string | null;
  }[];
  assert.deepEqual(
    actions.map((action) => [action.role, action.attempt]),
    [
      ['writer', 0],
      ['repair', 1],
      ['repair', 2],
      ['writer', 2],
    ],
  );
  assert.equal(actions[3]?.outcome, 'deferred');

  const proposal = db
    .prepare('SELECT status, defer_count, next_retry_at, last_error_json FROM selection_proposal WHERE id = 1')
    .get() as {
    status: string;
    defer_count: number;
    next_retry_at: string | null;
    last_error_json: string;
  };
  assert.equal(proposal.status, 'compose_deferred');
  assert.equal(proposal.defer_count, 1);
  assert.ok(proposal.next_retry_at);
  assert.ok(proposal.last_error_json.includes('bad_json'));
  assert.equal(
    (db.prepare('SELECT COUNT(*) AS n FROM card WHERE text_origin IS NOT NULL').get() as { n: number })
      .n,
    0,
    'không có nhánh chữ mẫu, không ghi đè thẻ',
  );
});

test('sửa thành công ở vòng 2: chữ đạt kiểm được dùng', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  const { llm, prompts } = llmOf(['bad json', output()]);
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01'], 1), {
    llm,
    auditorLlm: llm,
    now: T0,
  });
  assert.equal(result.status, 'published-ready');
  assert.equal(
    prompts.filter((prompt) => !isVerifierPrompt(prompt)).length,
    2,
    'hai lượt viết: một hỏng, một sửa xong',
  );
  const proposal = db
    .prepare('SELECT status, defer_count FROM selection_proposal WHERE id = 1')
    .get() as { status: string; defer_count: number };
  assert.equal(proposal.status, 'proposed');
  assert.equal(proposal.defer_count, 0);
});

// ===== Ngân sách chia cứng =====

test('ngân sách: select không ăn phần giữ chỗ của compose', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  db.prepare(
    `INSERT INTO select_batch
       (source_id, run_id, prompt_version, model_version, n_records, tokens_in, tokens_out,
        status, created_at)
     VALUES (?, ?, 'pv', 'm', 1, 300, 200, 'ok', ?)`,
  ).run(SOURCE, RUN, T0.toISOString());

  let calls = 0;
  const result = await selectRecords(
    db,
    {
      sourceId: SOURCE,
      runId: RUN,
      records: [
        {
          recordId: 'vnw:2127650:1:vnw@2026-12-01',
          sourceId: SOURCE,
          title: 'Business Development Manager',
          text: 'You will be one of the first sales hires in our AI business.',
          orgName: 'Silkwires Digital Agency',
          url: 'https://www.vietnamworks.com/job-2127650-jv',
          publishedAt: '2026-12-04T02:00:00.000Z',
          observedAt: '2026-12-05T02:00:00.000Z',
        },
      ],
    },
    {
      llm: async () => {
        calls += 1;
        return { text: '{"cards":[]}', tokensIn: 1, tokensOut: 1 };
      },
      packId: 'tu-van-ai',
      now: T0,
      select: { maxTokensPerDay: 1000 },
      compose: { reserveTokens: 600 },
    },
  );
  assert.equal(result.stoppedReason, 'max_tokens_per_day');
  assert.equal(calls, 0, 'đã chạm trần select (1000 − 600) trước khi gọi LLM');
  assert.equal(llmTokensSpentToday(db, '2026-12-05'), 500);
});

test('ngân sách: token compose không làm select dừng (select chỉ so token của chính nó)', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  // Compose đã tiêu 900 token (dưới phần giữ chỗ 1000); select chưa tiêu gì.
  db.prepare(
    `INSERT INTO compose_batch (status, tokens_in, tokens_out, created_at) VALUES ('ok', 600, 300, ?)`,
  ).run(T0.toISOString());
  let calls = 0;
  const result = await selectRecords(
    db,
    {
      sourceId: SOURCE,
      runId: RUN,
      records: [
        {
          recordId: 'vnw:2127650:1:vnw@2026-12-01',
          sourceId: SOURCE,
          title: 'Business Development Manager',
          text: 'You will be one of the first sales hires in our AI business.',
          orgName: 'Silkwires Digital Agency',
          url: 'https://www.vietnamworks.com/job-2127650-jv',
          publishedAt: '2026-12-04T02:00:00.000Z',
          observedAt: '2026-12-05T02:00:00.000Z',
        },
      ],
    },
    {
      llm: async () => {
        calls += 1;
        return { text: '{"cards":[]}', tokensIn: 1, tokensOut: 1 };
      },
      packId: 'tu-van-ai',
      now: T0,
      select: { maxTokensPerDay: 1500 },
      compose: { reserveTokens: 1000 },
    },
  );
  assert.equal(calls, 1, 'trần select 500 còn nguyên dù tổng đã dùng 900');
  assert.notEqual(result.stoppedReason, 'max_tokens_per_day');
});

test('ngân sách: compose hết phần giữ chỗ → hoãn budget, không gọi LLM', async (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  db.prepare(
    `INSERT INTO compose_batch (proposal_id, status, tokens_in, tokens_out, created_at)
     VALUES (1, 'ok', 400, 200, ?)`,
  ).run(T0.toISOString());

  let calls = 0;
  const result = await composeCard(db, proposalOf(['vnw:2127650:1:vnw@2026-12-01'], 1), {
    llm: async () => {
      calls += 1;
      return { text: output(), tokensIn: 1, tokensOut: 1 };
    },
    now: T0,
    compose: { reserveTokens: 600 },
  });
  assert.equal(result.status, 'deferred');
  if (result.status !== 'deferred') return;
  assert.equal(result.reason, 'budget');
  assert.equal(calls, 0);
  const proposal = db
    .prepare('SELECT status, last_error_json FROM selection_proposal WHERE id = 1')
    .get() as { status: string; last_error_json: string };
  assert.equal(proposal.status, 'compose_deferred');
  assert.ok(proposal.last_error_json.includes('budget'));
  assert.equal(
    (db.prepare("SELECT COUNT(*) AS n FROM compose_batch WHERE status = 'deferred'").get() as {
      n: number;
    }).n,
    1,
  );
});

test('template có ví dụ thật trong data/ và generic_names đọc được', () => {
  const files = loadContentConfig();
  assert.equal(files.templates.length, 6, 'một section một template trong file radar');
  for (const template of files.templates) {
    assert.equal(template.id, 'radar');
  }
  const withExamples = files.templates.filter((template) => template.examples.length > 0);
  assert.ok(withExamples.length > 0, 'có section mang ví dụ thật');
  const example = withExamples[0]?.examples[0];
  assert.ok(example?.source?.quote);
  assert.ok(example?.source?.url);
  assert.ok(example?.selection_key, 'ví dụ có khoá chọn tune/holdout');
  assert.ok(files.genericNames.includes('AI'));
});

test('hàng đợi: tin đã hoãn chỉ thử lại khi tới next_retry_at', (t) => {
  const { db } = createTempDb(t);
  insertRun(db);
  insertRecord(db, 'vnw:2127650:1:vnw@2026-12-01');
  insertProposal(db, ['vnw:2127650:1:vnw@2026-12-01']);
  db.prepare(
    `UPDATE selection_proposal
        SET status = 'compose_deferred', defer_count = 1, next_retry_at = ?
      WHERE id = 1`,
  ).run('2026-12-05T04:00:00.000Z');

  assert.equal(
    listComposeCandidates(db, { now: new Date('2026-12-05T03:30:00.000Z') }).length,
    0,
    'chưa tới hạn thì không thử lại',
  );
  assert.equal(
    listComposeCandidates(db, { now: new Date('2026-12-05T04:00:00.000Z') }).length,
    1,
    'tới hạn thì vào hàng đợi',
  );
});

test('008 nâng cấp từ 007: giữ dòng của selection_proposal, compose_batch, compose_check', (t) => {
  const { db } = createTempDb(t, { migrate: false });
  const dir = mkdtempSync(join(tmpdir(), 'rightly-mig-008-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  for (const file of readdirSync(DEFAULT_MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b))) {
    if (file >= '008_agentic.sql') continue;
    copyFileSync(join(DEFAULT_MIGRATIONS_DIR, file), join(dir, file));
  }
  migrate(db, dir); // 001–007

  insertRun(db);
  const sql = `INSERT INTO selection_proposal
      (source_id, run_id, record_ids_json, entity_name, status, prompt_version, model_version,
       created_at)
    VALUES (?, ?, '["r1"]', 'A', 'published', 'pv', 'm', ?)`;
  db.prepare(sql).run(SOURCE, RUN, T0.toISOString());
  db.prepare(
    `INSERT INTO compose_batch (proposal_id, status, tokens_in, tokens_out, created_at)
     VALUES (1, 'ok', 10, 5, ?)`,
  ).run(T0.toISOString());
  db.prepare(
    `INSERT INTO compose_check (compose_batch_id, check_name, created_at)
     VALUES (1, 'voice', ?)`,
  ).run(T0.toISOString());

  copyFileSync(join(DEFAULT_MIGRATIONS_DIR, '008_agentic.sql'), join(dir, '008_agentic.sql'));
  assert.deepEqual(migrate(db, dir).applied, ['008_agentic.sql'], 'chỉ áp 008');

  const proposal = db
    .prepare('SELECT id, status, defer_count FROM selection_proposal')
    .get() as { id: number; status: string; defer_count: number };
  assert.equal(proposal.status, 'published');
  assert.equal(proposal.defer_count, 0);
  const batch = db
    .prepare('SELECT id, status, tokens_in FROM compose_batch')
    .get() as { id: number; status: string; tokens_in: number };
  assert.equal(batch.status, 'ok');
  assert.equal(batch.tokens_in, 10);
  const check = db
    .prepare('SELECT compose_batch_id, check_name FROM compose_check')
    .get() as { compose_batch_id: number; check_name: string };
  assert.equal(check.compose_batch_id, 1);
  assert.equal(check.check_name, 'voice');
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
});

test('chọn template: một file phủ mọi section, templateId tường minh bám section của nó', (t) => {
  const { db } = createTempDb(t);
  const files = loadContentConfig();
  assert.equal(
    selectTemplate(db, files, { section: 'item', eventType: 'funding', lane: 'event' })?.section,
    'item',
    'chưa có con trỏ thì dùng section mặc định',
  );
  assert.equal(
    selectTemplate(db, files, { section: 'lead', eventType: 'funding', lane: 'event' })?.section,
    'lead',
  );
  assert.equal(
    selectTemplate(db, files, { section: 'item', templateId: 'tin_muc' })?.section,
    'item',
    'tên template cũ tin_muc vẫn trỏ đúng section item',
  );
  assert.equal(
    selectTemplate(db, files, { section: 'verifier' })?.section,
    'verifier',
    'section verifier có template riêng, không lẫn vào prompt vai Viết',
  );
});
