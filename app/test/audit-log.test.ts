import assert from 'node:assert/strict';
import test from 'node:test';
import { insertAudit } from '../src/db/repo.ts';
import { createTempDb } from './helpers.ts';

test('audit_log chỉ thêm: UPDATE và DELETE bị chặn', (t) => {
  const { db } = createTempDb(t);

  const id = insertAudit(db, {
    actor: 'tester',
    action: 'card.remove',
    objectType: 'card',
    objectId: '1',
    detail: { reason: 'sai công ty' },
  });

  const row = db.prepare('SELECT action, detail_json FROM audit_log WHERE id = ?').get(id) as {
    action: string;
    detail_json: string;
  };
  assert.equal(row.action, 'card.remove');
  assert.deepEqual(JSON.parse(row.detail_json), { reason: 'sai công ty' });

  assert.throws(
    () => db.prepare("UPDATE audit_log SET action = 'khác' WHERE id = ?").run(id),
    /append-only/,
    'UPDATE phải bị trigger chặn',
  );

  assert.throws(
    () => db.prepare('DELETE FROM audit_log WHERE id = ?').run(id),
    /append-only/,
    'DELETE phải bị trigger chặn',
  );

  const after = db.prepare('SELECT action FROM audit_log WHERE id = ?').get(id) as {
    action: string;
  };
  assert.equal(after.action, 'card.remove', 'dòng vẫn nguyên sau hai lần bị chặn');
});
