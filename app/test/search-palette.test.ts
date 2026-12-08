import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { upsertSource } from '../src/db/repo.ts';
import { indexCardText } from '../src/db/search.ts';
import { loadSnapshot } from '../src/reader/data.ts';
import {
  markWatchSeen,
  setWatch,
  setWatchTopic,
  watchFreshCount,
  watchGroups,
  watchedEntityIds,
  watchedTopicIds,
} from '../src/reader/library.ts';
import {
  buildSearchPayload,
  hotPicks,
  isSourceUrlLike,
  normalizeSourceUrl,
  searchCompanies,
  searchTopics,
} from '../src/reader/search-palette.ts';
import { createSession, ensureDemoReader } from '../src/reader/session.ts';
import { handleFeedbackState, handleSearch, handleWatchPost } from '../src/reader/session-http.ts';
import { createTempDb } from './helpers.ts';

/**
 * Ô tìm ⌘K có tab (việc 6) và Theo dõi chủ đề (việc 8):
 * "Đang nóng" 7 ngày, tra link nguồn, nhóm kết quả, watch_item kind='topic'.
 */

const AT = '2026-12-05T01:00:00.000Z';
const NOW = new Date('2026-12-07T00:00:00.000Z');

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
  input: {
    entity: string;
    entityName: string;
    headline: string;
    tags?: string[];
    publishedAt?: string;
    url?: string;
    status?: string;
    source?: string;
  },
): void {
  const sourceId = input.source ?? 'ph';
  const recordId = `${sourceId}:ext-${id}:1:m1`;
  const at = input.publishedAt ?? AT;
  const url = input.url ?? `https://example.com/${id}`;
  const tags = input.tags ?? [];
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
  ).run(recordId, sourceId, `h${id}`, url, at, at, `ext-${id}`, at);
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (?, ?, ?, ?, 'Tóm tắt về sản phẩm', NULL, ?, 'product', ?, 50, ?, 'human', ?, ?, ?, ?, ?, 'template', 'ten', 1)`,
  ).run(
    id,
    input.entity,
    `s-${id}`,
    input.headline,
    JSON.stringify([recordId]),
    JSON.stringify(tags),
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
  seedCard(db, 1, {
    entity: 'e-apiz',
    entityName: 'APIZ',
    headline: 'APIZ ra mắt khoá API',
    tags: ['topic:market'],
    publishedAt: '2026-12-06T01:00:00.000Z',
    url: 'https://www.example.com/a/?utm_source=feed&utm_medium=rss',
  });
  seedCard(db, 2, {
    entity: 'e-ploid',
    entityName: 'Ploid',
    headline: 'Ploid hỗ trợ tìm kiếm AI Agent',
    tags: ['topic:market', 'topic:ai-tooling'],
    publishedAt: '2026-12-05T01:00:00.000Z',
    url: 'https://example.com/b',
  });
  seedCard(db, 3, {
    entity: 'e-apiz',
    entityName: 'APIZ',
    headline: 'APIZ mở văn phòng cũ',
    tags: ['topic:market'],
    publishedAt: '2026-11-20T01:00:00.000Z',
    url: 'https://example.com/c/',
  });
  seedCard(db, 4, {
    entity: 'e-apiz',
    entityName: 'APIZ',
    headline: 'APIZ gỡ',
    tags: ['topic:market'],
    status: 'removed',
  });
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

test('normalizeSourceUrl: bỏ www, "/" cuối, utm_*; isSourceUrlLike phân biệt link và chữ', () => {
  assert.equal(
    normalizeSourceUrl('https://www.Example.com/a/?utm_source=x&utm_medium=y'),
    'example.com/a',
  );
  assert.equal(normalizeSourceUrl('http://example.com/a'), 'example.com/a');
  assert.equal(normalizeSourceUrl('https://example.com/a/?b=2&a=1&utm_campaign=z'), 'example.com/a?a=1&b=2');
  assert.equal(normalizeSourceUrl('not a url'), null);
  assert.equal(normalizeSourceUrl('ftp://example.com/x'), null);

  assert.equal(isSourceUrlLike('https://openai.com/blog/x'), true);
  assert.equal(isSourceUrlLike('www.openai.com/blog/x'), true);
  assert.equal(isSourceUrlLike('openai.com/blog/x'), true);
  assert.equal(isSourceUrlLike('google.com'), false, 'tên miền trần vẫn tìm công ty');
  assert.equal(isSourceUrlLike('APIZ ra mắt'), false);
});

test('Đang nóng: công ty/chủ đề nhiều tin nhất 7 ngày (kèm số), 5 tin mới nhất; tab lọc nhóm', (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const snapshot = loadSnapshot(db);
  const hot = hotPicks(snapshot, NOW);
  assert.deepEqual(
    hot.companies.map((item) => [item.name, item.count]),
    [
      ['APIZ', 1],
      ['Ploid', 1],
    ],
  );
  assert.deepEqual(
    hot.topics.map((item) => [item.tag, item.count]),
    [
      ['topic:market', 2],
      ['topic:ai-tooling', 1],
    ],
  );
  assert.deepEqual(hot.news.map((item) => item.id), [1, 2, 3]);

  const payload = buildSearchPayload(db, snapshot, { q: '', now: NOW });
  assert.equal(payload.mode, 'empty');
  assert.equal(payload.tab, 'all');
  assert.deepEqual(payload.groups.news.map((item) => item.id), [1, 2, 3]);
  assert.equal(payload.groups.companies.length, 2);
  assert.equal(payload.groups.topics.length, 2);

  const companies = buildSearchPayload(db, snapshot, { q: '', tab: 'companies', now: NOW });
  assert.equal(companies.groups.news.length, 0);
  assert.equal(companies.groups.topics.length, 0);
  assert.equal(companies.groups.companies.length, 2);

  const news = buildSearchPayload(db, snapshot, { q: '', tab: 'news', now: NOW });
  assert.equal(news.groups.companies.length, 0);
  assert.deepEqual(news.groups.news.map((item) => item.id), [1, 2, 3]);
});

test('Tìm chữ: nhóm tin/công ty/chủ đề; tab=companies chỉ trả công ty; results giữ hành vi cũ', async (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const snapshot = loadSnapshot(db);

  assert.deepEqual(searchCompanies(snapshot, 'apiz').map((item) => [item.name, item.count]), [['APIZ', 2]]);
  assert.deepEqual(
    searchTopics(snapshot, 'market').map((item) => [item.tag, item.count]),
    [['topic:market', 3]],
  );

  const all = buildSearchPayload(db, snapshot, { q: 'APIZ', now: NOW });
  assert.equal(all.mode, 'text');
  assert.deepEqual(all.groups.news.map((item) => item.id), [1, 3]);
  assert.deepEqual(all.groups.companies.map((item) => item.id), ['e-apiz']);
  assert.deepEqual(all.results.map((item) => item.id), [1, 3], 'khoá results cũ');
  assert.equal(all.results[0]?.href, '/news/1');

  const onlyCompanies = buildSearchPayload(db, snapshot, { q: 'APIZ', tab: 'companies', now: NOW });
  assert.equal(onlyCompanies.groups.news.length, 0);
  assert.deepEqual(onlyCompanies.groups.companies.map((item) => item.id), ['e-apiz']);

  const response = handleSearch(db, request('/api/search?q=APIZ&tab=news'), NOW);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const body = (await response.json()) as {
    mode: string;
    tab: string;
    results: Array<{ id: number }>;
    groups: { companies: unknown[] };
  };
  assert.equal(body.mode, 'text');
  assert.equal(body.tab, 'news');
  assert.deepEqual(body.results.map((item) => item.id), [1, 3]);
  assert.equal(body.groups.companies.length, 0);
});

test('Dán link nguồn: khớp sau chuẩn hoá utm, không khớp thì matched=false', async (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const snapshot = loadSnapshot(db);

  const matched = buildSearchPayload(db, snapshot, {
    q: 'https://example.com/a?utm_campaign=share',
    now: NOW,
  });
  assert.equal(matched.mode, 'url');
  assert.equal(matched.link?.matched, true);
  assert.deepEqual(matched.link?.results.map((item) => item.id), [1]);
  assert.equal(matched.link?.results[0]?.title, 'APIZ ra mắt khoá API');

  const unmatched = buildSearchPayload(db, snapshot, { q: 'https://example.com/khong-co', now: NOW });
  assert.equal(unmatched.mode, 'url');
  assert.equal(unmatched.link?.matched, false);
  assert.deepEqual(unmatched.link?.results, []);
  assert.deepEqual(unmatched.results, []);

  const removed = buildSearchPayload(db, snapshot, { q: 'https://example.com/4', now: NOW });
  assert.equal(removed.link?.matched, false, 'thẻ đã gỡ không hiện');

  const response = handleSearch(db, request('/api/search?q=https%3A%2F%2Fexample.com%2Fb'), NOW);
  const body = (await response.json()) as { mode: string; link: { matched: boolean; results: Array<{ id: number }> } };
  assert.equal(body.mode, 'url');
  assert.equal(body.link.matched, true);
  assert.deepEqual(body.link.results.map((item) => item.id), [2]);
});

test('Theo dõi chủ đề: một dòng mỗi chủ đề, bỏ được, chủ đề lạ → false; nhóm tin và đếm tin mới', (t) => {
  const { db } = createTempDb(t);
  seedAll(db);
  const { readerId } = signedIn(db);

  assert.equal(setWatchTopic(db, readerId, 'topic:market', true, NOW), true);
  assert.equal(setWatchTopic(db, readerId, 'topic:market', true, NOW), true, 'không nhân đôi');
  assert.equal(setWatchTopic(db, readerId, 'topic:khong-co', true, NOW), false);
  assert.deepEqual(watchedTopicIds(db, readerId), ['topic:market']);

  const stored = db
    .prepare(`SELECT kind, entity_id, query, origin, status FROM watch_item WHERE reader_id = ?`)
    .all(readerId) as Array<{ kind: string; entity_id: string | null; query: string; origin: string; status: string }>;
  assert.equal(stored.length, 1);
  assert.deepEqual(stored[0], {
    kind: 'topic',
    entity_id: null,
    query: 'topic:market',
    origin: 'manual',
    status: 'active',
  });

  const snapshot = loadSnapshot(db);
  const groups = watchGroups(db, readerId, snapshot, null);
  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.kind, 'topic');
  assert.equal(groups[0]?.name, 'Thị trường');
  assert.equal(groups[0]?.href, '/topics/topic%3Amarket');
  assert.deepEqual(groups[0]?.cards.map((card) => card.id), [1, 2, 3]);

  markWatchSeen(db, readerId, new Date('2026-12-04T00:00:00.000Z'));
  assert.equal(watchFreshCount(db, readerId, snapshot), 2);
  markWatchSeen(db, readerId, NOW);
  assert.equal(watchFreshCount(db, readerId, snapshot), 0);

  // Công ty và chủ đề cùng khớp một thẻ thì chỉ đếm thẻ đó một lần.
  assert.equal(setWatch(db, readerId, 'e-apiz', true, NOW), true);
  markWatchSeen(db, readerId, new Date('2026-12-05T12:00:00.000Z'));
  assert.equal(watchFreshCount(db, readerId, snapshot), 1);
  assert.deepEqual(watchedEntityIds(db, readerId), ['e-apiz']);
  assert.equal(watchGroups(db, readerId, snapshot, null).length, 2);

  assert.equal(setWatchTopic(db, readerId, 'topic:market', false, NOW), true);
  assert.deepEqual(watchedTopicIds(db, readerId), []);
});

test('API /api/follow kind=topic: khách 401, khác nguồn 403, thiếu input 400, chủ đề lạ 404; trạng thái có watchingTopics', async (t) => {
  const { db } = createTempDb(t);
  seedAll(db);

  assert.equal((await handleWatchPost(db, request('/api/follow', { kind: 'topic', query: 'topic:market', on: true }), NOW)).status, 401);

  const { cookie } = signedIn(db);
  const cross = { cookie, origin: 'https://evil.example' };
  assert.equal(
    (await handleWatchPost(db, request('/api/follow', { kind: 'topic', query: 'topic:market', on: true }, cross), NOW))
      .status,
    403,
  );
  assert.equal(
    (await handleWatchPost(db, request('/api/follow', { kind: 'topic', on: true }, { cookie }), NOW)).status,
    400,
  );
  assert.equal(
    (await handleWatchPost(db, request('/api/follow', { kind: 'topic', query: 'topic:la', on: true }, { cookie }), NOW))
      .status,
    404,
  );

  const followed = await handleWatchPost(
    db,
    request('/api/follow', { kind: 'topic', query: 'topic:market', on: true }, { cookie }),
    NOW,
  );
  assert.equal(followed.status, 200);
  assert.deepEqual(((await followed.json()) as { watchingTopics: string[] }).watchingTopics, ['topic:market']);

  const state = (await handleFeedbackState(db, request('/api/feedback', undefined, { cookie }), NOW).json()) as {
    watching: string[];
    watchingTopics: string[];
  };
  assert.deepEqual(state.watching, []);
  assert.deepEqual(state.watchingTopics, ['topic:market']);

  const off = await handleWatchPost(
    db,
    request('/api/follow', { kind: 'topic', query: 'topic:market', on: false }, { cookie }),
    NOW,
  );
  assert.deepEqual(((await off.json()) as { watchingTopics: string[] }).watchingTopics, []);
});
