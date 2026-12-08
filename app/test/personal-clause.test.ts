import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { upsertSource } from '../src/db/repo.ts';
import { handleCardRequest } from '../src/reader/card-page.ts';
import {
  buildPersonalClausePrompt,
  checkPersonalClause,
  loadCardMaterial,
  personalClauseForProfile,
  personalTokensSpentToday,
  profileHashOf,
  readPersonalClause,
} from '../src/reader/personal-clause.ts';
import { handlePersonalClausePost } from '../src/reader/personal-clause-http.ts';
import { saveReaderProfile } from '../src/reader/profile.ts';
import { createSession, ensureDemoReader } from '../src/reader/session.ts';
import type { Llm } from '../src/select/select.ts';
import { createTempDb } from './helpers.ts';

/** Câu nối cá nhân (planning/tin-noi-ve-minh.md việc 3). */

const NOW = new Date('2026-12-08T03:00:00.000Z');
const AT = '2026-12-07T03:00:00.000Z';
const PROFILE = { product: 'CRM cho bán lẻ', segments: ['Bán lẻ', 'SaaS'] };
const VALID_CLAUSE = 'Cùng mảng CRM cho bán lẻ mà bạn đang làm.';
const GROUNDS = { match: 'Bán lẻ', evidence: 'gói cho chuỗi bán lẻ' };

function seedSource(db: Db): void {
  upsertSource(db, {
    id: 'ph',
    name: 'Nguồn ph',
    tier: 'grey',
    kind: 'rss',
    config: {
      id: 'ph',
      publicDisplay: true,
      publicIndex: true,
      source: { lane: 'product' },
      spec: { tier: 'grey', connector: 'rss', name: 'Nguồn ph' },
    },
    now: AT,
  });
}

function seedCard(
  db: Db,
  input: {
    id?: number;
    headline?: string;
    body?: string;
    consequence?: string | null;
    entityName?: string;
    recordText?: string;
  } = {},
): number {
  const id = input.id ?? 1;
  const entityId = `ent-${id}`;
  const storyId = `story-${id}`;
  const recordId = `ph:ext-${id}:1:m1`;
  seedSource(db);
  db.prepare(
    `INSERT OR IGNORE INTO entity (id, kind, name, created_at, updated_at)
     VALUES (?, 'company', ?, ?, ?)`,
  ).run(entityId, input.entityName ?? 'Acme', AT, AT);
  db.prepare(
    `INSERT OR IGNORE INTO story (story_id, window_anchor, window_days, occurrence_ids_json,
       lead_occurrence_id, status, first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES (?, '2026-W50', 30, '[]', NULL, 'new', ?, ?, 1, '["ph"]', 50, ?)`,
  ).run(storyId, AT, AT, AT);
  db.prepare(
    `INSERT OR IGNORE INTO source_record (record_id, source_id, content_version, content_hash,
       mapping_version, record_type, url, link_status, published_at, observed_at, title, text,
       quote, org_name, external_key, created_at)
     VALUES (?, 'ph', 1, ?, 'm1', 'launch', ?, 'verified', ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    recordId,
    `hash-${id}`,
    `https://example.com/${id}`,
    AT,
    AT,
    `Tin ${id}`,
    input.recordText ?? 'Doanh nghiệp bán lẻ triển khai phần mềm quản lý khách hàng.',
    'Trích nguồn ngắn',
    'Acme',
    `ext-${id}`,
    AT,
  );
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi,
       record_ids_json, lane, tags_json, score, card_version, selected_by, status, removed_at,
       published_at, created_at, updated_at, text_origin, template_id, template_version)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'product', '[]', 50, ?, 'human', 'published', NULL,
             ?, ?, ?, 'template', 'ten', 1)`,
  ).run(
    id,
    entityId,
    storyId,
    input.headline ?? 'Acme mở rộng phần mềm quản lý khách hàng',
    input.body ?? 'Acme bán thêm gói cho chuỗi bán lẻ.',
    input.consequence === undefined ? 'Tin này đổi cách chọn phần mềm bán lẻ.' : input.consequence,
    JSON.stringify([recordId]),
    `v-${id}`,
    AT,
    AT,
    AT,
  );
  return id;
}

const auditYes = fakeLlm('{"ok": true}');

function fakeLlm(answer: string): { llm: Llm; calls: () => number; prompts: string[] } {
  let calls = 0;
  const prompts: string[] = [];
  const llm: Llm = async (prompt) => {
    calls += 1;
    prompts.push(prompt);
    return { text: answer, tokensIn: 10, tokensOut: 20 };
  };
  return { llm, calls: () => calls, prompts };
}

function addReader(db: Db, id: string, product: string, segments: string[]): void {
  db.prepare(
    `INSERT INTO reader (id, google_sub, email, display_name, is_cpo, created_at)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(id, `google-${id}`, `${id}@example.test`, id, NOW.toISOString());
  saveReaderProfile(db, id, { product, segments, companies: [] }, NOW);
}

