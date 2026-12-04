import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { indexCardText, upsertCardVector } from '../src/db/search.ts';
import { processDeletionRequest } from '../src/jobs/dsar.ts';
import { addDeletionRequest } from '../src/jobs/lifecycle.ts';
import { purgeExpired } from '../src/jobs/purge.ts';
import { importRunFiles } from '../src/jobs/records.ts';
import { createTempDb, fakeHash, seedSource } from './helpers.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const OLD = '2026-10-01T00:00:00.000Z';

function seedEnvelope(db: Db, id: string, sourceId: string, runId: string): void {
  db.prepare(
    `INSERT INTO raw_envelope
       (envelope_id, source_id, owner_tenant_id, provider_kind, provider_ref,
        provider_run_id, request_json, fetched_at, payload_hash, expires_at,
        storage_path, created_at)
     VALUES (?, ?, NULL, 'http', 'demo', ?, NULL, ?, ?, ?, ?, ?)`,
  ).run(id, sourceId, runId, OLD, fakeHash(id), OLD, `raw/${id}.json`, OLD);
}

function seedRecord(
  db: Db,
  input: {
    id: string;
    sourceId: string;
    envelopeId?: string | null;
    runId?: string | null;
    observedAt?: string;
    url?: string | null;
  },
): void {
  db.prepare(
    `INSERT INTO source_record
       (record_id, source_id, owner_tenant_id, external_id, content_version, content_hash,
        mapping_version, record_type, url, link_status, lookup_hint, published_at,
        observed_at, lang, title, text, quote, org_name, metrics_json, attrs_json,
        envelope_id, provider_ref, run_id, origin, source_tier, license_note, is_latest,
        created_at, external_key)
     VALUES (?, ?, NULL, ?, 1, ?, 'm1', 'post', ?, 'verified', NULL, ?, ?, 'vi',
             'Tiêu đề gốc', 'Toàn văn gốc dài hơn ba trăm ký tự ' || printf('%.400c', 'x'),
             'Câu trích gốc', NULL, '{}', '{}', ?, 'demo', ?, 'copied', 'grey', 'công khai',
             1, ?, ?)`,
  ).run(
    input.id,
    input.sourceId,
    input.id,
    fakeHash(input.id),
    input.url ?? `https://example.test/${input.id}`,
    input.observedAt ?? OLD,
    input.observedAt ?? OLD,
    input.envelopeId ?? null,
    input.runId ?? null,
    input.observedAt ?? OLD,
    input.id,
  );
}

