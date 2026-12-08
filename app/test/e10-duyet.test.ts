import assert from 'node:assert/strict';
import { test } from 'node:test';
import { upsertSource } from '../src/db/repo.ts';
import { handleCardRequest } from '../src/reader/card-page.ts';
import { loadSnapshot } from '../src/reader/data.ts';
import {
  byLatest,
  cardRecords,
  companyIndex,
  monthlyActivity,
  nextReads,
  relatedCompanies,
  sortByWorth,
  topicIndex,
  worthCounts,
} from '../src/reader/browse.ts';
import { safeNext } from '../src/reader/session-http.ts';
import { createTempDb } from './helpers.ts';

/** E10 (DESIGN v0.5): duyệt kiểu AlphaSignal — Đáng đọc thật, công ty, chủ đề, N nguồn, Đọc tiếp. */

const AT = '2026-12-05T01:00:00.000Z';
type Db = ReturnType<typeof createTempDb>['db'];

function source(db: Db, id: string, publicDisplay: boolean): void {
  upsertSource(db, {
    id,
    name: id.toUpperCase(),
    tier: 'grey',
    kind: 'rss',
    config: {
      id,
      publicDisplay,
      publicIndex: publicDisplay,
      source: { lane: 'product' },
      spec: { tier: 'grey', connector: 'rss', name: id.toUpperCase() },
    },
    now: AT,
  });
}

function entity(db: Db, id: string, name: string): void {
  db.prepare(`INSERT INTO entity (id, kind, name, created_at, updated_at) VALUES (?, 'company', ?, ?, ?)`).run(
    id,
    name,
    AT,
    AT,
  );
}

function record(db: Db, recordId: string, sourceId: string, date: string, url: string | null, title: string): void {
  db.prepare(
    `INSERT INTO source_record (record_id, source_id, content_version, content_hash, mapping_version,
       record_type, url, link_status, published_at, observed_at, title, quote, external_key, created_at)
     VALUES (?, ?, 1, ?, 'm1', 'launch', ?, 'verified', ?, ?, ?, NULL, ?, ?)`,
  ).run(recordId, sourceId, `h-${recordId}`, url, date, date, title, recordId, AT);
}

