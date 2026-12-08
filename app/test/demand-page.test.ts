import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { upsertEvent, upsertSource, upsertSourceRecord } from '../src/db/repo.ts';
import { indexCardText } from '../src/db/search.ts';
import { renderDemandMarkdown } from '../src/demand/markdown.ts';
import {
  demandCardLinks,
  demandIndex,
  loadDemandDetail,
} from '../src/demand/page-data.ts';
import { buildSearchPayload } from '../src/reader/search-palette.ts';
import { loadSnapshot } from '../src/reader/data.ts';
import { bottomNavHtml, headerHtml, NAV_ITEMS } from '../src/reader/chrome.ts';
import { createTempDb, fakeHash } from './helpers.ts';

/**
 * Việc 3 của planning/nhu-cau-thi-truong.md: trang `/demand`.
 * Test tầng dữ liệu (lọc loại, sắp xếp, ẩn cụm 1 tín hiệu, chuyển hướng cụm
 * đã gộp, `.md`, nhóm Nhu cầu trong ⌘K) — không dựng JSX.
 */

const AT = '2026-12-01T03:00:00.000Z';
const NOW = new Date('2026-12-08T02:00:00.000Z');

function seedPublicSource(db: Db, id = 'test'): void {
  upsertSource(db, {
    id,
    name: `Nguồn ${id}`,
    tier: 'grey',
    kind: 'rss',
    config: {
      id,
      publicDisplay: true,
      publicIndex: true,
      source: { lane: 'product' },
      spec: { tier: 'grey', connector: 'rss', name: `Nguồn ${id}` },
    },
    now: AT,
  });
}

function addSignalRecord(
  db: Db,
  input: { recordId: string; title: string; occurredAt: string; sourceId?: string },
): void {
  const sourceId = input.sourceId ?? 'test';
  upsertSourceRecord(db, {
    recordId: input.recordId,
    sourceId,
    contentVersion: 1,
    contentHash: fakeHash(input.recordId),
    mappingVersion: 'v1',
    recordType: 'post',
    url: `https://example.test/${encodeURIComponent(input.recordId)}`,
    linkStatus: 'verified',
    dates: { observedAt: input.occurredAt, publishedAt: input.occurredAt.slice(0, 10) },
    title: input.title,
    text: null,
    org: null,
  });
  upsertEvent(db, {
    eventId: `event:${input.recordId}`,
    sourceId,
    eventType: 'discussion',
    externalId: `ext:${input.recordId}`,
    occurredAt: input.occurredAt,
    recordId: input.recordId,
    strength: 2,
    producer: { extractor: 'test', extractorVersion: 'v1' },
  });
}

function addCluster(
  db: Db,
  input: { id: string; kind: 'ask' | 'buy' | 'hire'; label: string; slug?: string },
): void {
  db.prepare(
    `INSERT INTO demand_cluster (id, kind, label, slug, created_at, updated_at, merged_into)
     VALUES (?, ?, ?, ?, ?, ?, NULL)`,
  ).run(input.id, input.kind, input.label, input.slug ?? input.id, AT, AT);
}

function addSignal(
  db: Db,
  input: { recordId: string; clusterId: string; kind: 'ask' | 'buy' | 'hire'; occurredAt: string; quote: string },
): void {
  addSignalRecord(db, { recordId: input.recordId, title: input.quote, occurredAt: input.occurredAt });
  db.prepare(
    `INSERT INTO demand_signal (record_id, cluster_id, kind, quote, quote_field, occurred_at,
                                source_id, merged_from, model, assigned_at)
     VALUES (?, ?, ?, ?, 'title', ?, 'test', NULL, 'test', ?)`,
  ).run(input.recordId, input.clusterId, input.kind, input.quote, input.occurredAt, input.occurredAt);
}

function seedClusters(db: Db): void {
  seedPublicSource(db);
  addCluster(db, { id: 'ask-kho', kind: 'ask', label: 'Phần mềm quản lý kho cho bán lẻ' });
  addCluster(db, { id: 'ask-le', kind: 'ask', label: 'Nhu cầu chỉ có một tín hiệu' });
  addCluster(db, { id: 'buy-may', kind: 'buy', label: 'Mua sắm máy tính phục vụ chuyển đổi số' });
  addCluster(db, { id: 'hire-sales', kind: 'hire', label: 'Nhân viên kinh doanh B2B' });

  addSignal(db, { recordId: 'test:k1:1:m1', clusterId: 'ask-kho', kind: 'ask', occurredAt: '2026-12-07T03:00:00.000Z', quote: 'Cần phần mềm quản lý kho cho ba chi nhánh' });
  addSignal(db, { recordId: 'test:k2:1:m1', clusterId: 'ask-kho', kind: 'ask', occurredAt: '2026-12-02T03:00:00.000Z', quote: 'Đang tìm phần mềm quản lý kho bán lẻ' });
  addSignal(db, { recordId: 'test:l1:1:m1', clusterId: 'ask-le', kind: 'ask', occurredAt: '2026-12-06T03:00:00.000Z', quote: 'Một nhu cầu lẻ' });
  addSignal(db, { recordId: 'test:b1:1:m1', clusterId: 'buy-may', kind: 'buy', occurredAt: '2026-12-05T03:00:00.000Z', quote: 'Mua sắm máy tính cho tỉnh' });
  addSignal(db, { recordId: 'test:b2:1:m1', clusterId: 'buy-may', kind: 'buy', occurredAt: '2026-12-01T03:00:00.000Z', quote: 'Mua máy tính phục vụ chuyển đổi số' });
  addSignal(db, { recordId: 'test:b3:1:m1', clusterId: 'buy-may', kind: 'buy', occurredAt: '2026-11-20T03:00:00.000Z', quote: 'Mua sắm thiết bị máy tính' });
}

