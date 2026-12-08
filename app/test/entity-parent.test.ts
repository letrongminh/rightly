import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { createTempDb, fakeHash, seedSource } from './helpers.ts';
import { resolveEntity } from '../src/select/resolve.ts';
import {
  decideParent,
  isParentDecision,
  knownCompanies,
  matchParentByPrefix,
  matchParentByQuote,
  quoteSupportsParent,
} from '../src/select/parent.ts';
import {
  mergeEntityIntoParent,
  parentIdOf,
  productChildren,
  splitEntityFromParent,
} from '../src/company/lineage.ts';
import { setWatch, watchedEntityIds } from '../src/reader/library.ts';
import { selectRecords } from '../src/select/select.ts';
import type { Llm } from '../src/select/select.ts';
import { loadSelectConfig, allowedTagsOf } from '../src/select/select.ts';
import { loadWorkerConfig } from '../src/worker/config.ts';

const NOW = new Date('2026-12-08T00:00:00.000Z');
const T0 = NOW.toISOString();

function company(db: Db, name: string): string {
  return resolveEntity(db, { name, now: T0 }).entityId;
}

function seedStory(db: Db, storyId: string, entityId: string): void {
  db.prepare(
    `INSERT INTO story (story_id, subject_entity_id, window_anchor, window_days,
       occurrence_ids_json, status, first_at, last_at, n_events, source_ids_json, computed_at)
     VALUES (?, ?, '2026-W49', 7, '[]', 'new', ?, ?, 1, '[]', ?)`,
  ).run(storyId, entityId, T0, T0, T0);
}

function seedCard(db: Db, entityId: string, title = 'Tin'): number {
  const storyId = `story-${entityId}-${Math.random().toString(16).slice(2)}`;
  seedStory(db, storyId, entityId);
  const info = db
    .prepare(
      `INSERT INTO card (entity_id, story_id, headline_vi, record_ids_json, lane, tags_json,
         card_version, selected_by, status, created_at, updated_at)
       VALUES (?, ?, ?, '[]', 'event', '[]', 'v1', 'human', 'published', ?, ?)`,
    )
    .run(entityId, storyId, title, T0, T0);
  return Number(info.lastInsertRowid);
}

function seedProposal(db: Db, entityId: string, entityName: string): number {
  seedSource(db, 'test');
  db.prepare(
    `INSERT INTO source_run (id, source_id, started_at, fetched_count, valid_count)
     VALUES ('run-1', 'test', ?, 1, 1)`,
  ).run(T0);
  const info = db
    .prepare(
      `INSERT INTO selection_proposal (source_id, run_id, record_ids_json, entity_id, entity_name,
         lane, tags_json, publish, status, prompt_version, model_version, created_at)
       VALUES ('test', 'run-1', '["rec-1"]', ?, ?, 'event', '[]', 1, 'published', 'p1', 'm1', ?)`,
    )
    .run(entityId, entityName, T0);
  return Number(info.lastInsertRowid);
}

test('luật 1: khớp từ nguyên, không khớp nửa từ', (t) => {
  const { db } = createTempDb(t);
  const meta = company(db, 'Meta');
  company(db, 'Metabase');
  company(db, 'Sao Việt');
  company(db, 'Sao Viet');
  const companies = knownCompanies(db);

  const metabase = matchParentByPrefix('Metabase', companies);
  assert.equal(metabase, null, '"Metabase" không được gộp vào "Meta"');

  const quest = matchParentByPrefix('Meta Quest', companies);
  assert.equal(quest?.parentEntityId, meta);
  assert.equal(quest?.parentName, 'Meta');

  // Hai tên chỉ khác dấu là HAI thực thể; tên đúng bằng nhau không có từ thêm → không gộp.
  assert.equal(matchParentByPrefix('Sao Việt', companies), null);
  assert.equal(matchParentByPrefix('Sao Viet', companies), null);
  const ids = db
    .prepare(`SELECT id FROM entity WHERE name IN ('Sao Việt', 'Sao Viet') ORDER BY name`)
    .all() as { id: string }[];
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0]?.id, ids[1]?.id);
});

