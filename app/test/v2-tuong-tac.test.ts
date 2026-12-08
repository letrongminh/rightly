import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { upsertSource } from '../src/db/repo.ts';
import { indexCardText } from '../src/db/search.ts';
import { deleteCards } from '../src/jobs/lifecycle.ts';
import { loadSnapshot } from '../src/reader/data.ts';
import {
  MAX_SAVED,
  markWatchSeen,
  mergeSaved,
  savedCardIds,
  searchVisible,
  setSaved,
  setWatch,
  watchFreshCount,
  watchGroups,
  watchedEntityIds,
} from '../src/reader/library.ts';
import { createSession, ensureDemoReader } from '../src/reader/session.ts';
import {
  handleFeedbackState,
  handleSavedPost,
  handleSearch,
  handleWatchPost,
  safeNext,
} from '../src/reader/session-http.ts';
import { deleteReader } from '../src/readers/retention.ts';
import { createTempDb } from './helpers.ts';

/** Lưu đồng bộ, Theo dõi, Tìm, quay về sau đăng nhập (DESIGN.md §6.9, migration 011). */

const AT = '2026-12-05T01:00:00.000Z';
const NOW = new Date('2026-12-06T03:00:00.000Z');

function seedSource(db: Db, id: string, publicDisplay = true): void {
  upsertSource(db, {
    id,
    name: `Nguồn ${id}`,
    tier: 'grey',
    kind: 'rss',
    config: {
      id,
      publicDisplay,
      publicIndex: true,
      source: { lane: 'product' },
      spec: { tier: 'grey', connector: 'rss', name: `Nguồn ${id}` },
    },
    now: AT,
  });
}

