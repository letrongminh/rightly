import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { closeIssue, freshnessPoints, issueCandidates, rankIssueCards } from '../src/publish/issue.ts';
import type { IssueCandidate } from '../src/publish/issue.ts';
import { deleteReader, purgeReaderData } from '../src/readers/retention.ts';
import { createSession, ensureDemoReader, setFeedback } from '../src/reader/session.ts';
import { runDailyTasks } from '../src/worker/daily.ts';
import { createTempDb } from './helpers.ts';
import { workerConfig } from './worker-helpers.ts';

// 07:50 giờ VN ngày 08/12/2026 (UTC+7) — sau giờ chốt 07:45, trước hạn chót 08:30.
const AFTER_CLOSE = new Date('2026-12-08T00:50:00.000Z');
const BEFORE_CLOSE = new Date('2026-12-08T00:30:00.000Z'); // 07:30
const AFTER_DEADLINE = new Date('2026-12-08T01:35:00.000Z'); // 08:35
const AT = '2026-12-07T00:00:00.000Z';

let sourceSeeded = new Set<string>();

function seedSource(db: Db, id: string): void {
  if (sourceSeeded.has(`${db.name}:${id}`)) return;
  db.prepare(
    `INSERT OR IGNORE INTO source (id, name, tier, kind, config_json, created_at, updated_at)
     VALUES (?, ?, 'green', 'api', '{}', ?, ?)`,
  ).run(id, id, AT, AT);
  sourceSeeded.add(`${db.name}:${id}`);
}