function signedCookie(db: Db, readerId = 'demo-reader'): string {
  const { token } = createSession(db, readerId, NOW);
  return `rightly_session=${token}`;
}

function postRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('http://localhost/api/personal-clause', {
    method: 'POST',
    headers: { host: 'localhost', 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

test('hai người cùng hồ sơ dùng chung một dòng, chỉ một lần gọi LLM', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  ensureDemoReader(db, NOW, {} as NodeJS.ProcessEnv);
  saveReaderProfile(db, 'demo-reader', { ...PROFILE, companies: [] }, NOW);
  addReader(db, 'reader-b', 'crm cho ban le', ['saas', 'bán lẻ']);

  const fake = fakeLlm(JSON.stringify({ relevant: true, ...GROUNDS, clause: VALID_CLAUSE }));
  const first = await personalClauseForProfile(
    db,
    { cardId: 1, profile: PROFILE },
    { llm: fake.llm, auditor: auditYes.llm, now: NOW, maxTokensPerDay: 200_000 },
  );
  const second = await personalClauseForProfile(
    db,
    { cardId: 1, profile: { product: 'crm cho ban le', segments: ['saas', 'bán lẻ'] } },
    { llm: fake.llm, auditor: auditYes.llm, now: NOW, maxTokensPerDay: 200_000 },
  );

  assert.equal(fake.calls(), 1);
  assert.deepEqual(first.clause, VALID_CLAUSE);
  assert.deepEqual(second.clause, VALID_CLAUSE);
  const rows = db.prepare('SELECT * FROM personal_clause WHERE card_id = 1').all() as Array<{
    profile_hash: string;
    relevant: number;
    status: string;
  }>;
  assert.equal(rows.length, 1);
  const row0 = rows[0];
  assert.ok(row0);
  assert.equal(row0.status, 'ok');
  assert.equal(row0.relevant, 1);
  assert.equal(profileHashOf(PROFILE), profileHashOf({ product: 'crm cho ban le', segments: ['saas', 'bán lẻ'] }));

  // Ghi chi phí token như các bước LLM khác (agent_action + cost_event).
  const action = db
    .prepare(`SELECT tokens_in, tokens_out FROM agent_action WHERE action = 'personal_clause'`)
    .get() as { tokens_in: number; tokens_out: number };
  assert.deepEqual(action, { tokens_in: 10, tokens_out: 20 });
  const cost = db
    .prepare(`SELECT COUNT(*) AS n FROM cost_event WHERE origin = 'personal'`)
    .get() as { n: number };
  assert.equal(cost.n, 2, 'một dòng writer + một dòng auditor');
  assert.equal(personalTokensSpentToday(db, '2026-12-08'), 60);
});

test('LLM trả relevant=false: không hiện và không gọi lại', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const fake = fakeLlm(JSON.stringify({ relevant: false }));
  const first = await personalClauseForProfile(
    db,
    { cardId: 1, profile: PROFILE },
    { llm: fake.llm, auditor: auditYes.llm, now: NOW, maxTokensPerDay: 200_000 },
  );
  const second = await personalClauseForProfile(
    db,
    { cardId: 1, profile: PROFILE },
    { llm: fake.llm, auditor: auditYes.llm, now: NOW, maxTokensPerDay: 200_000 },
  );
  assert.equal(first.clause, null);
  assert.equal(first.relevant, false);
  assert.equal(second.status, 'not_relevant');
  assert.equal(fake.calls(), 1);
  const row = readPersonalClause(db, 1, profileHashOf(PROFILE));
  assert.equal(row?.status, 'not_relevant');
  assert.equal(row?.clause, null);
});

test('câu có tên không có trong tin/hồ sơ bị loại', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const fake = fakeLlm(
    JSON.stringify({ relevant: true, ...GROUNDS, clause: 'Cùng mảng CRM cho bán lẻ mà Beta Corp đang làm.' }),
  );
  const result = await personalClauseForProfile(
    db,
    { cardId: 1, profile: PROFILE },
    { llm: fake.llm, auditor: auditYes.llm, now: NOW, maxTokensPerDay: 200_000 },
  );
  assert.equal(result.clause, null);
  assert.equal(result.status, 'rejected');
  assert.equal(readPersonalClause(db, 1, profileHashOf(PROFILE))?.status, 'rejected');
});