test('demandIndex: mặc định ẩn cụm 1 tín hiệu, đếm tab theo loại, bật singles thì hiện', (t) => {
  const { db } = createTempDb(t);
  seedClusters(db);

  const view = demandIndex(db, { now: NOW });
  assert.deepEqual(
    view.clusters.map((cluster) => cluster.id),
    ['buy-may', 'ask-kho'],
  );
  assert.equal(view.counts.ask, 1);
  assert.equal(view.counts.buy, 1);
  assert.equal(view.counts.hire, 0);
  assert.equal(view.visibleTotal, 2);
  assert.equal(view.liveTotal, 3);
  assert.equal(view.signalTotal, 6);
  assert.equal(view.singlesHidden, 1);

  const withSingles = demandIndex(db, { now: NOW, includeSingles: true });
  assert.equal(withSingles.clusters.length, 3);
  assert.equal(withSingles.singlesHidden, 0);
  assert.ok(withSingles.clusters.some((cluster) => cluster.id === 'ask-le'));
});

test('demandIndex: lọc theo loại và sắp xếp Nhiều tín hiệu / Đang tăng', (t) => {
  const { db } = createTempDb(t);
  seedClusters(db);

  const buys = demandIndex(db, { now: NOW, kind: 'buy' });
  assert.deepEqual(
    buys.clusters.map((cluster) => cluster.id),
    ['buy-may'],
  );
  const hires = demandIndex(db, { now: NOW, kind: 'hire' });
  assert.equal(hires.clusters.length, 0);
  assert.equal(hires.visibleTotal, 2);

  // Cụm mới (2 tín hiệu gần) xếp trên cụm cũ nhiều tín hiệu nhưng không tăng.
  addCluster(db, { id: 'ask-tang', kind: 'ask', label: 'Nhu cầu mới đang tăng' });
  addSignal(db, { recordId: 'test:t1:1:m1', clusterId: 'ask-tang', kind: 'ask', occurredAt: '2026-12-07T03:00:00.000Z', quote: 'Nhu cầu mới một' });
  addSignal(db, { recordId: 'test:t2:1:m1', clusterId: 'ask-tang', kind: 'ask', occurredAt: '2026-12-06T03:00:00.000Z', quote: 'Nhu cầu mới hai' });

  const byCount = demandIndex(db, { now: NOW, sort: 'count' });
  assert.equal(byCount.clusters[0]?.id, 'buy-may');
  const byGrowth = demandIndex(db, { now: NOW, sort: 'growth' });
  assert.equal(byGrowth.clusters[0]?.id, 'ask-tang');
});

function seedCard(db: Db, id: number, recordId: string, headline: string): void {
  db.prepare(
    `INSERT OR IGNORE INTO entity (id, kind, name, created_at, updated_at) VALUES ('e-test', 'company', 'Công ty thử', ?, ?)`,
  ).run(AT, AT);
  db.prepare(
    `INSERT INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id, status,
       first_at, last_at, n_events, source_ids_json, score, computed_at)
     VALUES ('s-test', '2026-W49', 30, '[]', NULL, 'new', ?, ?, 1, '["test"]', 50, ?)`,
  ).run(AT, AT, AT);
  db.prepare(
    `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, consequence_vi, record_ids_json, lane,
       tags_json, score, card_version, selected_by, status, removed_at, published_at, created_at, updated_at,
       text_origin, template_id, template_version)
     VALUES (?, 'e-test', 's-test', ?, 'Tóm tắt', NULL, ?, 'product', '[]', 50, ?, 'human', 'published', NULL, ?, ?, ?, 'template', 'ten', 1)`,
  ).run(id, headline, JSON.stringify([recordId]), `v${id}`, AT, AT, AT);
  indexCardText(db, { cardId: id, headline, body: 'Tóm tắt', lang: 'vi' });
}