function seedCard(db: Db, id: number, recordId: string): void {
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at)
     VALUES ('e1', 'company', 'Công ty thử', ?, ?)`,
  ).run(OLD, OLD);
  db.prepare(
    `INSERT INTO story
       (story_id, window_anchor, window_days, status, first_at, last_at, n_events, computed_at)
     VALUES ('s1', '2026-W40', 7, 'new', ?, ?, 1, ?)`,
  ).run(OLD, OLD, OLD);
  db.prepare(
    `INSERT INTO card
       (id, entity_id, story_id, owner_tenant_id, headline_vi, body_vi, consequence_vi,
        record_ids_json, lane, tags_json, score, card_version, selected_by, status,
        published_at, created_at, updated_at)
     VALUES (?, 'e1', 's1', NULL, 'Tiêu đề thẻ', 'Nội dung thẻ', NULL, ?, 'radar', '[]',
             1, 'v1', 'import', 'published', ?, ?, ?)`,
  ).run(id, JSON.stringify([recordId]), OLD, OLD, OLD);
  indexCardText(db, {
    cardId: id,
    lang: 'vi',
    headline: 'Tiêu đề thẻ',
    body: 'Nội dung thẻ',
  });
  upsertCardVector(db, { cardId: id, embedding: new Float32Array(768) });
}

function count(db: Db, sql: string): number {
  return (db.prepare(sql).get() as { n: number }).n;
}

test('purge: nguồn Xám quá hạn → xoá văn bản, giữ câu trích ≤ 300 ký tự và link', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedEnvelope(db, 'env1', 'grey-src', 'run1');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src', envelopeId: 'env1', runId: 'run1' });
  seedCard(db, 10, 'grey-src:1');

  const result = purgeExpired(db, { now: T0, days: 30, deleteFiles: false });
  assert.equal(result.records, 1);
  assert.equal(result.envelopes, 1);
  assert.equal(result.cards, 1);

  const record = db
    .prepare('SELECT title, text, quote, url, purged_at FROM source_record WHERE record_id = ?')
    .get('grey-src:1') as {
    title: string | null;
    text: string | null;
    quote: string | null;
    url: string;
    purged_at: string;
  };
  assert.equal(record.title, null);
  assert.equal(record.text, null);
  assert.equal(record.quote, 'Câu trích gốc');
  assert.equal(record.url, 'https://example.test/grey-src:1');
  assert.equal(record.purged_at, T0.toISOString());

  const envelope = db
    .prepare('SELECT purged_at, storage_path FROM raw_envelope WHERE envelope_id = ?')
    .get('env1') as { purged_at: string; storage_path: string | null };
  assert.equal(envelope.purged_at, T0.toISOString());
  assert.equal(envelope.storage_path, null);

  const card = db
    .prepare('SELECT status, removed_reason, headline_vi, body_vi FROM card WHERE id = 10')
    .get() as {
    status: string;
    removed_reason: string;
    headline_vi: string | null;
    body_vi: string | null;
  };
  assert.deepEqual(card, {
    status: 'removed',
    removed_reason: 'purge',
    headline_vi: null,
    body_vi: null,
  });
  assert.equal(count(db, "SELECT count(*) AS n FROM fts_card_vi WHERE fts_card_vi MATCH 'tieu de'"), 0);
  assert.equal(
    count(db, 'SELECT count(*) AS n FROM vec_card_eg2_768 WHERE card_id = 10'),
    0,
  );

  // Chạy lại không làm gì thêm.
  assert.equal(purgeExpired(db, { now: T0, days: 30, deleteFiles: false }).records, 0);
});

test('purge: bản ghi Xanh và bản ghi còn hạn không bị đụng', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedSource(db, 'green-src', 'green');
  seedRecord(db, {
    id: 'grey-src:fresh',
    sourceId: 'grey-src',
    observedAt: '2026-12-01T00:00:00.000Z',
  });
  seedRecord(db, { id: 'green-src:old', sourceId: 'green-src' });

  const result = purgeExpired(db, { now: T0, days: 30, deleteFiles: false });
  assert.equal(result.records, 0);
  const rows = db
    .prepare('SELECT record_id, text FROM source_record ORDER BY record_id')
    .all() as { record_id: string; text: string | null }[];
  assert.ok(rows.every((row) => row.text !== null));
});

test('purge: chế độ khô chỉ đếm, không sửa DB', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src' });
  const result = purgeExpired(db, { now: T0, days: 30, deleteFiles: false, dry: true });
  assert.equal(result.records, 1);
  const row = db
    .prepare('SELECT text, purged_at FROM source_record WHERE record_id = ?')
    .get('grey-src:1') as { text: string | null; purged_at: string | null };
  assert.ok(row.text !== null);
  assert.equal(row.purged_at, null);
});

test('dsar: theo mã bản ghi → xoá văn bản, câu trích, thẻ, vector, FTS; ghi bia mộ', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src' });
  seedCard(db, 20, 'grey-src:1');
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-1', ?, ?, ?, 'open', ?, ?)`,
  ).run(fakeHash('person'), T0.toISOString(), '2026-12-06T00:00:00.000Z', JSON.stringify({ recordIds: ['grey-src:1'] }), T0.toISOString());

  const result = processDeletionRequest(db, 'dsar-1', { now: T0 });
  assert.equal(result.status, 'done');
  assert.equal(result.records, 1);
  assert.equal(result.cards, 1);
  assert.equal(result.late, false);

  const record = db
    .prepare('SELECT title, text, quote, url FROM source_record WHERE record_id = ?')
    .get('grey-src:1') as {
    title: string | null;
    text: string | null;
    quote: string | null;
    url: string;
  };
  assert.deepEqual(record, {
    title: null,
    text: null,
    quote: null,
    url: 'https://example.test/grey-src:1',
  });
  assert.equal(count(db, 'SELECT count(*) AS n FROM card WHERE id = 20'), 0);
  assert.equal(
    count(db, 'SELECT count(*) AS n FROM vec_card_eg2_768 WHERE card_id = 20'),
    0,
  );
  assert.equal(
    count(db, "SELECT count(*) AS n FROM fts_card_vi WHERE fts_card_vi MATCH 'tieu de'"),
    0,
  );

  const request = db
    .prepare('SELECT status, completed_at, tombstone_hash FROM deletion_request WHERE id = ?')
    .get('dsar-1') as {
    status: string;
    completed_at: string;
    tombstone_hash: string;
  };
  assert.equal(request.status, 'done');
  assert.equal(request.completed_at, T0.toISOString());
  assert.match(request.tombstone_hash, /^[0-9a-f]{64}$/);
  assert.equal(
    count(db, "SELECT count(*) AS n FROM audit_log WHERE action = 'dsar_done'"),
    1,
  );

  // Chạy lại: bỏ qua, không xoá lần hai.
  assert.equal(processDeletionRequest(db, 'dsar-1', { now: T0 }).status, 'skipped');
});