test('bẫy org_name: bên đăng bài không phải công ty mẹ', (t) => {
  const { db } = createTempDb(t);
  const salesforce = company(db, 'Salesforce');
  const known = knownCompanies(db, { orgNames: ['OpenAI'], officialNames: ['OpenAI'] });

  const plain = decideParent('Salesforce', known, [
    { title: 'OpenAI cung cấp công cụ AI', text: 'Salesforce cũng dùng công cụ này.' },
  ]);
  assert.equal(isParentDecision(plain), false, '"Salesforce" không thành sản phẩm của OpenAI');

  const product = decideParent('Salesforce Agentforce', known, [
    { title: 'OpenAI cung cấp công cụ AI', text: 'Salesforce Agentforce là sản phẩm mới.' },
  ]);
  assert.equal(isParentDecision(product), true);
  if (isParentDecision(product)) {
    assert.equal(product.parentEntityId, salesforce);
    assert.equal(product.parentName, 'Salesforce');
    assert.notEqual(product.parentName, 'OpenAI');
  }
});

test('luật 2: câu trích phải có nguyên văn và chứa cả hai tên', (t) => {
  const text = 'Acme launches Widget One today for enterprise teams.';
  const found = matchParentByQuote('Widget One', [text]);
  assert.equal(found?.parentName, 'Acme');
  assert.ok(text.includes(found?.evidence ?? ''), 'bằng chứng phải là đoạn nguyên văn');

  assert.equal(quoteSupportsParent('Acme launches Widget One', 'Widget One', 'Acme', [text]), true);
  assert.equal(
    quoteSupportsParent('Acme launches Widget One', 'Widget One', 'Acme', ['Không có câu đó.']),
    false,
    'câu không có trong bản ghi thì không nhận',
  );
  assert.equal(
    quoteSupportsParent('Acme launches Widget One', 'Widget One', 'Globex', [text]),
    false,
    'câu trích thiếu tên công ty mẹ thì không nhận',
  );

  const miss = decideParent('Widget One', [], [{ title: 'Widget One is great', text: 'Không nói ai làm.' }]);
  assert.equal(isParentDecision(miss), false);
});

test('chọn tin: tên sản phẩm thành product, tin gắn công ty mẹ', async (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'nvidia');
  db.prepare(
    `INSERT INTO source_run (id, source_id, started_at, fetched_count, valid_count)
     VALUES ('run-nvidia', 'nvidia', ?, 1, 1)`,
  ).run(T0);
  db.prepare(
    `INSERT INTO source_record (record_id, source_id, external_id, external_key, content_version,
       content_hash, mapping_version, record_type, link_status, observed_at, published_at,
       title, text, org_name, run_id, created_at)
     VALUES ('rec-nvidia', 'nvidia', 'ext-1', 'ext-1', 1, ?, 'nvidia@test', 'article', 'verified',
             ?, ?, 'NVIDIA GeoNeMo ra mắt bộ công cụ agent',
             'NVIDIA GeoNeMo là bộ công cụ mới của NVIDIA.', 'NVIDIA', 'run-nvidia', ?)`,
  ).run(fakeHash('rec-nvidia'), T0, T0, T0);

  const llm: Llm = async () => ({
    text: JSON.stringify({
      cards: [
        {
          ids: ['r1'],
          entity: 'NVIDIA GeoNeMo',
          lane: 'event',
          tags: [],
          publish: true,
          reason: 'test',
          confidence: 0.8,
        },
      ],
    }),
    tokensIn: 1,
    tokensOut: 1,
  });

  const files = loadSelectConfig();
  const pack = files.packs.packs['tu-van-ai'];
  assert.ok(pack);
  assert.ok(allowedTagsOf(files.tags).length > 0);
  const result = await selectRecords(
    db,
    {
      sourceId: 'nvidia',
      runId: 'run-nvidia',
      records: [
        {
          recordId: 'rec-nvidia',
          sourceId: 'nvidia',
          externalId: 'ext-1',
          title: 'NVIDIA GeoNeMo ra mắt bộ công cụ agent',
          text: 'NVIDIA GeoNeMo là bộ công cụ mới của NVIDIA.',
          orgName: 'NVIDIA',
          observedAt: T0,
          publishedAt: T0,
          eventTypes: ['ai_release'],
        },
      ],
    },
    { llm, packId: 'tu-van-ai', now: NOW, config: files },
  );

  assert.equal(result.selected.length, 1);
  const proposal = db
    .prepare('SELECT entity_id, product_entity_id, entity_name FROM selection_proposal')
    .get() as { entity_id: string; product_entity_id: string; entity_name: string };
  assert.equal(proposal.entity_id, 'nvidia');
  assert.equal(proposal.product_entity_id, 'nvidia-geonemo');
  assert.equal(proposal.entity_name, 'NVIDIA GeoNeMo', 'tên sản phẩm vẫn giữ trong đề xuất');

  const product = db.prepare('SELECT kind, parent_id FROM entity WHERE id = ?').get('nvidia-geonemo') as {
    kind: string;
    parent_id: string | null;
  };
  assert.equal(product.kind, 'product');
  assert.equal(product.parent_id, 'nvidia');
  // Lần sau chọn lại đúng tên đó: vẫn về công ty mẹ, không tạo thực thể mới.
  const again = resolveEntity(db, { name: 'NVIDIA GeoNeMo', now: T0 });
  assert.equal(again.entityId, 'nvidia-geonemo');
});