test('câu có số không có trong tin/hồ sơ bị loại, số có trong tin thì đạt', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db, { body: 'Acme bán thêm gói cho chuỗi bán lẻ, doanh thu 2026 tăng.' });
  const material = loadCardMaterial(db, 1);
  assert.ok(material);
  assert.equal(checkPersonalClause('Cùng mảng CRM 2026 cho bán lẻ mà bạn đang làm.', PROFILE, material).ok, true);
  assert.equal(checkPersonalClause('Cùng mảng CRM cho bán lẻ mà 2029 bạn đang làm.', PROFILE, material).ok, false);
});

test('câu gọi ai là đối thủ hoặc khách hàng tiềm năng bị loại', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const material = loadCardMaterial(db, 1);
  assert.ok(material);
  for (const clause of [
    'Cùng mảng CRM cho bán lẻ mà đối thủ của bạn đang làm.',
    'Cùng mảng CRM cho bán lẻ và khách hàng tiềm năng của bạn.',
  ]) {
    const checked = checkPersonalClause(clause, PROFILE, material);
    assert.equal(checked.ok, false, clause);
  }
});

test('câu trượt kiểm giọng bị loại', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const material = loadCardMaterial(db, 1);
  assert.ok(material);
  for (const clause of [
    'Cùng mảng CRM cho bán lẻ mà bạn đang làm!',
    'Cùng mảng CRM cho bán lẻ và đáng chú ý với bạn.',
    'Cùng mảng CRM cho bán lẻ, xem https://example.com mà bạn đang làm.',
  ]) {
    const checked = checkPersonalClause(clause, PROFILE, material);
    assert.equal(checked.ok, false, clause);
  }
  assert.equal(checkPersonalClause(VALID_CLAUSE, PROFILE, material).ok, true);
});

test('chạm trần token ngày thì không gọi LLM', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const fake = fakeLlm(JSON.stringify({ relevant: true, ...GROUNDS, clause: VALID_CLAUSE }));
  const result = await personalClauseForProfile(
    db,
    { cardId: 1, profile: PROFILE },
    { llm: fake.llm, auditor: auditYes.llm, now: NOW, maxTokensPerDay: 0 },
  );
  assert.equal(result.status, 'no_budget');
  assert.equal(result.clause, null);
  assert.equal(fake.calls(), 0);
});

