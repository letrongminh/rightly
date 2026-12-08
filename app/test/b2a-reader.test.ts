import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { upsertSource } from '../src/db/repo.ts';
import { handleBeacon, isBotUserAgent, resetBeaconStats, anonIdFromCookies } from '../src/reader/beacon.ts';
import { handleCardRequest } from '../src/reader/card-page.ts';
import {
  getClosedIssue,
  issueCardRows,
  latestClosedIssue,
  loadSnapshot,
  removedIssueCards,
} from '../src/reader/data.ts';
import { filterPublicCards } from '../src/reader/public.ts';
import type { SourceFlagRow } from '../src/reader/public.ts';
import { createTempDb } from './helpers.ts';

const AT = '2026-12-02T03:00:00.000Z';

function seedSourceWithFlags(
  db: Db,
  id: string,
  flags: { publicDisplay?: boolean; publicIndex?: boolean } = {},
): void {
  upsertSource(db, {
    id,
    name: `Nguồn ${id}`,
    tier: 'grey',
    kind: 'rss',
    config: {
      id,
      publicDisplay: flags.publicDisplay === true,
      publicIndex: flags.publicIndex === true,
      source: { lane: 'product' },
      spec: { tier: 'grey', connector: 'rss', name: `Nguồn ${id}` },
    },
    now: AT,
  });
}

interface SeedCard {
  id?: number;
  status?: 'published' | 'removed';
  sourceId?: string;
  lane?: string | null;
  headline?: string;
  body?: string | null;
  consequence?: string | null;
  score?: number;
  storyId?: string;
  publishedAt?: string;
}

