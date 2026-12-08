import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DEFAULT_MIGRATIONS_DIR, migrate } from '../src/db/migrate.ts';
import type { Db } from '../src/db/connect.ts';
import { openDb } from '../src/db/connect.ts';
import { closeIssue } from '../src/publish/issue.ts';
import {
  briefSentenceIssues,
  createFakeBriefLlm,
  MAX_BRIEF_ATTEMPTS,
  writeIssueBrief,
  writeMissingBriefs,
} from '../src/publish/brief.ts';
import type { BriefCardText, BriefSentenceOptions } from '../src/publish/brief.ts';
import { getClosedIssue, issueBriefView, parseOpening } from '../src/reader/data.ts';
import { readingMinutes } from '../src/reader/format.ts';
import type { Llm } from '../src/select/select.ts';
import { createTempDb } from './helpers.ts';
import { workerConfig } from './worker-helpers.ts';

// 07:50 giờ VN ngày 08/12/2026 — sau giờ chốt 07:45.
const AFTER_CLOSE = new Date('2026-12-08T00:50:00.000Z');
const AT = '2026-12-07T00:00:00.000Z';

/* ---------------------------------- dựng dữ liệu ---------------------------------- */

interface CardInput {
  id: number;
  source?: string;
  score?: number;
  lane?: string;
  headline: string;
  body: string;
  consequence: string;
}

const seededSources = new Set<string>();

function seedSource(db: Db, id: string): void {
  if (seededSources.has(`${db.name}:${id}`)) return;
  db.prepare(
    `INSERT OR IGNORE INTO source (id, name, tier, kind, config_json, created_at, updated_at)
     VALUES (?, ?, 'green', 'api', '{}', ?, ?)`,
  ).run(id, id, AT, AT);
  seededSources.add(`${db.name}:${id}`);
}