test('API: khách chưa đăng nhập nhận 401, sai Origin nhận 403', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const fake = fakeLlm(JSON.stringify({ relevant: true, ...GROUNDS, clause: VALID_CLAUSE }));

  const guest = await handlePersonalClausePost(db, postRequest({ card_id: 1 }), NOW, { llm: fake.llm });
  assert.equal(guest.status, 401);

  ensureDemoReader(db, NOW, {} as NodeJS.ProcessEnv);
  saveReaderProfile(db, 'demo-reader', { ...PROFILE, companies: [] }, NOW);
  const csrf = await handlePersonalClausePost(
    db,
    postRequest({ card_id: 1 }, { cookie: signedCookie(db), origin: 'http://evil.test' }),
    NOW,
    { llm: fake.llm },
  );
  assert.equal(csrf.status, 403);
  assert.equal(fake.calls(), 0);
});

test('API: người đã khai hồ sơ nhận câu nối, dùng lại dòng có sẵn', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  ensureDemoReader(db, NOW, {} as NodeJS.ProcessEnv);
  saveReaderProfile(db, 'demo-reader', { ...PROFILE, companies: [] }, NOW);
  const fake = fakeLlm(JSON.stringify({ relevant: true, ...GROUNDS, clause: VALID_CLAUSE }));
  const cookie = signedCookie(db);

  const first = await handlePersonalClausePost(db, postRequest({ card_id: 1 }, { cookie }), NOW, {
    llm: fake.llm, auditor: auditYes.llm,
  });
  assert.equal(first.status, 200);
  const firstBody = (await first.json()) as { clause: string | null; relevant: boolean };
  assert.equal(firstBody.clause, VALID_CLAUSE);
  assert.equal(firstBody.relevant, true);

  const second = await handlePersonalClausePost(db, postRequest({ card_id: 1 }, { cookie }), NOW, {
    llm: fake.llm, auditor: auditYes.llm,
  });
  assert.equal(second.status, 200);
  assert.equal((await second.json()).clause, VALID_CLAUSE);
  assert.equal(fake.calls(), 1);

  const missing = await handlePersonalClausePost(db, postRequest({ card_id: 999 }, { cookie }), NOW, {
    llm: fake.llm, auditor: auditYes.llm,
  });
  assert.equal(missing.status, 404);
});

test('trang tin: chỗ trống khi chưa có câu, hiện câu khi có, khách không thấy gì', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  ensureDemoReader(db, NOW, {} as NodeJS.ProcessEnv);
  saveReaderProfile(db, 'demo-reader', { ...PROFILE, companies: [] }, NOW);

  const pending = handleCardRequest(db, 'http://localhost/news/1', '1', {
    readerId: 'demo-reader',
    demoPublic: true,
  });
  const pendingHtml = await pending.text();
  assert.match(pendingHtml, /data-personal-clause-pending/);
  // DESIGN.md nguyên tắc 4: không nhãn "Liên quan tới bạn", câu nằm trong chữ.
  assert.doesNotMatch(pendingHtml, /Liên quan tới/);
  assert.match(pendingHtml, /Sửa hồ sơ/);
  assert.match(pending.headers.get('cache-control') ?? '', /private/);

  const fake = fakeLlm(JSON.stringify({ relevant: true, ...GROUNDS, clause: VALID_CLAUSE }));
  await personalClauseForProfile(db, { cardId: 1, profile: PROFILE }, { llm: fake.llm, auditor: auditYes.llm, now: NOW });

  const shown = handleCardRequest(db, 'http://localhost/news/1', '1', {
    readerId: 'demo-reader',
    demoPublic: true,
  });
  const shownHtml = await shown.text();
  assert.doesNotMatch(shownHtml, /data-personal-clause-pending/);
  assert.match(shownHtml, /data-personal-clause/);
  assert.ok(shownHtml.includes(VALID_CLAUSE));

  const guest = handleCardRequest(db, 'http://localhost/news/1', '1', { demoPublic: true });
  assert.doesNotMatch(await guest.text(), /data-personal-clause/);
});

