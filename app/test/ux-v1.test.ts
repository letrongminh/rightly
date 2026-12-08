import assert from 'node:assert/strict';
import { test } from 'node:test';
import { upsertSource } from '../src/db/repo.ts';
import { handleCardRequest } from '../src/reader/card-page.ts';
import { loadSnapshot, recentClosedIssues } from '../src/reader/data.ts';
import { AVATAR_TONES, avatarTone, entityInitials } from '../src/reader/format.ts';
import { MAX_SAVED_IDS, parseSavedIds } from '../src/reader/saved.ts';
import { createTempDb } from './helpers.ts';

/** V1 lớp thị giác (DESIGN.md §6.1): ô thực thể, tên thực thể, số gần đây. */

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
  assert.match(html, /<a class="entity" href="\/companies\/ent-9">APIZ<\/a>/);
  assert.match(html, /<h1 id="card-title">APIZ ra mắt khoá API<\/h1>/);
});

test('Ý chính: dưới 3 ý thì ẩn hẳn; đủ 3 ý thì hiện khối, đoạn nguồn mở được (Việc 5)', async (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const point = (text: string) => ({
    text,
    spans: [
      {
        record_id: 'ph:ext-9:1:m1',
        field: 'title',
        start: 0,
        end: 3,
        evidence: 'Tin',
      },
    ],
  });
  db.prepare('UPDATE card SET key_points_json = ? WHERE id = 9').run(
    JSON.stringify([point('Ý một'), point('Ý hai')]),
  );
  const two = await handleCardRequest(db, 'http://localhost/t/9', '9').text();
  assert.doesNotMatch(two, /class="key-points"/, '2 ý thì không hiện khối cụt');

  db.prepare('UPDATE card SET key_points_json = ? WHERE id = 9').run(
    JSON.stringify([point('Ý một'), point('Ý hai'), point('Ý ba')]),
  );
  const three = await handleCardRequest(db, 'http://localhost/t/9', '9').text();
  assert.match(three, /<section class="key-points"/);
  assert.match(three, /<h2 class="label-title" id="key-points-9">Ý chính<\/h2>/);
  assert.match(three, /<details class="kp-evidence"><summary>Đoạn nguồn<\/summary>/);
  assert.match(three, /<blockquote class="kp-quote">“Tin”<\/blockquote>/);
  assert.match(three, /<a class="kp-link" href="https:\/\/example.com\/9"/);
  assert.equal((three.match(/<li><span class="kp-text">/g) ?? []).length, 3);

  // Ngăn chi tiết dùng chung detailArticle: cũng phải có khối Ý chính.
  const partial = await handleCardRequest(db, 'http://localhost/t/9?partial=1', '9').text();
  assert.match(partial, /<section class="key-points"/);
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

/* ---------- V1b: ngăn chi tiết, Lưu (DESIGN.md §6.8) ---------- */

test('mảnh ngăn chi tiết (?partial=1): không <main>, không khung trang, no-store + noindex, có nút Lưu', async (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const response = handleCardRequest(db, 'http://localhost/t/9?partial=1', '9');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  const html = await response.text();
  assert.doesNotMatch(html, /<main|<html|<script/);
  assert.match(html, /data-title="APIZ ra mắt khoá API"/);
  assert.match(html, /<h1 id="drawer-title">APIZ ra mắt khoá API<\/h1>/);
  assert.match(html, /data-save data-card-id="9"/);
  assert.match(html, /aria-disabled="true" data-feedback="worth"/);
  assert.doesNotMatch(html, /\sdisabled\s/);
});

test('mảnh ngăn chi tiết: tin đã gỡ 410, không có 404, đều là mảnh (không trang đầy đủ)', async (t) => {
  const { db } = createTempDb(t);
  seed(db);
  db.prepare(`UPDATE card SET status = 'removed', removed_at = ? WHERE id = 9`).run(AT);
  const gone = handleCardRequest(db, 'http://localhost/t/9?partial=1', '9');
  assert.equal(gone.status, 410);
  const goneHtml = await gone.text();
  assert.match(goneHtml, /data-gone="1"/);
  assert.doesNotMatch(goneHtml, /<html/);
  const missing = handleCardRequest(db, 'http://localhost/t/999?partial=1', '999');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /data-gone="1"/);
});

test('trang /news đầy đủ vẫn như cũ: có <main data-page="card">, cache công khai khi không ký', async (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const response = handleCardRequest(db, 'http://localhost/t/9', '9');
  assert.equal(response.headers.get('cache-control'), 'public, max-age=30, s-maxage=30');
  const html = await response.text();
  assert.match(html, /<main class="wrap detail" data-page="card" data-card="9">/);
  assert.match(html, /<h1 id="card-title">/);
});

test('parseSavedIds: chỉ số nguyên dương, bỏ trùng, giữ thứ tự, có trần', () => {
  assert.deepEqual(parseSavedIds('3,1,3,abc,-2,0,2'), [3, 1, 2]);
  assert.deepEqual(parseSavedIds(undefined), []);
  assert.deepEqual(parseSavedIds(['5,6', '7']), [5, 6]);
  const many = Array.from({ length: 300 }, (_, i) => String(i + 1)).join(',');
  assert.equal(parseSavedIds(many).length, MAX_SAVED_IDS);
});