function seedCard(db: Db, input: CardInput): void {
  const source = input.source ?? 'ph';
  seedSource(db, source);
  const recordId = `${source}:ext-${input.id}:1:m1`;
  db.prepare(`INSERT INTO entity (id, kind, name, created_at, updated_at) VALUES (?, 'product', ?, ?, ?)`).run(
    `ent-${input.id}`,
    `Thực thể ${input.id}`,
    AT,
    AT,
  );
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id, status,
       first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES (?, '2026-W50', 30, '[]', NULL, 'new', ?, ?, 1, '[]', 50, ?)`,
  ).run(`story-${input.id}`, AT, AT, AT);
  db.prepare(
    `INSERT INTO source_record (record_id, source_id, content_version, content_hash, mapping_version, record_type,
       url, link_status, published_at, observed_at, title, quote, external_key, created_at)
     VALUES (?, ?, 1, ?, 'm1', 'launch', ?, 'verified', ?, ?, ?, 'trích', ?, ?)`,
  ).run(
    recordId,
    source,
    `hash-${input.id}`,
    `https://example.com/${input.id}`,
    AT,
    AT,
    input.headline,
    `ext-${input.id}`,
    AT,
  );
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, 'llm', 'published', NULL, ?, ?, ?, 'llm', 'radar', 6)`,
  ).run(
    input.id,
    `ent-${input.id}`,
    `story-${input.id}`,
    input.headline,
    input.body,
    input.consequence,
    JSON.stringify([recordId]),
    input.lane ?? 'product',
    input.score ?? 50,
    `v-${input.id}`,
    AT,
    AT,
    AT,
  );
}

const CARDS: CardInput[] = [
  {
    id: 1,
    score: 90,
    headline: 'Sapo tuyển 2 vị trí bán hàng cho thị trường AI',
    body: 'Sapo phục vụ 1.000 doanh nghiệp và mở 3 văn phòng.',
    consequence: 'Đội bán hàng của Sapo tăng gấp đôi.',
  },
  {
    id: 2,
    source: 'hn',
    lane: 'event',
    score: 80,
    headline: 'Haravan ra gói quản lý bán hàng 99 nghìn đồng mỗi tháng',
    body: 'Haravan nhắm 5.000 cửa hàng nhỏ chưa dùng phần mềm.',
    consequence: 'Giá gói thấp hơn mức 200 nghìn đồng phổ biến.',
  },
  {
    id: 3,
    source: 'g2',
    score: 70,
    headline: 'Base ra mắt trợ lý AI cho 12.000 cửa hàng',
    body: 'Base thêm trợ lý trả lời khách trong 4 giây.',
    consequence: 'Cửa hàng giảm 30% thời gian trả lời.',
  },
];

function seedCards(db: Db, cards: CardInput[] = CARDS): void {
  for (const card of cards) seedCard(db, card);
}

function closedIssueWith(db: Db, cards: CardInput[] = CARDS): number {
  seedCards(db, cards);
  const closed = closeIssue(db, workerConfig(), AFTER_CLOSE);
  assert.equal(closed.status, 'closed');
  return closed.issueNo ?? 0;
}

/* ---------------------------------- tiện ích kiểm ---------------------------------- */

const SENTENCE_OPTIONS: BriefSentenceOptions = {
  maxChars: 200,
  genericNames: ['AI'],
  bannedPhrases: ['đột phá'],
};

function briefCard(input: { position: number; cardId: number; headline: string; body: string; consequence?: string }): BriefCardText {
  return {
    position: input.position,
    cardId: input.cardId,
    headline: input.headline,
    summary: input.body,
    insight: input.consequence ?? '',
  };
}

function scriptedBrief(
  responses: { title?: unknown; items?: unknown; pattern?: unknown }[],
): { llm: Llm; prompts: string[] } {
  const prompts: string[] = [];
  let index = 0;
  const llm: Llm = async (prompt) => {
    prompts.push(prompt);
    const response = responses[Math.min(index, responses.length - 1)] ?? {};
    index += 1;
    return { text: JSON.stringify(response), tokensIn: 10, tokensOut: 5 };
  };
  return { llm, prompts };
}

function issueRow(db: Db, issueNo: number) {
  return db
    .prepare(
      `SELECT title_vi, opening_json, brief_model, brief_at, brief_attempts
         FROM issue WHERE issue_no = ?`,
    )
    .get(issueNo) as {
    title_vi: string | null;
    opening_json: string | null;
    brief_model: string | null;
    brief_at: string | null;
    brief_attempts: number;
  };
}

/* ---------------------------------- migration 014 ---------------------------------- */

test('014 trên DB mới: đủ cột tiêu đề + phần mở, mặc định 0 lượt', (t) => {
  const { db } = createTempDb(t);
  const columns = (db.prepare('PRAGMA table_info(issue)').all() as { name: string }[]).map((row) => row.name);
  for (const name of ['title_vi', 'opening_json', 'brief_model', 'brief_at', 'brief_attempts']) {
    assert.ok(columns.includes(name), `issue có cột ${name}`);
  }
  assert.ok(columns.includes('intro_vi'), 'giữ intro_vi cho số cũ');
  db.prepare('INSERT INTO issue (issue_no, day_vn, created_at) VALUES (1, ?, ?)').run('2026-12-08', AT);
  const row = issueRow(db, 1);
  assert.equal(row.title_vi, null);
  assert.equal(row.opening_json, null);
  assert.equal(row.brief_attempts, 0);
});

test('014 chạy tiếp trên DB đã có 001–013: giữ dòng issue cũ, thêm cột mới', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-brief-mig-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const oldDir = join(dir, 'old');
  mkdirSync(oldDir);
  for (const name of readdirSync(DEFAULT_MIGRATIONS_DIR)) {
    if (name.endsWith('.sql') && name < '014_issue_brief.sql') {
      copyFileSync(join(DEFAULT_MIGRATIONS_DIR, name), join(oldDir, name));
    }
  }
  const db = openDb(join(dir, 'upgrade.db'), { busyTimeoutMs: 500 });
  t.after(() => db.close());
  migrate(db, oldDir);
  db.prepare('INSERT INTO issue (issue_no, day_vn, closed_at, created_at) VALUES (7, ?, ?, ?)').run(
    '2026-12-01',
    AT,
    AT,
  );

  const result = migrate(db, DEFAULT_MIGRATIONS_DIR);
  assert.ok(result.applied.includes('014_issue_brief.sql'));
  const row = issueRow(db, 7);
  assert.equal(row.title_vi, null, 'số cũ không bị viết tiêu đề thay');
  assert.equal(row.opening_json, null);
  assert.equal(row.brief_attempts, 0);
});

/* ---------------------------------- kiểm từng câu ---------------------------------- */

test('câu tin chỉ dùng số và tên của chính tin đó; câu mẫu hình dùng tin đã nêu', () => {
  const card1 = briefCard({
    position: 1,
    cardId: 1,
    headline: CARDS[0]!.headline,
    body: CARDS[0]!.body,
    consequence: CARDS[0]!.consequence,
  });
  const card2 = briefCard({
    position: 2,
    cardId: 2,
    headline: CARDS[1]!.headline,
    body: CARDS[1]!.body,
    consequence: CARDS[1]!.consequence,
  });

  assert.deepEqual(briefSentenceIssues('Sapo phục vụ 1.000 doanh nghiệp và mở 3 văn phòng.', [card1], SENTENCE_OPTIONS), []);
  assert.ok(
    briefSentenceIssues('Sapo gọi vốn 5 triệu USD.', [card1], SENTENCE_OPTIONS).some((issue) => /số "5"/u.test(issue)),
    'số không có trong tin bị chặn',
  );
  assert.ok(
    briefSentenceIssues('Haravan mở gói 99 nghìn đồng.', [card1], SENTENCE_OPTIONS).some((issue) =>
      /tên "Haravan"/u.test(issue),
    ),
    'tên của tin khác bị chặn ở câu tin này',
  );
  assert.ok(
    briefSentenceIssues('Sapo phục vụ 1.000 doanh nghiệp!', [card1], SENTENCE_OPTIONS).some((issue) => /dấu/u.test(issue)),
  );
  assert.ok(
    briefSentenceIssues('Bạn nên đọc tin Sapo.', [card1], SENTENCE_OPTIONS).some((issue) => /bạn/u.test(issue)),
  );
  assert.ok(
    briefSentenceIssues('Sapo tạo bước đột phá.', [card1], SENTENCE_OPTIONS).some((issue) => /cụm bị cấm/u.test(issue)),
  );
  assert.ok(
    briefSentenceIssues('Sapo là đối thủ của Haravan.', [card1], SENTENCE_OPTIONS).some((issue) => /đối thủ/u.test(issue)),
  );
  assert.ok(
    briefSentenceIssues('x'.repeat(201), [card1], SENTENCE_OPTIONS).some((issue) => /tối đa 200/u.test(issue)),
  );
  assert.deepEqual(briefSentenceIssues('   ', [card1], SENTENCE_OPTIONS), ['câu rỗng']);

  // Câu mẫu hình được dùng số/tên của MỌI tin đã nêu, không dùng tin chưa nêu.
  assert.deepEqual(
    briefSentenceIssues('Sapo và Haravan cùng hạ giá cho cửa hàng nhỏ.', [card1, card2], SENTENCE_OPTIONS),
    [],
  );
  assert.ok(
    briefSentenceIssues('Base cũng hạ giá.', [card1, card2], SENTENCE_OPTIONS).some((issue) =>
      /tên "Base"/u.test(issue),
    ),
    'câu mẫu hình không được gọi tin chưa nêu',
  );
});

/* ---------------------------------- viết + sửa ---------------------------------- */

test('viết: tiêu đề + câu đạt thì lưu; vòng sau chỉ sửa phần trượt', async (t) => {
  const { db } = createTempDb(t);
  const issueNo = closedIssueWith(db);
  const { llm, prompts } = scriptedBrief([
    {
      title: 'Sapo tuyển 2 vị trí bán hàng, Haravan hạ giá gói quản lý bán hàng',
      items: [
        { position: 1, text: 'Sapo gọi vốn 5 triệu USD để tuyển 2 vị trí bán hàng.' },
        { position: 2, text: 'Haravan ra gói 99 nghìn đồng cho 5.000 cửa hàng nhỏ.' },
        { position: 3, text: 'Base thêm trợ lý trả lời khách trong 4 giây.' },
      ],
      pattern: 'Hai công ty cùng mở rộng bằng giá thấp và đội bán hàng.',
    },
    {
      title: 'Sapo tuyển 2 vị trí bán hàng, Haravan hạ giá gói quản lý bán hàng',
      items: [
        { position: 1, text: 'Sapo phục vụ 1.000 doanh nghiệp và tuyển 2 vị trí bán hàng.' },
      ],
      pattern: 'Hai công ty cùng mở rộng bằng giá thấp và đội bán hàng.',
    },
  ]);
  const result = await writeIssueBrief(db, issueNo, { llm, model: 'm', now: AFTER_CLOSE });
  assert.equal(result.status, 'written');
  assert.equal(result.attempts, 2);
  assert.equal(result.title, 'Sapo tuyển 2 vị trí bán hàng, Haravan hạ giá gói quản lý bán hàng');
  assert.equal(result.sentences.length, 4, '3 câu tin + 1 câu mẫu hình');
  assert.deepEqual(
    result.sentences.map((sentence) => sentence.kind),
    ['item', 'item', 'item', 'pattern'],
  );

  // Vòng 2 chỉ nhắc lỗi của câu tin vị trí 1, không đòi viết lại câu đã đạt.
  assert.match(prompts[1] ?? '', /^LẦN TRƯỚC TRƯỢT KIỂM/u);
  assert.match(prompts[1] ?? '', /câu cho tin vị trí 1: số "5"/u);
  assert.ok(!/câu cho tin vị trí 2/u.test(prompts[1] ?? ''));

  const row = issueRow(db, issueNo);
  assert.equal(row.title_vi, result.title);
  assert.equal(row.brief_model, 'm');
  assert.ok(row.brief_at);
  assert.equal(row.brief_attempts, 2);
  const opening = parseOpening(row.opening_json);
  assert.equal(opening.length, 4);
  assert.deepEqual(
    opening.map((sentence) => sentence.cardId),
    [1, 2, 3, null],
  );

  const actions = db
    .prepare("SELECT COUNT(*) AS n FROM agent_action WHERE role = 'publisher' AND action = 'issue_brief'")
    .get() as { n: number };
  assert.equal(actions.n, 2, 'mỗi vòng một dòng agent_action');
});

test('viết: tiêu đề trượt thì không hiện, câu đạt vẫn lưu; không có chữ thay thế', async (t) => {
  const { db } = createTempDb(t);
  const issueNo = closedIssueWith(db);
  const { llm } = scriptedBrief([
    {
      title: 'Haravan gọi vốn 7 triệu USD',
      items: [{ position: 1, text: 'Sapo phục vụ 1.000 doanh nghiệp.' }],
      pattern: 'Doanh nghiệp nhỏ đang mua phần mềm bán hàng.',
    },
  ]);
  const result = await writeIssueBrief(db, issueNo, { llm, model: 'm', now: AFTER_CLOSE });
  assert.equal(result.status, 'written');
  assert.equal(result.title, null);
  assert.equal(result.attempts, 3, 'thử đủ 3 lượt rồi bỏ tiêu đề');
  const row = issueRow(db, issueNo);
  assert.equal(row.title_vi, null, 'tiêu đề trượt không được lưu');
  const opening = parseOpening(row.opening_json);
  assert.deepEqual(
    opening.map((sentence) => sentence.text),
    ['Sapo phục vụ 1.000 doanh nghiệp.', 'Doanh nghiệp nhỏ đang mua phần mềm bán hàng.'],
  );
});

test('viết: câu mẫu hình không có tin nào đạt thì bỏ; câu tin vượt quá số tin tối đa không được đòi', async (t) => {
  const { db } = createTempDb(t);
  const many = [
    ...CARDS,
    { id: 4, source: 'vnw', headline: 'VNW mở 8 lớp học AI', body: 'VNW nhận 300 học viên.', consequence: 'Lớp mới mở ở Hà Nội.' },
  ];
  const issueNo = closedIssueWith(db, many);
  const { llm, prompts } = scriptedBrief([
    {
      title: 'Sapo tuyển 2 vị trí bán hàng',
      items: [
        { position: 1, text: 'Sapo phục vụ 1.000 doanh nghiệp.' },
        { position: 2, text: 'Haravan ra gói 99 nghìn đồng.' },
        { position: 3, text: 'Base thêm trợ lý trả lời trong 4 giây.' },
        { position: 4, text: 'VNW mở 8 lớp học AI.' },
      ],
      pattern: 'Các công ty cùng mở rộng.',
    },
  ]);
  const result = await writeIssueBrief(db, issueNo, { llm, model: 'm', now: AFTER_CLOSE });
  assert.equal(result.attempts, 1, 'chỉ một vòng khi mọi phần đạt');
  assert.equal(result.sentences.filter((sentence) => sentence.kind === 'item').length, 3, 'tối đa 3 câu tin');
  assert.ok(!prompts[0]!.includes('vi_tri":4'), 'tin vị trí 4 không được đưa vào prompt');
});

test('viết: trượt hết 3 lượt thì bỏ hết, ghi 0 câu và 3 lượt, không thử lại', async (t) => {
  const { db } = createTempDb(t);
  const issueNo = closedIssueWith(db);
  const { llm, prompts } = scriptedBrief([
    {
      title: 'Haravan gọi vốn 9 triệu USD',
      items: [{ position: 1, text: 'Sapo gọi vốn 8 triệu USD.' }],
      pattern: 'Base dẫn đầu thị trường.',
    },
  ]);
  const result = await writeIssueBrief(db, issueNo, { llm, model: 'm', now: AFTER_CLOSE });
  assert.equal(result.status, 'written');
  assert.equal(result.title, null);
  assert.deepEqual(result.sentences, []);
  assert.equal(prompts.length, 3);
  assert.equal(prompts[2]?.startsWith('LẦN TRƯỚC TRƯỢT KIỂM'), true);

  const row = issueRow(db, issueNo);
  assert.equal(row.title_vi, null);
  assert.equal(row.opening_json, '[]');
  assert.equal(row.brief_attempts, 3);
  assert.deepEqual(await writeMissingBriefs(db, { llm: createFakeBriefLlm(), model: 'fake' }), [], 'đã ghi thì không thử lại');
});

test('viết: số đã có tiêu đề hay phần mở thì bất biến, không gọi LLM', async (t) => {
  const { db } = createTempDb(t);
  const issueNo = closedIssueWith(db);
  const { llm } = scriptedBrief([
    {
      title: 'Sapo tuyển 2 vị trí bán hàng',
      items: [{ position: 1, text: 'Sapo phục vụ 1.000 doanh nghiệp.' }],
      pattern: 'Doanh nghiệp nhỏ đang mua phần mềm.',
    },
  ]);
  const first = await writeIssueBrief(db, issueNo, { llm, model: 'm', now: AFTER_CLOSE });
  assert.equal(first.status, 'written');
  const before = issueRow(db, issueNo);

  const again = await writeIssueBrief(db, issueNo, {
    llm: async () => {
      throw new Error('không được gọi LLM lần hai');
    },
    model: 'm2',
    now: AFTER_CLOSE,
  });
  assert.equal(again.status, 'skipped');
  assert.deepEqual(issueRow(db, issueNo), before, 'không đổi chữ đã lưu');
});

test('viết: lỗi gọi LLM không đốt lượt; số chưa chốt thì bỏ qua', async (t) => {
  const { db } = createTempDb(t);
  const issueNo = closedIssueWith(db);
  const broken: Llm = async () => {
    throw new Error('ENOENT runtime');
  };
  const failed = await writeIssueBrief(db, issueNo, { llm: broken, model: 'm', now: AFTER_CLOSE });
  assert.equal(failed.status, 'failed');
  assert.equal(issueRow(db, issueNo).brief_attempts, 0, 'lỗi hạ tầng không tính lượt viết');

  const { db: db2 } = createTempDb(t);
  db2.prepare('INSERT INTO issue (issue_no, day_vn, created_at) VALUES (1, ?, ?)').run('2026-12-08', AT);
  const skipped = await writeIssueBrief(db2, 1, { llm: createFakeBriefLlm(), model: 'fake', now: AFTER_CLOSE });
  assert.equal(skipped.status, 'skipped');
});

test('viết: LLM giả cho mọi câu đạt bộ kiểm; trang đọc được tiêu đề + phần mở', async (t) => {
  const { db } = createTempDb(t);
  const issueNo = closedIssueWith(db);
  const [result] = await writeMissingBriefs(db, { llm: createFakeBriefLlm(), model: 'fake', now: AFTER_CLOSE });
  assert.equal(result?.status, 'written');
  assert.ok(result?.title);
  assert.equal(result?.sentences.length, 4, '3 câu tin + câu mẫu hình');

  const issue = getClosedIssue(db, issueNo);
  assert.ok(issue);
  assert.equal(issue?.title_vi, result?.title);
  const view = issueBriefView(db, issue!, { demoPublic: true });
  assert.equal(view.title, result?.title);
  assert.equal(view.entries.length, 3);
  assert.equal(view.opening.length, 4);
});

/* ---------------------------------- phút đọc ---------------------------------- */

test('phút đọc: 200 từ mỗi phút, tròn lên, tối thiểu 1', () => {
  assert.equal(readingMinutes(''), 1);
  assert.equal(readingMinutes(null), 1);
  assert.equal(readingMinutes('một'), 1);
  assert.equal(readingMinutes(Array.from({ length: 200 }, () => 'từ').join(' ')), 1);
  assert.equal(readingMinutes(Array.from({ length: 201 }, () => 'từ').join(' ')), 2);
  assert.equal(readingMinutes(Array.from({ length: 400 }, () => 'từ').join(' ')), 2);
  assert.equal(readingMinutes(Array.from({ length: 401 }, () => 'từ').join(' ')), 3);
});

/* ---------------------------------- khối Radar ---------------------------------- */

test('Radar: tin bị gỡ thì bỏ khỏi mục lục và bỏ câu mở của tin đó; giữ câu mẫu hình', async (t) => {
  const { db } = createTempDb(t);
  const issueNo = closedIssueWith(db);
  await writeIssueBrief(db, issueNo, { llm: createFakeBriefLlm(), model: 'fake', now: AFTER_CLOSE });
  const issue = getClosedIssue(db, issueNo);
  assert.ok(issue);

  db.prepare("UPDATE card SET status = 'removed', removed_at = ? WHERE id = 2").run(AT);
  const view = issueBriefView(db, issue, { demoPublic: true });
  assert.deepEqual(
    view.entries.map((entry) => entry.id),
    [1, 3],
    'tin bị gỡ không còn trong mục lục',
  );
  assert.deepEqual(
    view.opening.filter((sentence) => sentence.kind === 'item').map((sentence) => sentence.cardId),
    [1, 3],
    'câu mở gắn với tin bị gỡ không hiện',
  );
  assert.equal(view.opening.at(-1)?.kind, 'pattern');
  assert.ok(view.entries.every((entry) => entry.minutes >= 1));
});

test('Radar: không có số thì không có khối; opening_json hỏng không làm hỏng trang', (t) => {
  const { db } = createTempDb(t);
  assert.deepEqual(parseOpening('không phải JSON'), []);
  assert.deepEqual(parseOpening('[{"kind":"item","card_id":null,"text":"x"}]'), [], 'câu tin thiếu card_id bị bỏ');
  assert.deepEqual(parseOpening('[{"kind":"pattern","card_id":null,"text":"mẫu"}]'), [
    { kind: 'pattern', cardId: null, text: 'mẫu' },
  ]);
  db.prepare('INSERT INTO issue (issue_no, day_vn, closed_at, created_at, opening_json) VALUES (1, ?, ?, ?, ?)').run(
    '2026-12-08',
    AT,
    AT,
    '{"hỏng":true}',
  );
  const issue = getClosedIssue(db, 1);
  assert.ok(issue);
  const view = issueBriefView(db, issue!, { demoPublic: true });
  assert.equal(view.title, null);
  assert.deepEqual(view.opening, []);
  assert.deepEqual(view.entries, []);
});

/* ---------------------------------- worker ---------------------------------- */

test('worker issue brief --fake: viết bản tin cho số đã chốt trên DB tạm', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-brief-worker-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dbPath = join(dir, 'worker.db');
  const db = openDb(dbPath, { busyTimeoutMs: 500 });
  migrate(db);
  seedCards(db);
  const closed = closeIssue(db, workerConfig(), AFTER_CLOSE);
  assert.equal(closed.status, 'closed');
  db.close();

  const mainPath = join(import.meta.dirname, '..', 'src', 'worker', 'main.ts');
  const result = spawnSync(process.execPath, [mainPath, 'issue', 'brief', '--fake'], {
    encoding: 'utf8',
    env: { ...process.env, RIGHTLY_DB: dbPath },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /số #1: tiêu đề/u);

  const reopened = openDb(dbPath, { busyTimeoutMs: 500 });
  t.after(() => reopened.close());
  const row = issueRow(reopened, 1);
  assert.ok(row.title_vi && row.title_vi.length > 0);
  assert.equal(row.brief_model, 'fake-publisher');
  const opening = parseOpening(row.opening_json);
  assert.equal(opening.length, MAX_BRIEF_ATTEMPTS + 1, '3 câu tin + câu mẫu hình');
});
