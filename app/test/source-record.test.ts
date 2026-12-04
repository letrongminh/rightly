import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { upsertSourceRecord } from '../src/db/repo.ts';
import { createTempDb, fakeHash, seedSource } from './helpers.ts';

function count(db: Db, table: 'source_record' | 'event'): number {
  const row = db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number };
  return row.n;
}

test('external_id NULL: cùng url + tiêu đề là 1 dòng, khác url là 2 dòng', (t) => {
  const { db } = createTempDb(t);
  seedSource(db);

  const input = {
    sourceId: 'test',
    externalId: null,
    ownerTenantId: null,
    contentVersion: 1,
    contentHash: fakeHash('no-external'),
    mappingVersion: 'm1',
    recordType: 'post',
    linkStatus: 'verified' as const,
    dates: { observedAt: '2026-12-04T00:00:00.000Z' },
    url: 'https://example.com/a',
    title: 'Tin A',
    text: 'nội dung',
  };

  upsertSourceRecord(db, input);
  upsertSourceRecord(db, input);
  assert.equal(count(db, 'source_record'), 1, 'cùng url + tiêu đề không nhân đôi');

  upsertSourceRecord(db, { ...input, url: 'https://example.com/b', title: 'Tin B', contentHash: fakeHash('b') });
  assert.equal(count(db, 'source_record'), 2, 'bản ghi khác không có id không bị dồn về một khoá');
});

test('owner_tenant_id NULL và chuỗi khác tenant không đè nhau', (t) => {
  const { db } = createTempDb(t);
  seedSource(db);

  const base = {
    sourceId: 'test',
    externalId: 'job-1',
    contentVersion: 1,
    contentHash: fakeHash('job-1'),
    mappingVersion: 'm1',
    recordType: 'job_post',
    linkStatus: 'verified' as const,
    dates: { observedAt: '2026-12-04T00:00:00.000Z' },
  };

  upsertSourceRecord(db, { ...base, ownerTenantId: null });
  upsertSourceRecord(db, { ...base, ownerTenantId: 'tenant-a' });

  assert.equal(count(db, 'source_record'), 2, 'dùng chung và riêng tenant là hai dòng');
});