test('dsar: theo link tìm ra bản ghi; không khớp thì rejected, không đánh dấu xong', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, {
    id: 'grey-src:1',
    sourceId: 'grey-src',
    url: 'https://example.test/post/1',
  });
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-link', ?, ?, ?, 'open', ?, ?)`,
  ).run(fakeHash('p1'), T0.toISOString(), '2026-12-06T00:00:00.000Z', JSON.stringify({ link: 'https://example.test/post/1' }), T0.toISOString());
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-miss', ?, ?, ?, 'open', ?, ?)`,
  ).run(fakeHash('p2'), T0.toISOString(), '2026-12-06T00:00:00.000Z', JSON.stringify({ link: 'https://example.test/khong-co' }), T0.toISOString());

  assert.equal(processDeletionRequest(db, 'dsar-link', { now: T0 }).status, 'done');
  const doneRow = db
    .prepare('SELECT downstream_json FROM deletion_request WHERE id = ?')
    .get('dsar-link') as { downstream_json: string };
  assert.equal(doneRow.downstream_json.includes('https://example.test/post/1'), false);
  const miss = processDeletionRequest(db, 'dsar-miss', { now: T0 });
  assert.equal(miss.status, 'rejected');
  assert.equal(miss.reason, 'no_matching_records');
  const row = db
    .prepare('SELECT status, completed_at, tombstone_hash FROM deletion_request WHERE id = ?')
    .get('dsar-miss') as { status: string; completed_at: string; tombstone_hash: string | null };
  assert.equal(row.status, 'rejected');
  assert.ok(row.completed_at);
  assert.equal(row.tombstone_hash, null);
});

test('dsar: quá hạn 72 giờ vẫn xoá nhưng ghi late', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src' });
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-late', ?, ?, ?, 'open', ?, ?)`,
  ).run(fakeHash('p3'), OLD, '2026-10-04T00:00:00.000Z', JSON.stringify({ recordIds: ['grey-src:1'] }), OLD);

  const result = processDeletionRequest(db, 'dsar-late', { now: T0 });
  assert.equal(result.status, 'done');
  assert.equal(result.late, true);
  assert.equal(
    count(db, "SELECT count(*) AS n FROM audit_log WHERE action = 'dsar_done'"),
    1,
  );
});