interface CardInput {
  id: number;
  source?: string;
  lane?: string;
  score?: number;
  date?: string;
  origin?: 'llm' | 'template';
  status?: 'published' | 'removed';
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
    input.date ?? '2026-12-07T00:00:00.000Z',
    AT,
    `Tin ${input.id}`,
    `ext-${input.id}`,
    AT,
  );
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (?, ?, ?, 'Tiêu đề', 'Tóm tắt', 'Nhận định', ?, ?, '[]', ?, ?, 'llm', ?, ?, ?, ?, ?, ?, 'radar', 5)`,
  ).run(
    input.id,
    `ent-${input.id}`,
    `story-${input.id}`,
    JSON.stringify([recordId]),
    input.lane ?? 'product',
    input.score ?? 50,
    `v-${input.id}`,
    input.status ?? 'published',
    input.status === 'removed' ? AT : null,
    AT,
    AT,
    AT,
    input.origin ?? 'llm',
  );
}

function issueCount(db: Db): number {
  return (db.prepare('SELECT COUNT(*) AS n FROM issue').get() as { n: number }).n;
}

test('xếp hạng: tất định, tin chính là điểm cao nhất, trần nguồn giữ số đa dạng rồi mới lấp chỗ', () => {
  const now = new Date('2026-12-08T00:00:00.000Z');
  const cards: IssueCandidate[] = [
    ...Array.from({ length: 8 }, (_, i) => ({
      id: i + 1,
      score: 90 - i,
      lane: 'product',
      sourceId: 'hn',
      sourceDate: '2026-12-07T00:00:00.000Z',
      publishedAt: null,
    })),
    { id: 20, score: 40, lane: 'invest', sourceId: 'tender', sourceDate: '2026-12-07T00:00:00.000Z', publishedAt: null },
  ];
  const ranked = rankIssueCards(cards, { maxCards: 5, now });
  assert.equal(ranked[0]?.id, 1, 'tin chính là tin điểm cao nhất');
  assert.ok(ranked.some((card) => card.id === 20), 'nguồn khác được vào nhờ trần theo nguồn');
  assert.equal(ranked.length, 5);
  assert.deepEqual(
    rankIssueCards([...cards].reverse(), { maxCards: 5, now }).map((card) => card.id),
    ranked.map((card) => card.id),
    'đổi thứ tự đầu vào không đổi kết quả',
  );
  // Không đủ tin đa dạng: lượt 2 lấp bằng tin cùng nguồn.
  assert.equal(rankIssueCards(cards.slice(0, 8), { maxCards: 6, now }).length, 6);
  assert.equal(freshnessPoints('2026-12-08T00:00:00.000Z', now), 20);
  assert.equal(freshnessPoints('2026-11-20T00:00:00.000Z', now), 0);
});

test('chốt số: chỉ thẻ chữ LLM chưa Gỡ chưa vào số nào; một số mỗi ngày; số đã chốt bất biến', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  seedCard(db, { id: 1, score: 80 });
  seedCard(db, { id: 2, score: 70, source: 'hn', lane: 'event' });
  seedCard(db, { id: 3, score: 99, origin: 'template' });
  seedCard(db, { id: 4, score: 99, status: 'removed' });

  assert.equal(closeIssue(db, cfg, BEFORE_CLOSE).status, 'early');
  const first = closeIssue(db, cfg, AFTER_CLOSE);
  assert.equal(first.status, 'closed');
  assert.equal(first.issueNo, 1);
  assert.deepEqual(first.cardIds, [1, 2], 'không có chữ mẫu, không có bia mộ, tin chính đứng đầu');

  // Chạy lại cùng ngày: không tạo số thứ hai, không đổi số đã chốt.
  seedCard(db, { id: 5, score: 100 });
  const again = closeIssue(db, cfg, AFTER_DEADLINE);
  assert.equal(again.status, 'exists');
  assert.deepEqual(again.cardIds, [1, 2]);
  assert.equal(issueCount(db), 1);

  // Ngày sau: thẻ đã vào số #1 không vào lại; thẻ mới vào số #2.
  const next = closeIssue(db, cfg, new Date('2026-12-09T00:50:00.000Z'));
  assert.equal(next.issueNo, 2);
  assert.deepEqual(next.cardIds, [5]);
  assert.deepEqual(
    issueCandidates(db).map((card) => card.id),
    [],
    'mọi thẻ LLM đã vào số',
  );
  const audit = db.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'issue_close'").get() as { n: number };
  assert.equal(audit.n, 2);
});

test('chốt số: còn việc running thì chờ tới hạn chót; quá hạn chót thì chốt với những gì đã đăng', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  seedCard(db, { id: 1 });
  seedSource(db, 'ph');
  db.prepare(
    `INSERT INTO job (kind, source_id, payload_json, idem_key, status, run_after, created_at, updated_at)
     VALUES ('select', 'ph', '{}', 'select:ph:x', 'running', ?, ?, ?)`,
  ).run(AT, AT, AT);
  const waiting = closeIssue(db, cfg, AFTER_CLOSE);
  assert.equal(waiting.status, 'wait');
  assert.equal(issueCount(db), 0);
  const late = closeIssue(db, cfg, AFTER_DEADLINE);
  assert.equal(late.status, 'closed');
  assert.deepEqual(late.cardIds, [1]);
});

test('chốt số: không có thẻ thì ghi issue_skipped, không chốt số rỗng; --force chốt trước giờ', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  const empty = closeIssue(db, cfg, AFTER_CLOSE);
  assert.equal(empty.status, 'skipped');
  assert.equal(issueCount(db), 0);
  const row = db.prepare('SELECT reason FROM issue_skipped WHERE day_vn = ?').get('2026-12-08') as { reason: string };
  assert.equal(row.reason, 'no_cards');
  assert.equal(closeIssue(db, cfg, AFTER_DEADLINE).status, 'skipped', 'ghi bỏ qua một lần, không lặp');

  seedCard(db, { id: 1 });
  const forced = closeIssue(db, cfg, BEFORE_CLOSE, { force: true });
  assert.equal(forced.status, 'closed');
});

test('việc hằng ngày: chốt số đúng giờ một lần, log chỉ khi trạng thái đổi, xoá quá hạn một lần mỗi ngày', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  seedCard(db, { id: 1 });
  const logs: string[] = [];
  const state = {};
  runDailyTasks(db, cfg, BEFORE_CLOSE, state, (line) => logs.push(line));
  assert.equal(issueCount(db), 0);
  runDailyTasks(db, cfg, AFTER_CLOSE, state, (line) => logs.push(line));
  runDailyTasks(db, cfg, AFTER_DEADLINE, state, (line) => logs.push(line));
  assert.equal(issueCount(db), 1);
  assert.equal(logs.filter((line) => line.includes('chốt số #1')).length, 1);
});

test('DSAR người đọc: xoá cứng phiên, phản hồi, lượt đọc, người được mời và tài khoản; audit chỉ giữ hash', (t) => {
  const { db } = createTempDb(t);
  const now = new Date(AT);
  seedCard(db, { id: 1 });
  const readerId = ensureDemoReader(db, now);
  createSession(db, readerId, now);
  setFeedback(db, readerId, 1, 'worth', now);
  db.prepare(
    `INSERT INTO invitee (id, display_name, signing_code, telegram_chat_id, reader_id, created_at)
     VALUES ('inv-1', 'Người thử', 'code-1', NULL, ?, ?)`,
  ).run(readerId, AT);
  db.prepare(
    `INSERT INTO read_event (reader_id, invitee_id, anon_id, kind, card_id, created_at)
     VALUES (?, 'inv-1', NULL, 'card_open', 1, ?)`,
  ).run(readerId, AT);
  db.prepare(
    `INSERT INTO survey_answer (invitee_id, question, answer, created_at) VALUES ('inv-1', 'q', 'a', ?)`,
  ).run(AT);

  const result = deleteReader(db, readerId, { now, actor: 'test' });
  assert.equal(result.found, true);
  for (const table of ['reader', 'session', 'card_feedback', 'invitee', 'read_event', 'survey_answer']) {
    const n = (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
    assert.equal(n, 0, `${table} rỗng sau DSAR`);
  }
  const audit = db.prepare("SELECT object_id FROM audit_log WHERE action = 'reader_delete'").get() as {
    object_id: string;
  };
  assert.notEqual(audit.object_id, readerId, 'audit không giữ mã người đọc');
  assert.equal(deleteReader(db, readerId).found, false);
});

test('thời hạn lưu: read_event quá 90 ngày, phiên hết hạn hay đã thu hồi bị xoá; dữ liệu còn hạn giữ nguyên', (t) => {
  const { db } = createTempDb(t);
  const now = new Date('2026-12-08T00:00:00.000Z');
  seedCard(db, { id: 1 });
  db.prepare(`INSERT INTO read_event (anon_id, kind, card_id, created_at) VALUES ('a', 'card_open', 1, ?)`).run(
    '2026-08-01T00:00:00.000Z',
  );
  db.prepare(`INSERT INTO read_event (anon_id, kind, card_id, created_at) VALUES ('b', 'card_open', 1, ?)`).run(
    '2026-12-01T00:00:00.000Z',
  );
  const readerId = ensureDemoReader(db, now);
  createSession(db, readerId, new Date('2026-10-01T00:00:00.000Z')); // hết hạn 31/10
  createSession(db, readerId, now);
  const result = purgeReaderData(db, now);
  assert.equal(result.rows.read_event, 1);
  assert.equal(result.rows.session, 1);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM read_event').get() as { n: number }).n, 1);
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM session').get() as { n: number }).n, 1);
});