function seedCard(db: Db, input: SeedCard = {}): number {
  const id = input.id ?? 1;
  const sourceId = input.sourceId ?? 'ph';
  const storyId = input.storyId ?? `story-${id}`;
  const recordId = `${sourceId}:ext-${id}:1:m1`;
  db.prepare(
    `INSERT OR IGNORE INTO entity (id, kind, name, created_at, updated_at)
     VALUES (?, 'product', ?, ?, ?)`,
  ).run(`ent-${id}`, `Thực thể ${id}`, AT, AT);
  db.prepare(
    `INSERT OR IGNORE INTO story (story_id, window_anchor, window_days, occurrence_ids_json,
       lead_occurrence_id, status, first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES (?, '2026-W49', 30, '[]', NULL, 'new', ?, ?, 1, ?, ?, ?)`,
  ).run(storyId, AT, AT, JSON.stringify([sourceId]), input.score ?? 50, AT);
  db.prepare(
    `INSERT OR IGNORE INTO source_record (record_id, source_id, content_version, content_hash,
       mapping_version, record_type, url, link_status, published_at, observed_at, title, quote,
       external_key, created_at)
     VALUES (?, ?, 1, ?, 'm1', 'launch', ?, 'verified', ?, ?, ?, ?, ?, ?)`,
  ).run(
    recordId,
    sourceId,
    `hash-${id}`,
    `https://example.com/${id}`,
    input.publishedAt ?? AT,
    AT,
    `Tin ${id}`,
    input.body ?? 'Trích nguồn ngắn',
    `ext-${id}`,
    AT,
  );
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi,
       record_ids_json, lane, tags_json, score, card_version, selected_by, status, removed_at,
       published_at, created_at, updated_at, text_origin, template_id, template_version)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, 'human', ?, ?, ?, ?, ?, 'template', 'ten', 1)`,
  ).run(
    id,
    `ent-${id}`,
    storyId,
    input.headline ?? `Tiêu đề tin ${id}`,
    input.body ?? 'Tóm tắt tin',
    input.consequence ?? null,
    JSON.stringify([recordId]),
    input.lane === undefined ? 'product' : input.lane,
    input.score ?? 50,
    `v-${id}`,
    input.status ?? 'published',
    input.status === 'removed' ? AT : null,
    input.publishedAt ?? AT,
    AT,
    AT,
  );
  return id;
}

function seedIssue(db: Db, issueNo: number, closed: boolean, cardIds: number[], day = '2026-12-02'): void {
  db.prepare(
    `INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at)
     VALUES (?, ?, ?, NULL, ?)`,
  ).run(issueNo, day, closed ? AT : null, AT);
  cardIds.forEach((cardId, index) => {
    db.prepare('INSERT INTO issue_card (issue_no, card_id, position) VALUES (?, ?, ?)').run(
      issueNo,
      cardId,
      index + 1,
    );
  });
}

test('D11: chỉ hiện thẻ khi MỌI nguồn bật publicDisplay; demoPublic bỏ qua cờ', () => {
  const sources = new Map<string, SourceFlagRow>([
    ['ok', { id: 'ok', name: 'OK', config_json: JSON.stringify({ publicDisplay: true }) }],
    ['no', { id: 'no', name: 'NO', config_json: JSON.stringify({ publicDisplay: false }) }],
    ['thiếu', { id: 'thiếu', name: 'Thiếu', config_json: '{}' }],
  ]);
  const cards = [
    { id: 1, sourceIds: ['ok'] },
    { id: 2, sourceIds: ['ok', 'no'] },
    { id: 3, sourceIds: ['thiếu'] },
    { id: 4, sourceIds: [] as string[] },
  ];

  const normal = filterPublicCards(cards, sources);
  assert.deepEqual(
    normal.visible.map((card) => card.id),
    [1],
  );
  assert.deepEqual(
    normal.hidden.map((card) => card.id),
    [2, 3, 4],
  );
  assert.equal(normal.hiddenBySource.no, 1);
  assert.equal(normal.hiddenBySource['(không rõ)'], 1);

  const demo = filterPublicCards(cards, sources, { demoPublic: true });
  assert.equal(demo.visible.length, 4);
  assert.equal(demo.hidden.length, 0);
});

test('D11: cờ đọc từ source.config_json, thiếu cờ = tắt', (t) => {
  const { db } = createTempDb(t);
  seedSourceWithFlags(db, 'a', { publicDisplay: true, publicIndex: true });
  seedSourceWithFlags(db, 'b', { publicDisplay: false });
  const snapshot = loadSnapshot(db, { demoPublic: false });
  assert.equal(snapshot.sourceMap.get('a')?.flags.publicDisplay, true);
  assert.equal(snapshot.sourceMap.get('a')?.flags.publicIndex, true);
  assert.equal(snapshot.sourceMap.get('b')?.flags.publicDisplay, false);
  assert.equal(snapshot.sourceMap.get('b')?.flags.publicIndex, false);
});

test('beacon: bỏ qua bot và HEAD, không ghi read_event', async (t) => {
  const { db } = createTempDb(t);
  resetBeaconStats();
  assert.equal(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(isBotUserAgent('Mozilla/5.0 (Macintosh) Safari/605'), false);

  const bot = await handleBeacon(
    db,
    new Request('http://localhost/api/beacon', {
      method: 'POST',
      headers: { 'user-agent': 'Googlebot/2.1', 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'card_open', cardId: 1 }),
    }),
  );
  assert.equal(bot.status, 204);

  const head = await handleBeacon(
    db,
    new Request('http://localhost/api/beacon', {
      method: 'HEAD',
      headers: { 'user-agent': 'Mozilla/5.0' },
    }),
  );
  assert.equal(head.status, 204);

  const count = db.prepare('SELECT count(*) AS n FROM read_event').get() as { n: number };
  assert.equal(count.n, 0);
});

test('beacon: anon_id chỉ ghi khi đã đồng ý cookie (D8)', async (t) => {
  const { db } = createTempDb(t);
  resetBeaconStats();
  assert.equal(anonIdFromCookies('rightly_consent=yes; anon_id=abcdefghijklmnop'), 'abcdefghijklmnop');
  assert.equal(anonIdFromCookies('rightly_consent=no; anon_id=abcdefghijklmnop'), null);
  assert.equal(anonIdFromCookies('anon_id=abcdefghijklmnop'), null);

  const withConsent = await handleBeacon(
    db,
    new Request('http://localhost/api/beacon', {
      method: 'POST',
      headers: {
        'user-agent': 'Mozilla/5.0',
        'content-type': 'application/json',
        cookie: 'rightly_consent=yes; anon_id=abcdefghijklmnop',
      },
      body: JSON.stringify({ kind: 'issue_open', issueNo: null }),
    }),
  );
  assert.equal(withConsent.status, 204);

  const withoutConsent = await handleBeacon(
    db,
    new Request('http://localhost/api/beacon', {
      method: 'POST',
      headers: {
        'user-agent': 'Mozilla/5.0',
        'content-type': 'application/json',
        cookie: 'anon_id=abcdefghijklmnop',
      },
      body: JSON.stringify({ kind: 'issue_open', issueNo: null }),
    }),
  );
  assert.equal(withoutConsent.status, 204);

  const rows = db.prepare('SELECT anon_id FROM read_event ORDER BY id').all() as Array<{
    anon_id: string | null;
  }>;
  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.anon_id, 'abcdefghijklmnop');
  assert.equal(rows[1]?.anon_id, null);
});

test('trang tin: thẻ bị Gỡ trả 410, không có trả 404', async (t) => {
  const { db } = createTempDb(t);
  seedSourceWithFlags(db, 'ph', { publicDisplay: true, publicIndex: true });
  seedCard(db, { id: 1, status: 'removed', headline: 'Tin đã gỡ' });

  const gone = handleCardRequest(db, 'http://localhost/t/1', '1');
  assert.equal(gone.status, 410);
  const html = await gone.text();
  assert.match(html, /Tin đã được gỡ/);
  assert.match(html, /href="\/"/);

  const missing = handleCardRequest(db, 'http://localhost/t/999', '999');
  assert.equal(missing.status, 404);
});

test('trang tin: 200 có tiêu đề, OG; noindex theo publicIndex; no-referrer khi có ?r=', async (t) => {
  const { db } = createTempDb(t);
  seedSourceWithFlags(db, 'ph', { publicDisplay: true, publicIndex: false });
  seedCard(db, { id: 7, headline: 'Một sự kiện thật', body: 'Tóm tắt thật' });

  const response = handleCardRequest(db, 'http://localhost/t/7?r=abc', '7');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  const html = await response.text();
  assert.match(html, /Một sự kiện thật/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /name="robots" content="noindex"/);
});

test('trang tin: nguồn không công khai thì khách chưa đăng nhập nhận 404', (t) => {
  const { db } = createTempDb(t);
  seedSourceWithFlags(db, 'ph', { publicDisplay: false, publicIndex: false });
  seedCard(db, { id: 3, headline: 'Tin chờ duyệt' });
  const response = handleCardRequest(db, 'http://localhost/t/3', '3');
  assert.equal(response.status, 404);

  const demo = handleCardRequest(db, 'http://localhost/t/3', '3', { demoPublic: true });
  assert.equal(demo.status, 200);
});

test('/issues/<số>: số chưa chốt không tồn tại (404), số đã chốt đọc được; đếm tin đã gỡ', (t) => {
  const { db } = createTempDb(t);
  seedSourceWithFlags(db, 'ph', { publicDisplay: true, publicIndex: true });
  seedCard(db, { id: 1, storyId: 's-issue' });
  seedCard(db, { id: 2, storyId: 's-issue', status: 'removed' });
  seedIssue(db, 1, false, [1], '2026-12-01');
  seedIssue(db, 2, true, [1, 2], '2026-12-02');

  assert.equal(getClosedIssue(db, 1), null, 'số chưa chốt phải là null → 404');
  const closed = getClosedIssue(db, 2);
  assert.ok(closed);
  assert.equal(closed.issue_no, 2);
  assert.equal(getClosedIssue(db, 9), null);

  assert.equal(removedIssueCards(db, 2), 1);
  assert.deepEqual(
    issueCardRows(db, 2).map((card) => card.id),
    [1, 2],
  );

  assert.equal(latestClosedIssue(db)?.issue_no, 2);
});

test('dòng meta ghi ngày của nguồn, không phải lúc RIGHTLY đăng thẻ', (t) => {
  const { db } = createTempDb(t);
  seedSourceWithFlags(db, 'ph', { publicDisplay: true });
  seedCard(db, { id: 1, publishedAt: '2026-12-02T03:00:00.000Z' });
  // Thẻ được đăng tự động ba ngày sau khi nguồn đăng tin.
  db.prepare("UPDATE card SET published_at = '2026-12-05T12:00:00.000Z' WHERE id = 1").run();
  const snapshot = loadSnapshot(db, { demoPublic: true });
  const card = snapshot.cards.find((item) => item.id === 1);
  assert.equal(card?.sourceDate, '2026-12-02T03:00:00.000Z');
});
