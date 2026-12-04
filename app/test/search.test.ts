import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteCardVector,
  foldVi,
  indexCardText,
  knnCards,
  removeCardText,
  searchCards,
  upsertCardVector,
} from '../src/db/search.ts';
import { createTempDb } from './helpers.ts';

function embedding(values: number[]): Float32Array {
  const vector = new Float32Array(768);
  values.forEach((value, index) => {
    vector[index] = value;
  });
  return vector;
}

test('foldVi: NFD, bỏ dấu, đ→d, chữ thường, gộp khoảng trắng', () => {
  assert.equal(foldVi('Được tài trợ ở Đà Nẵng'), 'duoc tai tro o da nang');
  assert.equal(foldVi('  ĐƯỢC   TÀI TRỢ  '), 'duoc tai tro');
  assert.equal(foldVi('Đường đê'), 'duong de');
});

test('FTS tiếng Việt: "duoc" và "da nang" tìm ra "Được tài trợ ở Đà Nẵng"', (t) => {
  const { db } = createTempDb(t);
  indexCardText(db, {
    cardId: 1,
    lang: 'vi',
    headline: 'Được tài trợ ở Đà Nẵng',
    body: 'Công ty nhận vốn từ quỹ đầu tư.',
  });

  const byDuoc = searchCards(db, 'duoc', 'vi', 10);
  assert.deepEqual(
    byDuoc.map((row) => row.cardId),
    [1],
  );
  const byDaNang = searchCards(db, 'da nang', 'vi', 10);
  assert.deepEqual(
    byDaNang.map((row) => row.cardId),
    [1],
  );
  assert.deepEqual(searchCards(db, 'khong co gi', 'vi', 10), []);

  // Ghi lại cùng rowid thì thay nội dung, không nhân đôi.
  indexCardText(db, {
    cardId: 1,
    lang: 'vi',
    headline: 'Tin khác',
    body: 'Không còn nhắc địa danh cũ.',
  });
  assert.deepEqual(searchCards(db, 'da nang', 'vi', 10), []);
  assert.deepEqual(
    searchCards(db, 'tin khac', 'vi', 10).map((row) => row.cardId),
    [1],
  );

  removeCardText(db, 1);
  assert.deepEqual(searchCards(db, 'tin khac', 'vi', 10), []);
});

test('FTS: câu truy vấn có ký tự cú pháp không làm ném lỗi', (t) => {
  const { db } = createTempDb(t);
  indexCardText(db, { cardId: 7, lang: 'vi', headline: 'Được tài trợ', body: 'Đà Nẵng' });
  indexCardText(db, { cardId: 8, lang: 'en', headline: 'Sponsored round', body: 'Da Nang' });

  for (const query of ['"', '*', 'OR', 'NEAR(', 'foo " OR *', 'được OR *', '-', '']) {
    assert.doesNotThrow(() => searchCards(db, query, 'vi', 10), `vi: ${query}`);
    assert.doesNotThrow(() => searchCards(db, query, 'en', 10), `en: ${query}`);
  }

  assert.deepEqual(
    searchCards(db, 'sponsored', 'en', 10).map((row) => row.cardId),
    [8],
  );
  assert.deepEqual(searchCards(db, '', 'vi', 10), []);
});

test('vec: KNN chính xác, tách phần dùng chung và phần tenant', (t) => {
  const { db } = createTempDb(t);
  const query = embedding([1, 0, 0]);

  upsertCardVector(db, { cardId: 1, embedding: embedding([1, 0, 0]) });
  upsertCardVector(db, { cardId: 2, embedding: embedding([0.9, 0.1, 0]) });
  upsertCardVector(db, { cardId: 3, embedding: embedding([0, 1, 0]) });
  upsertCardVector(db, {
    cardId: 4,
    ownerTenantId: 'tenant-a',
    embedding: embedding([1, 0, 0]),
  });
  upsertCardVector(db, {
    cardId: 5,
    ownerTenantId: 'tenant-b',
    embedding: embedding([1, 0, 0]),
  });

  const shared = knnCards(db, { embedding: query, k: 3 });
  assert.deepEqual(
    shared.map((row) => row.cardId),
    [1, 2, 3],
    'chỉ phần dùng chung, xếp theo khoảng cách',
  );

  const tenantB = knnCards(db, { embedding: query, k: 10, ownerTenantId: 'tenant-b' });
  assert.ok(tenantB.some((row) => row.cardId === 5));
  assert.ok(tenantB.some((row) => row.cardId === 1), 'tenant B vẫn thấy phần dùng chung');
  assert.ok(!tenantB.some((row) => row.cardId === 4), 'không thấy dòng của tenant A');

  const tenantA = knnCards(db, { embedding: query, k: 10, ownerTenantId: 'tenant-a' });
  assert.ok(tenantA.some((row) => row.cardId === 4), 'tenant A thấy dòng của mình');
  assert.ok(tenantA.some((row) => row.cardId === 1), 'tenant A vẫn thấy phần dùng chung');
  assert.ok(!tenantA.some((row) => row.cardId === 5), 'tenant A không thấy tenant B');
  assert.deepEqual(
    tenantA.slice(0, 2).map((row) => row.cardId),
    [1, 4],
    'gộp theo khoảng cách, hoà thì theo card_id',
  );

  // Ghi đè vector: cùng card_id nhưng khác hướng, không nhân đôi.
  upsertCardVector(db, { cardId: 3, embedding: embedding([1, 0, 0]) });
  const afterReplace = knnCards(db, { embedding: query, k: 10 });
  assert.equal(afterReplace.filter((row) => row.cardId === 3).length, 1);
  assert.deepEqual(
    afterReplace.slice(0, 3).map((row) => row.cardId),
    [1, 3, 2],
  );

  deleteCardVector(db, 3);
  assert.ok(!knnCards(db, { embedding: query, k: 10 }).some((row) => row.cardId === 3));
});