test('câu nối phải có mục hồ sơ và cụm bằng chứng nguyên văn trong tin', async (t) => {
  // Kiểm thật 08/12/2026: hồ sơ "phần mềm kế toán" bị nối với mọi tin AI vì LLM
  // tự cho là chạm. Lý do chạm phải kiểm được bằng code, không tin lời LLM.
  const cases: Array<{ name: string; answer: Record<string, unknown>; status: string }> = [
    { name: 'thiếu match/evidence', answer: { relevant: true, clause: VALID_CLAUSE }, status: 'rejected' },
    {
      name: 'mục không có trong hồ sơ',
      answer: { relevant: true, match: 'Kế toán', evidence: GROUNDS.evidence, clause: VALID_CLAUSE },
      status: 'rejected',
    },
    {
      name: 'bằng chứng bịa, không có trong tin',
      answer: { relevant: true, match: 'Bán lẻ', evidence: 'hỗ trợ hạ tầng AI cho bán lẻ', clause: VALID_CLAUSE },
      status: 'rejected',
    },
    {
      name: 'bằng chứng chỉ có trong hồ sơ, không có trong tin',
      answer: { relevant: true, match: 'SaaS', evidence: 'CRM cho bán lẻ', clause: VALID_CLAUSE },
      status: 'rejected',
    },
    { name: 'đủ căn cứ', answer: { relevant: true, ...GROUNDS, clause: VALID_CLAUSE }, status: 'ok' },
  ];
  for (const item of cases) {
    const { db } = createTempDb(t);
    seedCard(db);
    const fake = fakeLlm(JSON.stringify(item.answer));
    const result = await personalClauseForProfile(
      db,
      { cardId: 1, profile: PROFILE },
      { llm: fake.llm, auditor: auditYes.llm, now: NOW, maxTokensPerDay: 200_000 },
    );
    assert.equal(result.status, item.status, item.name);
    assert.equal(result.clause, item.status === 'ok' ? VALID_CLAUSE : null, item.name);
  }
});

test('prompt đặt mặc định là không chạm và đòi match + evidence', (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const material = loadCardMaterial(db, 1);
  assert.ok(material);
  const prompt = buildPersonalClausePrompt(PROFILE, material);
  assert.match(prompt, /MẶC ĐỊNH LÀ KHÔNG CHẠM/u);
  assert.match(prompt, /"match"/u);
  assert.match(prompt, /"evidence"/u);
});

test('auditor bác mối nối: không hiện, lưu not_relevant; auditor lỗi: không lưu, lần sau thử lại', async (t) => {
  const { db } = createTempDb(t);
  seedCard(db);
  const writer = fakeLlm(JSON.stringify({ relevant: true, ...GROUNDS, clause: VALID_CLAUSE }));
  const auditNo = fakeLlm('```json\n{"ok": false}\n```');
  const rejected = await personalClauseForProfile(
    db,
    { cardId: 1, profile: PROFILE },
    { llm: writer.llm, auditor: auditNo.llm, now: NOW, maxTokensPerDay: 200_000 },
  );
  assert.equal(rejected.status, 'not_relevant');
  assert.equal(rejected.clause, null);
  assert.equal(readPersonalClause(db, 1, profileHashOf(PROFILE))?.status, 'not_relevant');
  assert.match(auditNo.prompts[0] ?? '', /Bán lẻ/u);
  assert.match(auditNo.prompts[0] ?? '', /gói cho chuỗi bán lẻ/u);
  // Token của cả writer và auditor tính vào trần ngày.
  assert.equal(personalTokensSpentToday(db, '2026-12-08'), 60);

  const other = { product: 'CRM cho bán lẻ', segments: ['Bán lẻ'] };
  const broken: Llm = async () => {
    throw new Error('auditor sập');
  };
  const failed = await personalClauseForProfile(
    db,
    { cardId: 1, profile: other },
    { llm: writer.llm, auditor: broken, now: NOW, maxTokensPerDay: 200_000 },
  );
  assert.equal(failed.status, 'error');
  assert.equal(readPersonalClause(db, 1, profileHashOf(other)), null);
});
