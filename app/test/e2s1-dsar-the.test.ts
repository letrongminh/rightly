import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { deleteCards } from '../src/jobs/lifecycle.ts';
import { ensureDemoReader } from '../src/reader/session.ts';
import { createTempDb } from './helpers.ts';

/**
 * E2-S1: xoá hẳn thẻ theo DSAR nguồn không được bị khoá ngoại chặn. Mọi bảng trỏ tới `card`:
 * dữ liệu người đọc gắn với thẻ (phản hồi, chia sẻ, câu nối, lưu) xoá; lượt đọc giữ nhưng bỏ mã thẻ;
 * đề xuất/lượt viết bỏ mã thẻ; vị trí trong số và đính chính xoá (thẻ không còn tồn tại).
 */

const AT = '2026-12-05T01:00:00.000Z';

function seed(db: Db): void {
  db.prepare(`INSERT INTO entity (id, kind, name, created_at, updated_at) VALUES ('e1', 'company', 'APIZ', ?, ?)`).run(AT, AT);
  for (const id of [1, 2]) {
    db.prepare(
      `INSERT INTO story (story_id, window_anchor, window_days, occurrence_ids_json, lead_occurrence_id, status,
         first_at, last_at, n_events, source_ids_json, score, computed_at)
       VALUES (?, '2026-W49', 30, '[]', NULL, 'new', ?, ?, 1, '["ph"]', 50, ?)`,
    ).run(`s${id}`, AT, AT, AT);
    db.prepare(
      `INSERT INTO card (id, entity_id, story_id, headline_vi, body_vi, record_ids_json, lane, tags_json, score,
         card_version, selected_by, status, published_at, created_at, updated_at, text_origin)
       VALUES (?, 'e1', ?, 'Tin', 'Tóm tắt', '[]', 'product', '[]', 50, ?, 'human', 'published', ?, ?, ?, 'llm')`,
    ).run(id, `s${id}`, `v${id}`, AT, AT, AT);
  }
}

function count(db: Db, sql: string, ...params: unknown[]): number {
  return (db.prepare(sql).get(...params) as { n: number }).n;
}

test('deleteCards: thẻ có phản hồi, lưu, lượt đọc, vị trí trong số vẫn xoá được; thẻ khác không bị đụng', (t) => {
  const { db } = createTempDb(t);
  seed(db);
  const readerId = ensureDemoReader(db, new Date(AT), {} as NodeJS.ProcessEnv);
  for (const id of [1, 2]) {
    db.prepare(`INSERT INTO card_feedback (reader_id, card_id, value, updated_at) VALUES (?, ?, 'worth', ?)`).run(readerId, id, AT);
    db.prepare(`INSERT INTO saved_card (reader_id, card_id, saved_at) VALUES (?, ?, ?)`).run(readerId, id, AT);
  }
  db.prepare(`INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at) VALUES (1, '2026-12-05', ?, NULL, ?)`).run(AT, AT);
  db.prepare(`INSERT INTO issue_card (issue_no, card_id, position) VALUES (1, 1, 1), (1, 2, 2)`).run();
  const readCols = db.prepare(`PRAGMA table_info(read_event)`).all() as { name: string; notnull: number; dflt_value: unknown }[];
  const required = readCols.filter((c) => c.notnull === 1 && c.dflt_value === null && c.name !== 'id').map((c) => c.name);
  const values: Record<string, unknown> = { kind: 'card_open', at: AT, created_at: AT, day_vn: '2026-12-05' };
  const cols = ['card_id', ...required.filter((c) => c !== 'card_id')];
  db.prepare(`INSERT INTO read_event (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`).run(
    1,
    ...required.filter((c) => c !== 'card_id').map((c) => values[c] ?? 'x'),
  );

  deleteCards(db, [1]);

  assert.equal(count(db, `SELECT COUNT(*) AS n FROM card WHERE id = 1`), 0);
  assert.equal(count(db, `SELECT COUNT(*) AS n FROM card_feedback WHERE card_id = 1`), 0);
  assert.equal(count(db, `SELECT COUNT(*) AS n FROM saved_card WHERE card_id = 1`), 0);
  assert.equal(count(db, `SELECT COUNT(*) AS n FROM issue_card WHERE card_id = 1`), 0);
  assert.equal(count(db, `SELECT COUNT(*) AS n FROM read_event WHERE card_id IS NULL`), 1, 'lượt đọc giữ, bỏ mã thẻ');
  // Thẻ 2 nguyên vẹn.
  assert.equal(count(db, `SELECT COUNT(*) AS n FROM card WHERE id = 2`), 1);
  assert.equal(count(db, `SELECT COUNT(*) AS n FROM card_feedback WHERE card_id = 2`), 1);
  assert.equal(count(db, `SELECT COUNT(*) AS n FROM issue_card WHERE card_id = 2`), 1);
});

test('canh gác: mọi bảng có khoá ngoại tới card đều được deleteCards xử lý (migration mới phải thêm vào đây)', (t) => {
  const { db } = createTempDb(t);
  const tables = (db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as { name: string }[]).map((r) => r.name);
  const referencing = tables
    .filter((name) =>
      (db.prepare(`PRAGMA foreign_key_list(${JSON.stringify(name)})`).all() as { table: string }[]).some((fk) => fk.table === 'card'),
    )
    .sort();
  assert.deepEqual(referencing, [
    'card_feedback',
    'compose_batch',
    'entity_card_product',
    'issue_card',
    'issue_correction',
    'personal_clause',
    'read_event',
    'saved_card',
    'selection_proposal',
    'share_link',
  ]);
});