test('tách lại: tin và đề xuất quay về sản phẩm, có audit', (t) => {
  const { db } = createTempDb(t);
  const parent = company(db, 'NVIDIA');
  const product = company(db, 'NVIDIA GeoNeMo');
  const cardId = seedCard(db, product);
  const proposalId = seedProposal(db, product, 'NVIDIA GeoNeMo');

  const merged = mergeEntityIntoParent(db, {
    productId: product,
    parentId: parent,
    rule: 'prefix',
    evidence: 'Tên bắt đầu bằng NVIDIA',
    decidedBy: 'pipeline',
    now: NOW,
  });
  assert.equal(merged.cards, 1);
  assert.equal(parentIdOf(db, product), parent);
  assert.equal(
    (db.prepare('SELECT entity_id FROM card WHERE id = ?').get(cardId) as { entity_id: string }).entity_id,
    parent,
  );
  assert.equal(
    (db.prepare('SELECT entity_id FROM selection_proposal WHERE id = ?').get(proposalId) as {
      entity_id: string;
    }).entity_id,
    parent,
  );
  assert.equal(productChildren(db, parent)[0]?.cards, 1);

  const split = splitEntityFromParent(db, product, 'CPO', NOW);
  assert.equal(split.cards, 1);
  assert.equal(parentIdOf(db, product), null);
  assert.equal(
    (db.prepare('SELECT kind FROM entity WHERE id = ?').get(product) as { kind: string }).kind,
    'company',
  );
  assert.equal(
    (db.prepare('SELECT entity_id FROM card WHERE id = ?').get(cardId) as { entity_id: string }).entity_id,
    product,
  );
  const proposal = db
    .prepare('SELECT entity_id, product_entity_id FROM selection_proposal WHERE id = ?')
    .get(proposalId) as { entity_id: string; product_entity_id: string | null };
  assert.equal(proposal.entity_id, product);
  assert.equal(proposal.product_entity_id, null);

  const actions = (
    db.prepare(`SELECT action, actor FROM audit_log ORDER BY id`).all() as {
      action: string;
      actor: string;
    }[]
  ).map((row) => `${row.action}:${row.actor}`);
  assert.deepEqual(actions, ['entity_parent_merge:pipeline', 'entity_split:CPO']);
});

test('theo dõi sản phẩm cũ chuyển sang công ty mẹ', (t) => {
  const { db } = createTempDb(t);
  const parent = company(db, 'NVIDIA');
  const product = company(db, 'NVIDIA GeoNeMo');
  db.prepare(
    `INSERT INTO reader (id, google_sub, email, display_name, is_cpo, created_at)
     VALUES ('reader-1', 'sub-1', 'a@example.com', 'A', 0, ?)`,
  ).run(T0);

  mergeEntityIntoParent(db, {
    productId: product,
    parentId: parent,
    rule: 'prefix',
    evidence: 'test',
    decidedBy: 'pipeline',
    now: NOW,
  });

  assert.equal(setWatch(db, 'reader-1', product, true, NOW), true);
  assert.deepEqual(watchedEntityIds(db, 'reader-1'), [parent]);
  const row = db.prepare('SELECT entity_id FROM watch_item').get() as { entity_id: string };
  assert.equal(row.entity_id, parent);
});