function seedCard(
  db: Db,
  id: number,
  input: { entity: string; entityName: string; headline: string; source?: string; status?: string; publishedAt?: string },
): void {
  const sourceId = input.source ?? 'ph';
  const recordId = `${sourceId}:ext-${id}:1:m1`;
  const at = input.publishedAt ?? AT;
  db.prepare(
    `INSERT OR IGNORE INTO entity (id, kind, name, created_at, updated_at) VALUES (?, 'company', ?, ?, ?)`,
  ).run(input.entity, input.entityName, AT, AT);
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id, status,
       first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES (?, '2026-W49', 30, '[]', NULL, 'new', ?, ?, 1, ?, 50, ?)`,
  ).run(`s-${id}`, at, at, JSON.stringify([sourceId]), at);
  db.prepare(
    `INSERT INTO source_record (record_id, source_id, content_version, content_hash, mapping_version, record_type,
       url, link_status, published_at, observed_at, title, quote, external_key, created_at)
     VALUES (?, ?, 1, ?, 'm1', 'launch', ?, 'verified', ?, ?, 'Tin', 'Trích', ?, ?)`,
  ).run(recordId, sourceId, `h${id}`, `https://example.com/${id}`, at, at, `ext-${id}`, at);
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (?, ?, ?, ?, 'Tóm tắt về sản phẩm', NULL, ?, 'product', '[]', 50, ?, 'human', ?, ?, ?, ?, ?, 'template', 'ten', 1)`,
  ).run(
    id,
    input.entity,
    `s-${id}`,
    input.headline,
    JSON.stringify([recordId]),
    `v${id}`,
    input.status ?? 'published',
    input.status === 'removed' ? AT : null,
    at,
    at,
    at,
  );
  indexCardText(db, { cardId: id, headline: input.headline, body: 'Tóm tắt về sản phẩm', lang: 'vi' });
}

function seedAll(db: Db): void {
  seedSource(db, 'ph');
  seedSource(db, 'an', false);
  seedCard(db, 1, { entity: 'e-apiz', entityName: 'APIZ', headline: 'APIZ ra mắt khoá API' });
  seedCard(db, 2, { entity: 'e-ploid', entityName: 'Ploid', headline: 'Ploid hỗ trợ tìm kiếm AI Agent' });
  seedCard(db, 3, { entity: 'e-apiz', entityName: 'APIZ', headline: 'APIZ gỡ', status: 'removed' });
  seedCard(db, 4, { entity: 'e-an', entityName: 'Ẩn Corp', headline: 'Ẩn Corp ra mắt agent', source: 'an' });
}

function request(path: string, body?: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { host: 'localhost', 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function signedIn(db: Db): { readerId: string; cookie: string } {
  const readerId = ensureDemoReader(db, NOW, {} as NodeJS.ProcessEnv);
  const { token } = createSession(db, readerId, NOW);
  return { readerId, cookie: `rightly_session=${token}` };
}

test('safeNext: chỉ đường dẫn nội bộ của trang đọc, bỏ ?r=, chặn open redirect', () => {
  assert.equal(safeNext('/news/12'), '/news/12');
  assert.equal(safeNext('/issues/3?r=abc&x=1'), '/issues/3?x=1');
  assert.equal(safeNext('/saved'), '/saved');
  assert.equal(safeNext('/search?q=apiz'), '/search?q=apiz');
  for (const bad of ['//evil.example', 'https://evil.example', '/\\evil.example', 'javascript:alert(1)', '/api/delete-account', '/news/abc', '', null, '/t\n/1']) {
    assert.equal(safeNext(bad), '/', String(bad));
  }
});

test('Lưu: bật/tắt, thẻ không có → false, gộp danh sách trình duyệt giữ thứ tự và có trần', (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const { readerId } = signedIn(db);
  assert.equal(setSaved(db, readerId, 1, true, NOW), true);
  assert.equal(setSaved(db, readerId, 999, true, NOW), false);
  assert.deepEqual(savedCardIds(db, readerId), [1]);
  assert.equal(mergeSaved(db, readerId, [2, 1, 999, 4], new Date(NOW.getTime() + 60_000)), 2);
  assert.deepEqual(savedCardIds(db, readerId), [2, 4, 1]);
  assert.equal(setSaved(db, readerId, 2, false, NOW), true);
  assert.deepEqual(savedCardIds(db, readerId), [4, 1]);
  assert.ok(MAX_SAVED >= 100);
});

test('Theo dõi: một dòng mỗi công ty, bỏ được, thực thể lạ → false; nhóm tin chỉ tin công khai; đếm tin mới', (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const { readerId } = signedIn(db);
  assert.equal(setWatch(db, readerId, 'e-apiz', true, NOW), true);
  assert.equal(setWatch(db, readerId, 'e-apiz', true, NOW), true);
  assert.equal(setWatch(db, readerId, 'khong-co', true, NOW), false);
  assert.deepEqual(watchedEntityIds(db, readerId), ['e-apiz']);
  const snapshot = loadSnapshot(db);
  const [group] = watchGroups(db, readerId, snapshot, null);
  assert.equal(group?.name, 'APIZ');
  assert.deepEqual(group?.cards.map((card) => card.id), [1]);
  markWatchSeen(db, readerId, new Date('2026-12-04T00:00:00.000Z'));
  assert.equal(watchFreshCount(db, readerId, snapshot), 1);
  markWatchSeen(db, readerId, NOW);
  assert.equal(watchFreshCount(db, readerId, snapshot), 0);
  assert.equal(setWatch(db, readerId, 'e-apiz', false, NOW), true);
  assert.deepEqual(watchedEntityIds(db, readerId), []);
});

test('Tìm: tên công ty và toàn văn; không trả tin đã gỡ hay nguồn tắt công khai; câu ngắn → rỗng', async (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const snapshot = loadSnapshot(db, { demoPublic: false });
  assert.deepEqual(searchVisible(db, snapshot, 'apiz').map((card) => card.id), [1]);
  assert.deepEqual(searchVisible(db, snapshot, 'tim kiem').map((card) => card.id), [2]);
  assert.deepEqual(searchVisible(db, snapshot, 'agent').map((card) => card.id), [2]);
  assert.deepEqual(searchVisible(db, snapshot, 'Ẩn Corp'), []);
  assert.deepEqual(searchVisible(db, snapshot, 'a'), []);
  const response = handleSearch(db, request('/api/search?q=APIZ'));
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const body = (await response.json()) as { results: Array<{ id: number; entity: string }> };
  assert.deepEqual(body.results.map((item) => item.id), [1]);
  assert.equal(body.results[0]?.entity, 'APIZ');
});

test('API Lưu / Theo dõi: khách 401, khác nguồn 403, đã đăng nhập ghi được; trạng thái trả saved + watching', async (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  assert.equal((await handleSavedPost(db, request('/api/save', { card_id: 1, on: true }), NOW)).status, 401);
  assert.equal((await handleWatchPost(db, request('/api/follow', { entity_id: 'e-apiz', on: true }), NOW)).status, 401);
  const { cookie } = signedIn(db);
  const cross = { cookie, origin: 'https://evil.example' };
  assert.equal((await handleSavedPost(db, request('/api/save', { card_id: 1, on: true }, cross), NOW)).status, 403);
  assert.equal((await handleWatchPost(db, request('/api/follow', { entity_id: 'e-apiz', on: true }, cross), NOW)).status, 403);
  const saved = await handleSavedPost(db, request('/api/save', { card_id: 1, on: true }, { cookie }), NOW);
  assert.deepEqual(((await saved.json()) as { saved: string[] }).saved, ['1']);
  const merged = await handleSavedPost(db, request('/api/save', { merge: [2, 'x', 999] }, { cookie }), NOW);
  assert.equal(((await merged.json()) as { added: number }).added, 1);
  assert.equal((await handleSavedPost(db, request('/api/save', { card_id: 1 }, { cookie }), NOW)).status, 400);
  const watched = await handleWatchPost(db, request('/api/follow', { entity_id: 'e-apiz', on: true }, { cookie }), NOW);
  assert.deepEqual(((await watched.json()) as { watching: string[] }).watching, ['e-apiz']);
  const state = (await handleFeedbackState(db, request('/api/feedback', undefined, { cookie }), NOW).json()) as {
    saved: string[];
    watching: string[];
  };
  assert.equal(state.saved.length, 2);
  assert.deepEqual(state.watching, ['e-apiz']);
});

test('Xoá tài khoản xoá Lưu, Theo dõi, lần xem; xoá hẳn thẻ (DSAR nguồn) không bị khoá ngoại saved_card chặn', (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const { readerId } = signedIn(db);
  setSaved(db, readerId, 1, true, NOW);
  setSaved(db, readerId, 2, true, NOW);
  setWatch(db, readerId, 'e-apiz', true, NOW);
  markWatchSeen(db, readerId, NOW);
  deleteCards(db, [2]);
  assert.deepEqual(savedCardIds(db, readerId), [1]);
  const result = deleteReader(db, readerId, { now: NOW, actor: 'reader' });
  assert.equal(result.rows.saved_card, 1);
  assert.equal(result.rows.watch_item, 1);
  assert.equal(result.rows.watch_seen, 1);
  for (const table of ['saved_card', 'watch_item', 'watch_seen']) {
    const n = (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
    assert.equal(n, 0, table);
  }
});
