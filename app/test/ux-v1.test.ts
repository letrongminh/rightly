import assert from 'node:assert/strict';
import { test } from 'node:test';
import { upsertSource } from '../src/db/repo.ts';
import { handleCardRequest } from '../src/reader/card-page.ts';
import { loadSnapshot, recentClosedIssues } from '../src/reader/data.ts';
import { AVATAR_TONES, avatarTone, entityInitials } from '../src/reader/format.ts';
import { createTempDb } from './helpers.ts';

/** V1 lớp thị giác (kien-truc/09): ô thực thể, tên thực thể, số gần đây. */

const AT = '2026-12-05T01:00:00.000Z';

test('entityInitials: hai chữ đầu của hai từ đầu; một từ lấy hai ký tự; bỏ ngoặc; rỗng → ?', () => {
  assert.equal(entityInitials('HubSpot Prospecting Agent'), 'HP');
  assert.equal(entityInitials('APIZ'), 'AP');
  assert.equal(entityInitials('Bệnh viện thuê phần mềm quản lý (HIS)'), 'BV');
  assert.equal(entityInitials('“Ưu đãi” mới'), 'ƯĐ');
  assert.equal(entityInitials('   '), '?');
  assert.equal(entityInitials(null), '?');
});

test('avatarTone: tất định, trong bảng màu cố định', () => {
  for (const key of ['ent-1', 'ent-2', 'company:apiz', '', 'Ứng dụng']) {
    const tone = avatarTone(key);
    assert.equal(tone, avatarTone(key));
    assert.ok(Number.isInteger(tone) && tone >= 0 && tone < AVATAR_TONES);
  }
  const spread = new Set(Array.from({ length: 64 }, (_, i) => avatarTone(`ent-${i}`)));
  assert.ok(spread.size >= 6, 'màu phải trải đều, không dồn một tông');
});

function seed(db: ReturnType<typeof createTempDb>['db']): void {
  upsertSource(db, {
    id: 'ph',
    name: 'Product Hunt',
    tier: 'grey',
    kind: 'rss',
    config: {
      id: 'ph',
      publicDisplay: true,
      publicIndex: true,
      source: { lane: 'product' },
      spec: { tier: 'grey', connector: 'rss', name: 'Product Hunt' },
    },
    now: AT,
  });
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at) VALUES ('ent-9', 'company', 'APIZ', ?, ?)`,
  ).run(AT, AT);
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id,
       status, first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES ('s-9', '2026-W49', 30, '[]', NULL, 'new', ?, ?, 1, '["ph"]', 50, ?)`,
  ).run(AT, AT, AT);
  db.prepare(
    `INSERT INTO source_record (record_id, source_id, content_version, content_hash, mapping_version,
       record_type, url, link_status, published_at, observed_at, title, quote, external_key, created_at)
     VALUES ('ph:ext-9:1:m1', 'ph', 1, 'h9', 'm1', 'launch', 'https://example.com/9', 'verified', ?, ?, 'Tin', 'Trích', 'ext-9', ?)`,
  ).run(AT, AT, AT);
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (9, 'ent-9', 's-9', 'APIZ ra mắt khoá API', 'Tóm tắt', NULL, '["ph:ext-9:1:m1"]', 'product',
       '[]', 50, 'v9', 'human', 'published', NULL, ?, ?, ?, 'template', 'ten', 1)`,
  ).run(AT, AT, AT);
}

test('CardView có tên thực thể; trang tin có ô chữ viết tắt + tên, tiêu đề vẫn là sự kiện (F5)', async (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const snapshot = loadSnapshot(db);
  assert.equal(snapshot.visible[0]?.entityName, 'APIZ');
  const html = await handleCardRequest(db, 'http://localhost/t/9', '9').text();
  assert.match(html, /class="avatar av-\d" aria-hidden="true">AP</);
  assert.match(html, /<p class="entity">APIZ<\/p>/);
  assert.match(html, /<h1>APIZ ra mắt khoá API<\/h1>/);
});

test('recentClosedIssues: chỉ số đã chốt, mới trước, có giới hạn', (t) => {
  const { db } = createTempDb(t);
  const insert = db.prepare(
    `INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at) VALUES (?, ?, ?, NULL, ?)`,
  );
  insert.run(1, '2026-12-04', AT, AT);
  insert.run(2, '2026-12-05', AT, AT);
  insert.run(3, '2026-12-06', null, AT);
  assert.deepEqual(
    recentClosedIssues(db, 5).map((issue) => issue.issue_no),
    [2, 1],
  );
  assert.deepEqual(
    recentClosedIssues(db, 1).map((issue) => issue.issue_no),
    [2],
  );
});
