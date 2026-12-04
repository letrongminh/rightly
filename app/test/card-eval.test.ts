import assert from 'node:assert/strict';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { insertCardEval } from '../src/db/repo.ts';
import { createTempDb } from './helpers.ts';

function seedEntity(db: Db, id = 'company:test'): void {
  const at = '2026-12-04T00:00:00.000Z';
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at)
     VALUES (?, 'company', 'Test Co', ?, ?)`,
  ).run(id, at, at);
}

function passedOf(db: Db, id: number): number {
  const row = db.prepare('SELECT passed FROM card_eval WHERE id = ?').get(id) as {
    passed: number;
  };
  return row.passed;
}

test('card_eval: passed sinh đúng, khoá trùng bị từ chối', (t) => {
  const { db } = createTempDb(t);
  seedEntity(db);

  const fail = insertCardEval(db, {
    entityId: 'company:test',
    cardVersion: 'cv-1',
    promptVersion: 'pv-1',
    modelVersion: 'gemma',
    factual: true,
    whyOk: true,
    vnFitOk: false,
    rater: 'cpo',
  });
  assert.equal(passedOf(db, fail), 0, 'thiếu một tiêu chí thì chưa đạt');

  const pass = insertCardEval(db, {
    entityId: 'company:test',
    cardVersion: 'cv-1',
    promptVersion: 'pv-1',
    modelVersion: 'gemma',
    factual: true,
    whyOk: true,
    vnFitOk: true,
    rater: 'cpo-2',
  });
  assert.equal(passedOf(db, pass), 1, 'đủ ba tiêu chí thì đạt');

  assert.throws(() => {
    insertCardEval(db, {
      entityId: 'company:test',
      cardVersion: 'cv-1',
      promptVersion: 'pv-1',
      modelVersion: 'gemma',
      factual: false,
      whyOk: true,
      vnFitOk: true,
      rater: 'cpo-2',
    });
  }, /UNIQUE constraint failed: card_eval\./);
});