test('purge: nhập lại cùng tệp không phục hồi văn bản đã xoá', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedEnvelope(db, 'env1', 'grey-src', 'run1');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src', envelopeId: 'env1', runId: 'run1' });
  purgeExpired(db, { now: T0, days: 30, deleteFiles: false });

  const dataDir = mkdtempSync(join(tmpdir(), 'rightly-reimport-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  mkdirSync(join(dataDir, 'grey-src'), { recursive: true });
  writeFileSync(
    join(dataDir, 'grey-src', 'records-run1.json'),
    JSON.stringify([
      {
        schema_version: 'source_record@1',
        record_id: 'grey-src:1',
        source_id: 'grey-src',
        owner_tenant_id: null,
        external_id: 'grey-src:1',
        content_version: 1,
        content_hash: 'a'.repeat(64),
        mapping_version: 'm1',
        record_type: 'post',
        url: 'https://example.test/grey-src:1',
        link_status: 'verified',
        lookup_hint: null,
        dates: { published_at: OLD, observed_at: OLD },
        lang: 'vi',
        title: 'Tiêu đề gốc',
        text: 'Toàn văn gốc rất dài',
        quote: 'Câu trích gốc',
        org: null,
        metrics: {},
        attrs: {},
        provenance: {
          envelope_id: 'env1',
          provider_ref: 'demo',
          run_id: 'run1',
          origin: 'copied',
          source_tier: 'grey',
          license_note: 'công khai',
        },
      },
    ]),
  );
  writeFileSync(join(dataDir, 'grey-src', 'events-run1.json'), '[]');

  importRunFiles(db, { sourceId: 'grey-src', runId: 'run1', dataDir, now: T0 });

  const row = db
    .prepare('SELECT title, text, quote, purged_at FROM source_record WHERE record_id = ?')
    .get('grey-src:1') as {
    title: string | null;
    text: string | null;
    quote: string | null;
    purged_at: string;
  };
  assert.equal(row.title, null);
  assert.equal(row.text, null);
  assert.equal(row.quote, 'Câu trích gốc');
  assert.equal(row.purged_at, T0.toISOString());
  assert.equal(purgeExpired(db, { now: T0, days: 30, deleteFiles: false }).records, 0);
});

test('purge: --delete-files chỉ xoá tệp của lần chạy mà mọi bản ghi đã quá hạn', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, { id: 'grey-src:old', sourceId: 'grey-src', runId: 'run1' });
  const dataDir = mkdtempSync(join(tmpdir(), 'rightly-purge-files-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  mkdirSync(join(dataDir, 'grey-src'), { recursive: true });
  const file = join(dataDir, 'grey-src', 'records-run1.json');
  writeFileSync(file, '[]');
  const quarantine = join(dataDir, 'grey-src', 'quarantine-run1.json');
  writeFileSync(quarantine, '[]');
  const curated = join(dataDir, 'grey-src', 'curated-run1.json');
  writeFileSync(curated, '[]');

  const result = purgeExpired(db, {
    now: T0,
    days: 30,
    deleteFiles: true,
    dataDir,
  });
  assert.equal(result.records, 1);
  assert.ok(result.files.includes(file));
  assert.ok(result.files.includes(quarantine), 'purge phải xét cả quarantine');
  assert.ok(result.files.includes(curated), 'purge phải xét cả curated');
  assert.ok(result.files.every((path) => path.includes('run1')));
  assert.equal(existsSync(file), false);
  assert.equal(existsSync(quarantine), false);
  assert.equal(existsSync(curated), false);

  // Còn một bản ghi còn hạn trong cùng lần chạy → giữ tệp.
  const { db: db2 } = createTempDb(t);
  seedSource(db2, 'grey-src', 'grey');
  seedRecord(db2, { id: 'grey-src:old', sourceId: 'grey-src', runId: 'run9' });
  seedRecord(db2, {
    id: 'grey-src:fresh',
    sourceId: 'grey-src',
    runId: 'run9',
    observedAt: '2026-12-01T00:00:00.000Z',
  });
  const shared = join(dataDir, 'grey-src', 'records-run9.json');
  writeFileSync(shared, '[]');
  const second = purgeExpired(db2, { now: T0, days: 30, deleteFiles: true, dataDir });
  assert.equal(second.files.includes(shared), false);
  assert.equal(existsSync(shared), true);
});

test('purge: tệp theo đường dẫn phong bì cũng chịu luật mọi bản ghi của lần chạy đã quá hạn', (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'rightly-purge-envelope-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  mkdirSync(join(dataDir, 'raw'), { recursive: true });

  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedEnvelope(db, 'env1', 'grey-src', 'run1');
  seedRecord(db, { id: 'grey-src:old', sourceId: 'grey-src', envelopeId: 'env1', runId: 'run1' });
  const expired = join(dataDir, 'raw', 'env1.json');
  writeFileSync(expired, '{}');

  const first = purgeExpired(db, { now: T0, days: 30, deleteFiles: true, dataDir });
  assert.ok(first.files.includes(expired));
  assert.equal(existsSync(expired), false, 'mọi bản ghi của run1 đã quá hạn → xoá được');

  // Lần chạy còn bản ghi trong hạn: giữ tệp của phong bì dù phong bì đã hết hạn lưu.
  const { db: db2 } = createTempDb(t);
  seedSource(db2, 'grey-src', 'grey');
  seedEnvelope(db2, 'env2', 'grey-src', 'run2');
  seedRecord(db2, {
    id: 'grey-src:fresh',
    sourceId: 'grey-src',
    envelopeId: 'env2',
    runId: 'run2',
    observedAt: '2026-12-01T00:00:00.000Z',
  });
  const kept = join(dataDir, 'raw', 'env2.json');
  writeFileSync(kept, '{}');
  const second = purgeExpired(db2, { now: T0, days: 30, deleteFiles: true, dataDir });
  assert.equal(second.files.includes(kept), false);
  assert.equal(existsSync(kept), true);
});

test('dsar: viết lại mọi tệp của lần chạy, độc lập purge.deleteFiles', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedEnvelope(db, 'env1', 'grey-src', 'run1');
  seedRecord(db, {
    id: 'grey-src:1',
    sourceId: 'grey-src',
    envelopeId: 'env1',
    runId: 'run1',
    url: 'https://example.test/post/1',
  });
  const dataDir = mkdtempSync(join(tmpdir(), 'rightly-dsar-files-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const dir = join(dataDir, 'grey-src');
  mkdirSync(dir, { recursive: true });

  const other = {
    record_id: 'grey-src:2',
    external_id: '2',
    url: 'https://example.test/post/2',
    text: 'giữ lại',
  };
  const target = {
    record_id: 'grey-src:1',
    external_id: '1',
    url: 'https://example.test/post/1',
    text: 'phải xoá',
  };
  writeFileSync(join(dir, 'records-run1.json'), JSON.stringify([target, other]));
  writeFileSync(join(dir, 'normalized-run1.json'), JSON.stringify([target, other]));
  writeFileSync(join(dir, 'raw-run1.json'), JSON.stringify([{ id: 'grey-src:1', text: 'thô phải xoá' }, { id: 'grey-src:2', text: 'thô giữ' }]));
  writeFileSync(
    join(dir, 'events-run1.json'),
    JSON.stringify([
      { event_id: 'e-keep', evidence: [{ record_id: 'grey-src:2' }] },
      { event_id: 'e-drop', evidence: [{ record_id: 'grey-src:1' }] },
    ]),
  );
  writeFileSync(
    join(dir, 'envelopes-run1.json'),
    JSON.stringify([
      { envelope_id: 'env1', payload: { external_id: '1', text: 'phải xoá' } },
      { envelope_id: 'env9', payload: { external_id: '9', text: 'giữ' } },
    ]),
  );
  writeFileSync(join(dir, 'quarantine-run1.json'), JSON.stringify([target, other]));
  writeFileSync(join(dir, 'curated-run1.json'), JSON.stringify([{ ids: ['grey-src:1'] }, { ids: ['grey-src:2'] }]));

  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-files', ?, ?, ?, 'open', ?, ?)`,
  ).run(
    fakeHash('p6'),
    T0.toISOString(),
    '2026-12-06T00:00:00.000Z',
    JSON.stringify({ recordIds: ['grey-src:1'] }),
    T0.toISOString(),
  );

  const result = processDeletionRequest(db, 'dsar-files', { now: T0, dataDir });
  assert.equal(result.status, 'done');
  assert.ok(result.files >= 7, `phải viết lại cả 7 tệp, nhận ${String(result.files)}`);

  const read = (name: string): unknown[] =>
    JSON.parse(readFileSync(join(dir, name), 'utf8')) as unknown[];
  for (const name of ['records-run1.json', 'normalized-run1.json', 'raw-run1.json', 'quarantine-run1.json']) {
    const kept = read(name);
    assert.equal(kept.length, 1, `${name} chỉ còn mục không liên quan`);
    assert.equal(JSON.stringify(kept).includes('phải xoá'), false, `${name} không còn dữ liệu đối tượng`);
  }
  const events = read('events-run1.json') as { event_id: string }[];
  assert.deepEqual(events.map((event) => event.event_id), ['e-keep']);
  const envelopes = read('envelopes-run1.json') as { envelope_id: string }[];
  assert.deepEqual(envelopes.map((envelope) => envelope.envelope_id), ['env9']);
  const curated = read('curated-run1.json') as { ids: string[] }[];
  assert.deepEqual(curated, [{ ids: ['grey-src:2'] }]);

  // Audit chỉ giữ số đếm + số tệp, không giữ mã bản ghi/đường dẫn.
  const audit = db
    .prepare("SELECT detail_json FROM audit_log WHERE action = 'dsar_done'")
    .get() as { detail_json: string };
  assert.equal(audit.detail_json.includes('grey-src:1'), false);
  assert.equal(audit.detail_json.includes(dataDir), false);
});

test('dsar: xoá sự kiện khi mã bản ghi nằm ở bất kỳ vị trí evidence[]', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src' });
  seedRecord(db, { id: 'grey-src:2', sourceId: 'grey-src' });
  db.prepare(
    `INSERT INTO event
       (event_id, source_id, event_type, external_id, external_key, occurred_at,
        record_id, strength, extractor, extractor_version, created_at)
     VALUES ('discussion:multi', 'grey-src', 'discussion', 'multi', 'multi', ?, 'grey-src:2', 2,
             'test', 'test@1', ?)`,
  ).run(OLD, OLD);
  db.prepare(
    "INSERT INTO event_evidence (event_id, record_id) VALUES ('discussion:multi', 'grey-src:2')",
  ).run();
  db.prepare(
    "INSERT INTO event_evidence (event_id, record_id) VALUES ('discussion:multi', 'grey-src:1')",
  ).run();
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-evidence', ?, ?, ?, 'open', ?, ?)`,
  ).run(
    fakeHash('p7'),
    T0.toISOString(),
    '2026-12-06T00:00:00.000Z',
    JSON.stringify({ recordIds: ['grey-src:1'] }),
    T0.toISOString(),
  );

  const result = processDeletionRequest(db, 'dsar-evidence', { now: T0 });
  assert.equal(result.events, 1);
  assert.equal(count(db, 'SELECT count(*) AS n FROM event'), 0);
  assert.equal(count(db, 'SELECT count(*) AS n FROM event_evidence'), 0);
});

