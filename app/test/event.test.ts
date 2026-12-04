import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { upsertEvent, upsertSourceRecord } from '../src/db/repo.ts';
import { createTempDb, fakeHash, seedSource } from './helpers.ts';

interface RecordRow {
  record_id: string;
  content_version: number;
  is_latest: number;
}

function countEvents(db: Db): number {
  const row = db.prepare('SELECT count(*) AS n FROM event').get() as { n: number };
  return row.n;
}

test('bản ghi đổi content_version: vẫn 1 sự kiện, lịch sử bản ghi tăng', (t) => {
  const { db } = createTempDb(t);
  seedSource(db);

  const base = {
    sourceId: 'test',
    externalId: 'job-1',
    mappingVersion: 'm1',
    recordType: 'job_post',
    linkStatus: 'verified' as const,
    dates: { observedAt: '2026-12-04T00:00:00.000Z' },
  };

  const v1 = upsertSourceRecord(db, {
    ...base,
    contentVersion: 1,
    contentHash: fakeHash('v1'),
  });
  upsertEvent(db, {
    eventId: 'hiring:test:job-1',
    sourceId: 'test',
    eventType: 'hiring',
    externalId: 'job-1',
    occurredAt: '2026-12-04T00:00:00.000Z',
    recordId: v1,
    strength: 1,
    producer: { extractor: 'test', extractorVersion: '1' },
  });

  const v2 = upsertSourceRecord(db, {
    ...base,
    contentVersion: 2,
    contentHash: fakeHash('v2'),
  });
  upsertEvent(db, {
    eventId: 'hiring:test:job-1',
    sourceId: 'test',
    eventType: 'hiring',
    externalId: 'job-1',
    occurredAt: '2026-12-04T00:00:00.000Z',
    recordId: v2,
    strength: 2,
    producer: { extractor: 'test', extractorVersion: '2' },
  });

  assert.notEqual(v1, v2, 'mỗi content_version một record_id');
  assert.equal(countEvents(db), 1, 'đổi nội dung không sinh sự kiện mới');

  const records = db
    .prepare('SELECT record_id, content_version, is_latest FROM source_record ORDER BY content_version')
    .all() as RecordRow[];
  assert.equal(records.length, 2, 'giữ lịch sử hai bản ghi');
  assert.deepEqual(
    records.map((row) => row.is_latest),
    [0, 1],
    'chỉ bản mới nhất có is_latest = 1',
  );

  const event = db.prepare('SELECT record_id, strength FROM event').get() as {
    record_id: string;
    strength: number;
  };
  assert.equal(event.record_id, v2, 'record_id là bằng chứng, trỏ bản mới nhất');
  assert.equal(event.strength, 2);
});

test('cùng event_key từ nguồn khác không đè nhau', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'test');
  seedSource(db, 'other');

  for (const sourceId of ['test', 'other']) {
    upsertEvent(db, {
      eventId: `hiring:${sourceId}:job-9`,
      sourceId,
      eventType: 'hiring',
      externalId: 'job-9',
      occurredAt: '2026-12-04T00:00:00.000Z',
      strength: 1,
      producer: { extractor: 'test', extractorVersion: '1' },
    });
  }

  assert.equal(countEvents(db), 2);
});

test('sự kiện không có external_id: hai tin khác nhau là hai sự kiện', (t) => {
  const { db } = createTempDb(t);
  seedSource(db);
  for (const k of ['h:aaa', 'h:bbb']) {
    upsertEvent(db, {
      eventId: `post:test:${k}`,
      sourceId: 'test',
      eventType: 'social_post',
      externalId: null,
      externalKey: k,
      occurredAt: '2026-12-04T00:00:00.000Z',
      strength: 1,
      producer: { extractor: 'test', extractorVersion: '1' },
    });
  }
  assert.equal(countEvents(db), 2, 'không dồn về một khoá event_type:');
  assert.throws(() => upsertEvent(db, {
    eventId: 'post:test:none', sourceId: 'test', eventType: 'social_post', externalId: null,
    occurredAt: '2026-12-04T00:00:00.000Z', strength: 1, producer: { extractor: 'test', extractorVersion: '1' },
  }), /externalKey/);
});