test('loadDemandDetail: cụm đã gộp trỏ sang cụm giữ lại, mã lạ 404, kèm thẻ RIGHTLY', (t) => {
  const { db } = createTempDb(t);
  seedClusters(db);
  seedCard(db, 7, 'test:k1:1:m1', 'RIGHTLY viết về nhu cầu quản lý kho');

  const ok = loadDemandDetail(db, 'ask-kho', { now: NOW });
  assert.equal(ok.status, 'ok');
  if (ok.status !== 'ok') return;
  assert.equal(ok.cluster.signals.length, 2);
  assert.equal(ok.sourceNames.get('test'), 'Nguồn test');
  assert.equal(ok.cardLinks.get('test:k1:1:m1')?.id, 7);
  assert.equal(ok.cluster.mergedInto, null);

  // Gộp cụm lẻ vào cụm kho: cụm cũ phải chuyển hướng, không tự vẽ trang riêng.
  db.prepare("UPDATE demand_cluster SET merged_into = 'ask-kho' WHERE id = 'ask-le'").run();
  db.prepare("UPDATE demand_signal SET cluster_id = 'ask-kho', merged_from = 'ask-le' WHERE cluster_id = 'ask-le'").run();
  const merged = loadDemandDetail(db, 'ask-le', { now: NOW });
  assert.deepEqual(merged, { status: 'redirect', to: '/demand/ask-kho' });

  assert.deepEqual(loadDemandDetail(db, 'khong-co', { now: NOW }), { status: 'not-found' });
});

test('renderDemandMarkdown: nguyên văn, nguồn, ngày, thẻ RIGHTLY; không lời chào hàng', (t) => {
  const { db } = createTempDb(t);
  seedClusters(db);
  seedCard(db, 7, 'test:k1:1:m1', 'RIGHTLY viết về nhu cầu quản lý kho');

  const view = loadDemandDetail(db, 'ask-kho', { now: NOW });
  assert.equal(view.status, 'ok');
  if (view.status !== 'ok') return;

  const markdown = renderDemandMarkdown({
    cluster: view.cluster,
    sourceNames: view.sourceNames,
    cardLinks: view.cardLinks,
    generatedAt: NOW,
  });
  assert.match(markdown, /^# Phần mềm quản lý kho cho bán lẻ/m);
  assert.match(markdown, /Loại: Đang hỏi/);
  assert.match(markdown, /Tín hiệu: 2/);
  assert.match(markdown, /“Cần phần mềm quản lý kho cho ba chi nhánh”/);
  assert.match(markdown, /\[nguồn\]\(https:\/\/example\.test\/test%3Ak1%3A1%3Am1\)/);
  assert.match(markdown, /\[Tin RIGHTLY\]\(\/news\/7\)/);
  assert.match(markdown, /07\/12\/2026/);
  assert.doesNotMatch(markdown, /Mang đi|lời chào hàng|cơ hội bán/i);
});

test('⌘K tab Tất cả có nhóm Nhu cầu khớp nhãn cụm, tab khác thì không', (t) => {
  const { db } = createTempDb(t);
  seedClusters(db);
  const snapshot = loadSnapshot(db);

  const all = buildSearchPayload(db, snapshot, { q: 'quản lý kho', now: NOW });
  assert.equal(all.mode, 'text');
  assert.equal(all.groups.demand.length, 1);
  assert.equal(all.groups.demand[0]?.label, 'Phần mềm quản lý kho cho bán lẻ');
  assert.equal(all.groups.demand[0]?.kindLabel, 'Đang hỏi');
  assert.equal(all.groups.demand[0]?.count, 2);
  assert.equal(all.groups.demand[0]?.href, '/demand/ask-kho');

  const newsTab = buildSearchPayload(db, snapshot, { q: 'quản lý kho', tab: 'news', now: NOW });
  assert.equal(newsTab.groups.demand.length, 0);
});

test('thanh mục: Nhu cầu có mặt trên đầu trang và thanh mục đáy', () => {
  assert.ok(NAV_ITEMS.some((item) => item.href === '/demand' && item.label === 'Nhu cầu'));
  assert.match(headerHtml(null), /href="\/demand"/);
  assert.match(bottomNavHtml(), /href="\/demand"/);
});

test('demandCardLinks: chỉ link thẻ còn công khai, bản ghi không có thẻ thì bỏ', (t) => {
  const { db } = createTempDb(t);
  seedClusters(db);
  seedCard(db, 9, 'test:b1:1:m1', 'Tin công khai');
  const links = demandCardLinks(db, ['test:b1:1:m1', 'test:khong:1:m1']);
  assert.equal(links.get('test:b1:1:m1')?.id, 9);
  assert.equal(links.has('test:khong:1:m1'), false);

  const hidden = loadDemandDetail(db, 'ask-kho', { now: NOW });
  assert.equal(hidden.status, 'ok');
  if (hidden.status !== 'ok') return;
  assert.equal(hidden.cardLinks.size, 0);
});