let storyN = 0;
function card(
  db: Db,
  input: { id: number; entity: string; story?: string; records: string[]; tags: string[]; lane?: string; date: string },
): void {
  const story = input.story ?? `s-${(storyN += 1)}`;
  db.prepare(
    `INSERT OR IGNORE INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id,
       status, first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES (?, '2026-W49', 30, '[]', NULL, 'new', ?, ?, 1, '[]', 50, ?)`,
  ).run(story, AT, AT, AT);
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (?, ?, ?, ?, 'Tóm tắt', 'Nhận định', ?, ?, ?, 50, 'v1', 'human', 'published', NULL, ?, ?, ?, 'template', 'ten', 1)`,
  ).run(
    input.id,
    input.entity,
    story,
    `Tin ${input.id}`,
    JSON.stringify(input.records),
    input.lane ?? 'product',
    JSON.stringify(input.tags),
    input.date,
    AT,
    AT,
  );
}

function reader(db: Db, id: string): void {
  db.prepare(
    `INSERT INTO reader (id, google_sub, email, display_name, is_cpo, referred_by_code, created_at, deleted_at)
     VALUES (?, ?, ?, ?, 0, NULL, ?, NULL)`,
  ).run(id, `sub-${id}`, `${id}@example.com`, id, AT);
}

function worth(db: Db, readerId: string, cardId: number, value = 'worth'): void {
  db.prepare(`INSERT INTO card_feedback (reader_id, card_id, value, updated_at) VALUES (?, ?, ?, ?)`).run(
    readerId,
    cardId,
    value,
    AT,
  );
}

/**
 * Hai công ty công khai (APIZ 2 tin, Inba 1 tin), một công ty chỉ có tin của nguồn tắt công khai (Kín).
 * Tin 1 có hai bản ghi (một không có link). Tin 3 cùng chuyện với tin 1.
 */
function seed(db: Db): void {
  storyN = 0;
  source(db, 'ph', true);
  source(db, 'hn', true);
  source(db, 'closed', false);
  entity(db, 'ent-apiz', 'APIZ');
  entity(db, 'ent-inba', 'Inba');
  entity(db, 'ent-kin', 'Kín');
  record(db, 'ph:a:1:m1', 'ph', '2026-12-01T03:00:00.000Z', 'https://example.com/a', 'APIZ trên PH');
  record(db, 'hn:a:1:m1', 'hn', '2026-12-02T03:00:00.000Z', null, 'APIZ trên HN');
  record(db, 'ph:b:1:m1', 'ph', '2026-11-10T03:00:00.000Z', 'https://example.com/b', 'APIZ tháng 11');
  record(db, 'ph:c:1:m1', 'ph', '2026-12-03T03:00:00.000Z', 'https://example.com/c', 'Inba');
  record(db, 'closed:d:1:m1', 'closed', '2026-12-04T03:00:00.000Z', 'https://example.com/d', 'Kín');
  card(db, { id: 1, entity: 'ent-apiz', story: 's-x', records: ['ph:a:1:m1', 'hn:a:1:m1'], tags: ['topic:ai-tooling'], date: AT });
  card(db, { id: 2, entity: 'ent-apiz', records: ['ph:b:1:m1'], tags: ['topic:ai-tooling', 'topic:market'], lane: 'invest', date: AT });
  card(db, { id: 3, entity: 'ent-inba', story: 's-x', records: ['ph:c:1:m1'], tags: ['topic:market'], date: AT });
  card(db, { id: 4, entity: 'ent-kin', records: ['closed:d:1:m1'], tags: ['topic:market'], date: AT });
  for (const id of ['r1', 'r2', 'r3']) reader(db, id);
  worth(db, 'r1', 2);
  worth(db, 'r2', 2);
  worth(db, 'r3', 3);
  worth(db, 'r1', 1, 'not_fit');
}

test('Đáng đọc: chỉ đếm "worth" thật; xếp nhiều trước, bằng nhau thì mới trước', (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const counts = worthCounts(db);
  assert.deepEqual([...counts.entries()].sort(), [
    [2, 2],
    [3, 1],
  ]);
  const visible = loadSnapshot(db, { demoPublic: false }).visible;
  assert.deepEqual(
    visible.map((c) => c.id).sort(),
    [1, 2, 3],
    'tin của nguồn tắt công khai không vào lưới',
  );
  assert.deepEqual(
    sortByWorth(visible, counts).map((c) => c.id),
    [2, 3, 1],
  );
  assert.deepEqual(
    [...visible].sort(byLatest).map((c) => c.id),
    [3, 1, 2],
    'MỚI NHẤT theo ngày nguồn',
  );
});

test('Công ty và chủ đề: chỉ đếm tin công khai; liên quan theo chủ đề chung; hoạt động theo tháng', (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const visible = loadSnapshot(db, { demoPublic: false }).visible;
  const now = new Date('2026-12-07T05:00:00.000Z');
  const companies = companyIndex(visible, now);
  assert.deepEqual(
    companies.map((c) => [c.id, c.count]),
    [
      ['ent-apiz', 2],
      ['ent-inba', 1],
    ],
  );
  assert.equal(companies[0]?.first.slice(0, 10), '2026-11-10');
  assert.ok(!companies.some((c) => c.id === 'ent-kin'), 'công ty chỉ có tin kín không hiện');
  const topics = topicIndex(visible, now);
  assert.deepEqual(
    topics.map((c) => [c.id, c.count]),
    [
      ['topic:market', 2],
      ['topic:ai-tooling', 2],
    ],
    'bằng số tin thì chủ đề có tin mới hơn đứng trước',
  );
  assert.deepEqual(
    relatedCompanies(visible, 'ent-apiz').map((c) => c.id),
    ['ent-inba'],
  );
  const bars = monthlyActivity(
    visible.filter((c) => c.entity_id === 'ent-apiz'),
    now,
  );
  assert.equal(bars.length, 12);
  assert.equal(bars.at(-1)?.month, '2026-12');
  assert.equal(bars.at(-1)?.count, 1);
  assert.equal(bars.at(-2)?.count, 1);
  assert.equal(bars[0]?.month, '2026-01');
  assert.equal(
    bars.reduce((sum, bar) => sum + bar.count, 0),
    2,
  );
});

test('Trang tin: "N nguồn" đủ mọi bản ghi theo thứ tự, bản ghi không link không có ↗; Đọc tiếp ưu tiên cùng chuyện', async (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const snapshot = loadSnapshot(db, { demoPublic: false });
  const one = snapshot.visible.find((c) => c.id === 1);
  assert.ok(one);
  assert.deepEqual(
    cardRecords(db, one).map((r) => r.record_id),
    ['ph:a:1:m1', 'hn:a:1:m1'],
  );
  assert.deepEqual(
    nextReads(snapshot, one).map((c) => c.id),
    [3, 2],
  );
  const html = await handleCardRequest(db, 'http://localhost/t/1', '1', { demoPublic: false }).text();
  assert.match(html, /<h2 class="label-title" id="sources-1">2 nguồn<\/h2>/);
  assert.match(html, /href="https:\/\/example.com\/a"[^>]*><span class="src-title">APIZ trên PH/);
  assert.match(html, /<span class="src-nolink"><span class="src-title">APIZ trên HN/);
  assert.match(html, /Đọc tiếp/);
  assert.match(html, /<a class="entity" href="\/companies\/ent-apiz">APIZ<\/a>/);
  assert.match(html, /class="insight-box"/);
  assert.doesNotMatch(html, /Tin 4/, 'tin kín không lọt vào Đọc tiếp');
  const fragment = await handleCardRequest(db, 'http://localhost/t/1?partial=1', '1', { demoPublic: false }).text();
  assert.doesNotMatch(fragment, /<main|<header class="site-header"/);
  assert.match(fragment, /2 nguồn/);
});

test('safeNext: nhận trang công ty, chủ đề, lưu trữ bản tin; vẫn chặn đường lạ', () => {
  assert.equal(safeNext('/companies'), '/companies');
  assert.equal(safeNext('/companies/ent-apiz'), '/companies/ent-apiz');
  assert.equal(safeNext('/topics/topic:market'), '/topics/topic:market');
  assert.equal(safeNext('/issues'), '/issues');
  assert.equal(safeNext('/profile'), '/profile');
  assert.equal(safeNext('/companies/a/b'), '/');
  assert.equal(safeNext('//evil.example/companies'), '/');
  assert.equal(safeNext('/admin'), '/');
});