test('dsar: theo tác giả xoá cả định danh trong attrs_json và lookup_hint', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src' });
  db.prepare(
    `UPDATE source_record
        SET attrs_json = '{"author":"Nguyễn A","handle":"nguyena","owner":"Nguyễn A",
                          "username":"nguyena","community":"sales"}',
            lookup_hint = 'Nguyễn A'
      WHERE record_id = 'grey-src:1'`,
  ).run();
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-author', ?, ?, ?, 'open', ?, ?)`,
  ).run(
    fakeHash('p8'),
    T0.toISOString(),
    '2026-12-06T00:00:00.000Z',
    JSON.stringify({ author: 'Nguyễn A' }),
    T0.toISOString(),
  );

  assert.equal(processDeletionRequest(db, 'dsar-author', { now: T0 }).status, 'done');
  const row = db
    .prepare('SELECT attrs_json, lookup_hint FROM source_record WHERE record_id = ?')
    .get('grey-src:1') as { attrs_json: string; lookup_hint: string | null };
  assert.equal(row.lookup_hint, null);
  assert.deepEqual(JSON.parse(row.attrs_json), { community: 'sales' });
});

test('dsar: xoá request_json của phong bì và sự kiện dựa vào bản ghi', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedEnvelope(db, 'env1', 'grey-src', 'run1');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src', envelopeId: 'env1', runId: 'run1' });
  db.prepare("UPDATE raw_envelope SET request_json = '{\"q\":\"người\"}' WHERE envelope_id = 'env1'").run();
  db.prepare(
    `INSERT INTO event
       (event_id, source_id, event_type, external_id, external_key, occurred_at,
        record_id, strength, extractor, extractor_version, created_at)
     VALUES ('discussion:1', 'grey-src', 'discussion', '1', '1', ?, 'grey-src:1', 2,
             'test', 'test@1', ?)`,
  ).run(OLD, OLD);
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-clean', ?, ?, ?, 'open', ?, ?)`,
  ).run(
    fakeHash('p4'),
    T0.toISOString(),
    '2026-12-06T00:00:00.000Z',
    JSON.stringify({ recordIds: ['grey-src:1'] }),
    T0.toISOString(),
  );

  const result = processDeletionRequest(db, 'dsar-clean', { now: T0 });
  assert.equal(result.status, 'done');
  assert.equal(result.envelopes, 1);
  assert.equal(result.events, 1);
  const envelope = db
    .prepare('SELECT request_json, purged_at FROM raw_envelope WHERE envelope_id = ?')
    .get('env1') as { request_json: string | null; purged_at: string };
  assert.equal(envelope.request_json, null);
  assert.ok(envelope.purged_at);
  assert.equal(count(db, 'SELECT count(*) AS n FROM event'), 0);
  const request = db
    .prepare('SELECT downstream_json FROM deletion_request WHERE id = ?')
    .get('dsar-clean') as { downstream_json: string };
  assert.equal(request.downstream_json.includes('grey-src:1'), true);
});

test('dsar: ghi yêu cầu theo tác giả, xoá tham chiếu khi hoàn tất', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  seedRecord(db, { id: 'grey-src:1', sourceId: 'grey-src' });
  db.prepare(
    "UPDATE source_record SET attrs_json = '{\"author\":\"Nguyễn A\"}' WHERE record_id = 'grey-src:1'",
  ).run();

  const created = addDeletionRequest(db, { author: 'Nguyễn A', by: 'Minh', now: T0 });
  const stored = db
    .prepare('SELECT subject_ref_hash, downstream_json FROM deletion_request WHERE id = ?')
    .get(created.id) as { subject_ref_hash: string; downstream_json: string };
  assert.match(stored.subject_ref_hash, /^[0-9a-f]{64}$/);
  assert.equal(stored.downstream_json.includes('Nguyễn A'), true);
  assert.equal(
    count(db, "SELECT count(*) AS n FROM audit_log WHERE action = 'dsar_request'"),
    1,
  );

  const result = processDeletionRequest(db, created.id, { now: T0 });
  assert.equal(result.status, 'done');
  assert.equal(result.records, 1);
  const after = db
    .prepare('SELECT downstream_json FROM deletion_request WHERE id = ?')
    .get(created.id) as { downstream_json: string };
  assert.equal(after.downstream_json.includes('Nguyễn A'), false);
  const record = db
    .prepare('SELECT text FROM source_record WHERE record_id = ?')
    .get('grey-src:1') as { text: string | null };
  assert.equal(record.text, null);
});

test('dsar: mã bản ghi không tồn tại → rejected, không ghi bia mộ', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'grey-src', 'grey');
  db.prepare(
    `INSERT INTO deletion_request
       (id, subject_ref_hash, received_at, due_at, status, downstream_json, created_at)
     VALUES ('dsar-wrong', ?, ?, ?, 'open', ?, ?)`,
  ).run(
    fakeHash('p5'),
    T0.toISOString(),
    '2026-12-06T00:00:00.000Z',
    JSON.stringify({ recordIds: ['grey-src:khong-co'] }),
    T0.toISOString(),
  );

  const result = processDeletionRequest(db, 'dsar-wrong', { now: T0 });
  assert.equal(result.status, 'rejected');
  assert.equal(result.records, 0);
  const row = db
    .prepare('SELECT status, tombstone_hash FROM deletion_request WHERE id = ?')
    .get('dsar-wrong') as { status: string; tombstone_hash: string | null };
  assert.equal(row.status, 'rejected');
  assert.equal(row.tombstone_hash, null);
});
