import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { Db } from '../src/db/connect.ts';
import { DEFAULT_MIGRATIONS_DIR, migrate } from '../src/db/migrate.ts';
import { removeCard, restoreCard, isTombstoned, assertCanPublish } from '../src/cards/lifecycle.ts';
import { retryQuarantined } from '../src/select/retry.ts';
import { retryPublishFailed } from '../src/publish/retry.ts';
import { inviteReader, inviteReaders, readInviteNamesFile } from '../src/readers/invite.ts';
import { sendIssue, readerIssueLink } from '../src/readers/issue.ts';
import { signReaderCode, verifyReaderCode } from '../src/readers/signing.ts';
import { computeMetrics } from '../src/metrics/metrics.ts';
import { insertCostEventOnce } from '../src/db/repo.ts';
import { publicFlagsOf, readSourceConfigs } from '../src/worker/common.ts';
import type { SourceConfig } from '../src/worker/common.ts';
import { createTempDb, seedSource } from './helpers.ts';
import { insertSourceRun } from './worker-helpers.ts';

const T0 = new Date('2026-12-18T02:00:00.000Z');
const SECRET = 'rightly-test-signing-secret';
process.env.RIGHTLY_SIGNING_SECRET = SECRET;

function seedEntityStory(db: Db, entityId = 'company:test', storyId = 'story:test'): void {
  const at = '2026-12-18T02:00:00.000Z';
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at)
     VALUES (?, 'company', 'Test Co', ?, ?)`,
  ).run(entityId, at, at);
  db.prepare(
    `INSERT INTO story
       (story_id, window_anchor, window_days, status, first_at, last_at, n_events, computed_at)
     VALUES (?, '2026-W51', 7, 'new', ?, ?, 1, ?)`,
  ).run(storyId, at, at, at);
}

function seedCard(db: Db, id: number, entityId = 'company:test', storyId = 'story:test'): void {
  const at = '2026-12-18T02:00:00.000Z';
  db.prepare(
    `INSERT INTO card
       (id, entity_id, story_id, owner_tenant_id, headline_vi, body_vi, consequence_vi,
        record_ids_json, lane, tags_json, score, card_version, selected_by, status,
        published_at, created_at, updated_at)
     VALUES (?, ?, ?, NULL, 'Tiêu đề', 'Nội dung', NULL, '[]', 'radar', '[]', 1, 'v1',
             'import', 'published', ?, ?, ?)`,
  ).run(id, entityId, storyId, at, at, at);
}

function auditRows(db: Db, action: string): { actor: string; object_id: string; detail: string }[] {
  return db
    .prepare('SELECT actor, object_id, detail_json AS detail FROM audit_log WHERE action = ? ORDER BY id')
    .all(action) as { actor: string; object_id: string; detail: string }[];
}

// ===== Migration 007: dựng lại bảng, giữ dữ liệu S5a, upsert ON CONFLICT thật =====

test('007: chạy trên DB có dữ liệu S5a — giữ dòng, giữ UNIQUE, giữ hai chỉ mục', (t) => {
  const { db } = createTempDb(t, { migrate: false });
  const dir = mkdtempSync(join(tmpdir(), 'rightly-mig-007-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const files = readdirSync(DEFAULT_MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));
  for (const file of files) {
    if (file >= '007_ban_tin.sql') continue;
    copyFileSync(join(DEFAULT_MIGRATIONS_DIR, file), join(dir, file));
  }
  migrate(db, dir); // 001–006: lược đồ cũ

  seedSource(db, 'alpha');
  insertSourceRun(db, 'alpha', 3, T0);
  const runId = (db.prepare('SELECT id FROM source_run LIMIT 1').get() as { id: string }).id;
  db.prepare(
    `INSERT INTO selection_proposal
       (source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json, publish,
        reason, confidence, status, quarantine_reason, prompt_version, model_version, batch_id,
        created_at)
     VALUES ('alpha', ?, '["r1"]', NULL, 'Công ty A', 'radar', '[]', 1, 'lý do', 0.9,
             'quarantined', 'bad_json', 'pv-1', 'gemma', NULL, ?)`,
  ).run(runId, T0.toISOString());

  copyFileSync(join(DEFAULT_MIGRATIONS_DIR, '007_ban_tin.sql'), join(dir, '007_ban_tin.sql'));
  const applied = migrate(db, dir).applied;
  assert.deepEqual(applied, ['007_ban_tin.sql'], 'chỉ áp 007');

  const kept = db
    .prepare('SELECT * FROM selection_proposal')
    .all() as { id: number; status: string; quarantine_reason: string | null; publish_error: string | null }[];
  assert.equal(kept.length, 1, 'dữ liệu S5a được chép sang bảng mới');
  assert.equal(kept[0]?.status, 'quarantined');
  assert.equal(kept[0]?.quarantine_reason, 'bad_json');
  assert.equal(kept[0]?.publish_error, null, 'cột publish_error có và NULL');

  // Trạng thái mới dùng được; trạng thái lạ bị CHECK từ chối.
  db.prepare("UPDATE selection_proposal SET status = 'published' WHERE id = ?").run(kept[0]?.id);
  assert.throws(
    () => db.prepare("UPDATE selection_proposal SET status = 'banana' WHERE id = ?").run(kept[0]?.id),
    /CHECK constraint failed/,
  );

  // Lệnh upsert THẬT của select.ts (nguyên văn SQL).
  const upsert = db.prepare(
    `INSERT INTO selection_proposal (source_id, run_id, record_ids_json, entity_id, entity_name,
                                     lane, tags_json, publish, reason, confidence, status,
                                     quarantine_reason, prompt_version, model_version, batch_id,
                                     created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (source_id, prompt_version, record_ids_json) DO NOTHING`,
  );
  const args: unknown[] = [
    'alpha', runId, '["r2"]', null, 'Công ty B', 'radar', '[]', 1, 'lý do', 0.9,
    'proposed', null, 'pv-1', 'gemma', null, T0.toISOString(),
  ];
  assert.equal(upsert.run(...args).changes, 1, 'lần đầu chèn được');
  assert.equal(upsert.run(...args).changes, 0, 'lần hai cùng khoá bị DO NOTHING');
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM selection_proposal WHERE record_ids_json = '[\"r2\"]'").get() as { n: number }).n,
    1,
  );

  const indexes = (
    db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'selection_proposal'")
      .all() as { name: string }[]
  ).map((row) => row.name);
  assert.ok(indexes.includes('idx_selection_proposal_run'), 'có idx_selection_proposal_run');
  assert.ok(indexes.includes('idx_selection_proposal_entity'), 'có idx_selection_proposal_entity');

  const list = db.prepare("PRAGMA index_list('selection_proposal')").all() as {
    name: string;
    unique: number;
    origin: string;
  }[];
  const unique = list.find((row) => row.unique === 1 && row.origin === 'u');
  assert.ok(unique, 'có chỉ mục UNIQUE tự động');
  const cols = (db.prepare(`PRAGMA index_info('${unique?.name}')`).all() as { name: string }[]).map(
    (row) => row.name,
  );
  assert.deepEqual(cols, ['source_id', 'prompt_version', 'record_ids_json']);
});

// ===== Gỡ / khôi phục thẻ =====

test('card: Gỡ đặt bia mộ + audit, khôi phục mở lại, Gỡ lần hai bị từ chối', (t) => {
  const { db } = createTempDb(t);
  seedEntityStory(db);
  seedCard(db, 10);

  const removed = removeCard(db, 10, { actor: 'CPO', reason: 'sai nguồn', now: T0 });
  assert.equal(removed.to, 'removed');
  const row = db.prepare('SELECT status, removed_reason, removed_at FROM card WHERE id = 10').get() as {
    status: string;
    removed_reason: string | null;
    removed_at: string | null;
  };
  assert.equal(row.status, 'removed');
  assert.equal(row.removed_reason, 'sai nguồn');
  assert.equal(row.removed_at, T0.toISOString());

  const removeAudit = auditRows(db, 'card_remove');
  assert.equal(removeAudit.length, 1);
  assert.equal(removeAudit[0]?.actor, 'CPO');
  assert.equal(removeAudit[0]?.object_id, '10');
  const detail = JSON.parse(removeAudit[0]?.detail as string) as { reason: string; to: string };
  assert.equal(detail.reason, 'sai nguồn');
  assert.equal(detail.to, 'removed');

  assert.equal(isTombstoned(db, 'company:test', 'story:test'), true);
  assert.throws(() => assertCanPublish(db, 'company:test', 'story:test'), /bia mộ/);
  assert.throws(() => removeCard(db, 10, { actor: 'CPO', reason: 'lần hai' }), /đã bị Gỡ/);

  const restored = restoreCard(db, 10, { actor: 'CPO', now: T0 });
  assert.equal(restored.to, 'published');
  const after = db.prepare('SELECT status, removed_reason, removed_at FROM card WHERE id = 10').get() as {
    status: string;
    removed_reason: string | null;
    removed_at: string | null;
  };
  assert.equal(after.status, 'published');
  assert.equal(after.removed_reason, null);
  assert.equal(after.removed_at, null);
  assert.equal(isTombstoned(db, 'company:test', 'story:test'), false);
  assert.equal(auditRows(db, 'card_restore').length, 1);

  assert.throws(() => removeCard(db, 10, { actor: 'CPO', reason: '   ' }), /cần lý do/);
});

// ===== Thử lại cách ly và publish_failed =====

test('select --retry-quarantined: chỉ xoá lý do hệ thống, giữ lý do nội dung', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertSourceRun(db, 'alpha', 4, T0);
  const runId = (db.prepare('SELECT id FROM source_run LIMIT 1').get() as { id: string }).id;
  const insert = db.prepare(
    `INSERT INTO selection_proposal
       (source_id, run_id, record_ids_json, entity_id, entity_name, status, quarantine_reason,
        publish, prompt_version, model_version, created_at)
     VALUES ('alpha', ?, ?, NULL, '', 'quarantined', ?, 0, 'pv-1', 'gemma', ?)`,
  );
  insert.run(runId, '["a"]', 'bad_json', T0.toISOString());
  insert.run(runId, '["b"]', 'bad_shape', T0.toISOString());
  insert.run(runId, '["c"]', 'entity_not_in_text', T0.toISOString());
  insert.run(runId, '["d"]', 'foreign_id:x', T0.toISOString());

  const result = retryQuarantined(db, { sourceId: 'alpha' });
  assert.equal(result.deleted, 2);
  assert.deepEqual(result.reasons, ['bad_json', 'bad_shape']);
  assert.equal(result.keptContent, 2);

  const left = db
    .prepare('SELECT quarantine_reason FROM selection_proposal ORDER BY quarantine_reason')
    .all() as { quarantine_reason: string }[];
  assert.deepEqual(
    left.map((row) => row.quarantine_reason),
    ['entity_not_in_text', 'foreign_id:x'],
  );

  // Sau khi xoá, cùng bản ghi + cùng prompt chèn lại được (khoá UNIQUE đã nhả).
  db.prepare(
    `INSERT INTO selection_proposal
       (source_id, run_id, record_ids_json, entity_id, entity_name, status, quarantine_reason,
        publish, prompt_version, model_version, created_at)
     VALUES ('alpha', ?, '["a"]', NULL, '', 'quarantined', 'bad_json', 0, 'pv-1', 'gemma', ?)`,
  ).run(runId, T0.toISOString());
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM selection_proposal WHERE record_ids_json = '[\"a\"]'").get() as { n: number }).n,
    1,
  );
});

test('publish --retry-failed: publish_failed → proposed, có audit', (t) => {
  const { db } = createTempDb(t);
  seedSource(db, 'alpha');
  insertSourceRun(db, 'alpha', 1, T0);
  const runId = (db.prepare('SELECT id FROM source_run LIMIT 1').get() as { id: string }).id;
  const inserted = db
    .prepare(
      `INSERT INTO selection_proposal
         (source_id, run_id, record_ids_json, entity_id, entity_name, status, publish_error,
          publish, prompt_version, model_version, created_at)
       VALUES ('alpha', ?, '["x"]', NULL, '', 'publish_failed', 'feed-check: sai', 1, 'pv-1', 'gemma', ?)`,
    )
    .run(runId, T0.toISOString());

  const result = retryPublishFailed(db, { actor: 'CPO', now: T0 });
  assert.equal(result.moved, 1);
  const row = db
    .prepare('SELECT status, publish_error FROM selection_proposal WHERE id = ?')
    .get(Number(inserted.lastInsertRowid)) as { status: string; publish_error: string | null };
  assert.equal(row.status, 'proposed');
  assert.equal(row.publish_error, null);
  const audit = auditRows(db, 'proposal_publish_retry');
  assert.equal(audit.length, 1);
  assert.equal(JSON.parse(audit[0]?.detail as string).publishError, 'feed-check: sai');
});

// ===== Mời người đọc, mã ký, gửi số =====

test('reader invite: một người và --file, DB chỉ có tên hiển thị + chat_id NULL', (t) => {
  const { db } = createTempDb(t);
  const one = inviteReader(db, { displayName: '  Chị Lan  ', now: T0 });
  assert.equal(one.displayName, 'Chị Lan');
  assert.ok(one.signingCode.length > 10);
  const row = db
    .prepare('SELECT display_name, telegram_chat_id, reader_id, signing_code FROM invitee WHERE id = ?')
    .get(one.id) as {
    display_name: string;
    telegram_chat_id: string | null;
    reader_id: string | null;
    signing_code: string;
  };
  assert.equal(row.display_name, 'Chị Lan');
  assert.equal(row.telegram_chat_id, null);
  assert.equal(row.reader_id, null);
  assert.equal(row.signing_code, one.signingCode);

  const dir = mkdtempSync(join(tmpdir(), 'rightly-names-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'names.txt');
  writeFileSync(file, 'Anh Minh\n\n# dòng chú thích\n  Chị Hà  \n');
  const names = readInviteNamesFile(file);
  assert.deepEqual(names, ['Anh Minh', 'Chị Hà']);
  const many = inviteReaders(db, names, T0);
  assert.deepEqual(
    many.map((item) => item.displayName),
    ['Anh Minh', 'Chị Hà'],
  );
  assert.throws(() => inviteReader(db, { displayName: '   ' }), /tên hiển thị/);
});

test('mã ký theo (người, số): ký/kiểm đúng, sửa mã hoặc đổi số đều bị từ chối', () => {
  const code = signReaderCode('inv-1', 7, SECRET);
  assert.deepEqual(verifyReaderCode(code, SECRET), { inviteeId: 'inv-1', issueNo: 7 });
  assert.equal(verifyReaderCode(code.replace('v1.', 'v2.'), SECRET), null, 'sai phiên bản');
  assert.equal(verifyReaderCode(code.replace('.7.', '.8.'), SECRET), null, 'đổi số');
  const parts = code.split('.');
  parts[parts.length - 1] = 'x' + parts[parts.length - 1];
  assert.equal(verifyReaderCode(parts.join('.'), SECRET), null, 'sửa chữ ký');
  assert.throws(() => signReaderCode('inv-1', 0, SECRET), /số nguyên > 0/);
});

test('issue send: tạo dòng idempotent, sent_at một lần, in link cho người chưa /start', (t) => {
  const { db } = createTempDb(t);
  const a = inviteReader(db, { displayName: 'A', now: T0 });
  const b = inviteReader(db, { displayName: 'B', now: T0 });
  const c = inviteReader(db, { displayName: 'C', now: T0 });

  const closeIssue = (no: number, day: string): void => {
    db.prepare(
      'INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at) VALUES (?, ?, ?, NULL, ?)',
    ).run(no, day, T0.toISOString(), T0.toISOString());
  };
  assert.throws(() => sendIssue(db, 1, { now: T0 }), /chưa có/, 'không có số thì không gửi');
  db.prepare("INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at) VALUES (1, '2026-12-11', NULL, NULL, ?)").run(T0.toISOString());
  assert.throws(() => sendIssue(db, 1, { now: T0 }), /chưa chốt/, 'số chưa chốt thì không gửi');
  assert.equal((db.prepare('SELECT count(*) AS n FROM issue_delivery').get() as { n: number }).n, 0);
  db.prepare('UPDATE issue SET closed_at = ? WHERE issue_no = 1').run(T0.toISOString());
  closeIssue(2, '2026-12-12');

  const first = sendIssue(db, 1, { now: T0, baseUrl: 'https://rightly.vn/' });
  assert.equal(first.invitees, 3);
  assert.equal(first.created, 3);
  assert.equal(first.manualLinks.length, 3, 'chưa ai /start → in cả 3 link');
  assert.equal(first.botTargets.length, 0);
  assert.equal(first.firstSend, true);
  assert.equal(first.manualLinks[0]?.link, `https://rightly.vn/issues/1?r=${encodeURIComponent(first.deliveries[0]?.code as string)}`);
  assert.equal(readerIssueLink(1, 'abc', ''), '/issues/1?r=abc');

  const sentAt = (db.prepare('SELECT sent_at FROM issue WHERE issue_no = 1').get() as { sent_at: string }).sent_at;
  assert.equal(sentAt, T0.toISOString());

  const second = sendIssue(db, 1, { now: new Date('2026-12-19T02:00:00.000Z') });
  assert.equal(second.created, 0, 'không nhân đôi dòng gửi');
  assert.equal(second.firstSend, false);
  assert.deepEqual(
    second.deliveries.map((d) => d.code),
    first.deliveries.map((d) => d.code),
    'mã đã ký giữ nguyên giữa các lần',
  );
  assert.equal(
    (db.prepare('SELECT count(*) AS n FROM issue_delivery WHERE issue_no = 1').get() as { n: number }).n,
    3,
  );
  assert.equal(
    (db.prepare('SELECT sent_at FROM issue WHERE issue_no = 1').get() as { sent_at: string }).sent_at,
    T0.toISOString(),
    'sent_at không bị ghi đè',
  );

  // C đã bấm /start → số 2 chỉ in link cho A, B; C cho bot (B1a2).
  db.prepare('UPDATE invitee SET telegram_chat_id = ? WHERE id = ?').run('999', c.id);
  const third = sendIssue(db, 2, { now: T0 });
  assert.equal(third.manualLinks.length, 2);
  assert.deepEqual(
    third.manualLinks.map((entry) => entry.inviteeId).sort(),
    [a.id, b.id].sort(),
  );
  assert.deepEqual(third.botTargets.map((entry) => entry.inviteeId), [c.id]);
});

// ===== Tính §5 =====

function seedIssue(db: Db, issueNo: number, sentAt: string | null): void {
  db.prepare(
    `INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    issueNo,
    // Một số mỗi ngày VN (uq_issue_day): ngày lấy theo lúc gửi (02:00Z = 09:00 VN cùng ngày).
    sentAt ? sentAt.slice(0, 10) : `2026-11-${String(issueNo).padStart(2, '0')}`,
    sentAt,
    sentAt,
    T0.toISOString(),
  );
}

function seedIssueCard(db: Db, issueNo: number, cardId: number, position = 1): void {
  db.prepare('INSERT INTO issue_card (issue_no, card_id, position) VALUES (?, ?, ?)').run(
    issueNo,
    cardId,
    position,
  );
}

function seedRead(
  db: Db,
  input: { inviteeId?: string; readerId?: string; kind: 'issue_open' | 'card_open'; issueNo?: number; cardId?: number; at?: string },
): void {
  db.prepare(
    `INSERT INTO read_event (reader_id, invitee_id, anon_id, kind, issue_no, card_id, share_code, created_at)
     VALUES (?, ?, NULL, ?, ?, ?, NULL, ?)`,
  ).run(
    input.readerId ?? null,
    input.inviteeId ?? null,
    input.kind,
    input.issueNo ?? null,
    input.cardId ?? null,
    input.at ?? '2026-12-20T02:00:00.000Z',
  );
}

test('metrics §5: mẫu số là người được mời, đọc tuần hai, khảo sát, đã nhận, chưa /start', (t) => {
  const { db } = createTempDb(t);

  const invitees = ['I1', 'I2', 'I3', 'I4', 'I5'].map((name) => inviteReader(db, { displayName: name, now: T0 }));
  const i1 = invitees[0]!;
  const i2 = invitees[1]!;
  const i3 = invitees[2]!;
  const i4 = invitees[3]!;
  const i5 = invitees[4]!;
  // I5 đã /start.
  db.prepare('UPDATE invitee SET telegram_chat_id = ? WHERE id = ?').run('chat-5', i5.id);

  // Ba số tuần hai (18, 19, 20/12); số 4 ngoài tuần hai (25/12).
  seedIssue(db, 1, '2026-12-18T02:00:00.000Z');
  seedIssue(db, 2, '2026-12-19T02:00:00.000Z');
  seedIssue(db, 3, '2026-12-20T02:00:00.000Z');
  seedIssue(db, 4, '2026-12-25T02:00:00.000Z');

  seedEntityStory(db, 'company:test', 'story:test');
  seedCard(db, 10);
  seedIssueCard(db, 2, 10);

  // I1 đọc đủ 3 số bằng issue_open.
  for (const no of [1, 2, 3]) seedRead(db, { inviteeId: i1.id, kind: 'issue_open', issueNo: no });
  // I2 đọc số 1 (issue_open) + số 2 (card_open thẻ 10) + số 3 → đủ 3.
  seedRead(db, { inviteeId: i2.id, kind: 'issue_open', issueNo: 1 });
  seedRead(db, { inviteeId: i2.id, kind: 'card_open', cardId: 10 });
  seedRead(db, { inviteeId: i2.id, kind: 'issue_open', issueNo: 3 });
  // I3 đọc qua tài khoản đã đăng nhập (reader_id), nối invitee.reader_id.
  db.prepare(
    `INSERT INTO reader (id, google_sub, email, display_name, is_cpo, referred_by_code, created_at, deleted_at)
     VALUES ('reader-3', 'sub-3', 'r3@example.com', 'I3', 0, NULL, ?, NULL)`,
  ).run(T0.toISOString());
  db.prepare('UPDATE invitee SET reader_id = ? WHERE id = ?').run('reader-3', i3.id);
  for (const no of [1, 2, 3]) seedRead(db, { readerId: 'reader-3', kind: 'issue_open', issueNo: no });
  // I4 chỉ đọc số 4 (ngoài tuần hai) → không tính.

  seedRead(db, { inviteeId: i4.id, kind: 'issue_open', issueNo: 4 });

  // Đã nhận (delivered_at) các số tuần hai cho I1, I2, I4.
  const deliver = db.prepare(
    `INSERT INTO issue_delivery (issue_no, invitee_id, code, status, delivered_at, attempts, created_at)
     VALUES (?, ?, 'c', 'delivered', ?, 1, ?)`,
  );
  for (const no of [1, 2, 3]) {
    deliver.run(no, i1.id, T0.toISOString(), T0.toISOString());
    if (no <= 2) deliver.run(no, i2.id, T0.toISOString(), T0.toISOString());
  }
  deliver.run(1, i4.id, T0.toISOString(), T0.toISOString());

  // Khảo sát: I1 Rất tiếc, I2 Hơi tiếc, I3 Rất tiếc; I4/I5 không trả lời.
  const answer = db.prepare(
    `INSERT INTO survey_answer (invitee_id, question, answer, created_at) VALUES (?, 'q', ?, ?)`,
  );
  answer.run(i1.id, 'Rất tiếc', T0.toISOString());
  answer.run(i2.id, 'Hơi tiếc', T0.toISOString());
  answer.run(i3.id, 'Rất tiếc', T0.toISOString());

  const m = computeMetrics(db);
  assert.equal(m.invitees, 5);
  assert.equal(m.inviteesWithoutChat, 4);
  assert.deepEqual(m.weekTwoIssues, [1, 2, 3]);
  assert.equal(m.requiredReads, 3);

  assert.equal(m.readMet, 3, 'I1, I2, I3 đọc đủ 3 số');
  assert.equal(m.readRateOnInvitees, 3 / 5);
  assert.equal(m.deliveredInvitees, 3, 'I1, I2, I4 đã nhận');
  assert.equal(m.readMetDelivered, 2, 'I1, I2 đã nhận và đọc đủ');
  assert.equal(m.readRateOnDelivered, 2 / 3);

  assert.equal(m.surveyRespondents, 3);
  assert.equal(m.surveySorry, 2);
  assert.equal(m.sorryRateOnInvitees, 2 / 5);
  assert.equal(m.sorryRateOnRespondents, 2 / 3);
  assert.equal(m.surveyResponseRate, 3 / 5);

  assert.equal(m.continueBySurvey, true, '40% đúng ngưỡng');
  assert.equal(m.continueByRead, true, '60% ≥ 50%');
  assert.equal(m.verdict, 'CONTINUE');
});

test('metrics §5: tuần hai dưới 3 số thì phải đọc mọi số; chưa có số thì chưa đạt', (t) => {
  const { db } = createTempDb(t);
  const a = inviteReader(db, { displayName: 'A', now: T0 });
  const b = inviteReader(db, { displayName: 'B', now: T0 });

  seedIssue(db, 1, '2026-12-20T02:00:00.000Z');
  seedIssue(db, 2, '2026-12-21T02:00:00.000Z');
  seedRead(db, { inviteeId: a.id, kind: 'issue_open', issueNo: 1 });
  seedRead(db, { inviteeId: a.id, kind: 'issue_open', issueNo: 2 });
  seedRead(db, { inviteeId: b.id, kind: 'issue_open', issueNo: 1 });

  const m = computeMetrics(db);
  assert.equal(m.requiredReads, 2);
  assert.equal(m.readMet, 1);
  assert.equal(m.readRateOnInvitees, 0.5);
  assert.equal(m.continueByRead, true, 'đọc mọi số tuần hai → đạt');

  const empty = createTempDb(t);
  inviteReader(empty.db, { displayName: 'A', now: T0 });
  const m2 = computeMetrics(empty.db);
  assert.equal(m2.weekTwoIssues.length, 0);
  assert.equal(m2.requiredReads, 0);
  assert.equal(m2.readMet, 0, 'chưa có số thì không ai đạt');
  assert.equal(m2.continueByRead, false);
  assert.equal(
    computeMetrics(empty.db, { now: new Date('2026-12-05T03:00:00.000Z') }).verdict,
    'PENDING',
    'trước khi đóng cửa sổ đọc thì chưa kết luận KILL',
  );
  assert.equal(
    computeMetrics(empty.db, { now: new Date('2026-12-26T00:00:00.000Z') }).verdict,
    'KILL',
    'sau 25/12 23:59 VN mà không đạt cả hai → KILL',
  );
});

test('metrics §5: bỏ read_event sau 23:59 25/12 (giờ VN)', (t) => {
  const { db } = createTempDb(t);
  const a = inviteReader(db, { displayName: 'A', now: T0 });
  seedIssue(db, 1, '2026-12-20T02:00:00.000Z');
  // 26/12 00:30 VN = 25/12 17:30Z → sau cửa sổ.
  seedRead(db, { inviteeId: a.id, kind: 'issue_open', issueNo: 1, at: '2026-12-25T17:30:00.000Z' });
  const m = computeMetrics(db);
  assert.equal(m.readMet, 0, 'đọc sau hạn không tính');
});

// ===== Cờ công khai theo nguồn (D11) =====
test('publicDisplay/publicIndex: thiếu = tắt, chỉ true mới bật, kiểu sai bị từ chối', (t) => {
  const off = publicFlagsOf({ id: 'x', spec: {} } as SourceConfig);
  assert.deepEqual(off, { publicDisplay: false, publicIndex: false });

  const on = publicFlagsOf({
    id: 'x',
    spec: { publicDisplay: true },
    publicIndex: true,
  } as SourceConfig);
  assert.deepEqual(on, { publicDisplay: true, publicIndex: true });

  // Bản khai thật không bật cờ nào (agent không tự bật — D11).
  const dir = mkdtempSync(join(tmpdir(), 'rightly-public-flags-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(
    join(dir, 'bad.json'),
    JSON.stringify({ id: 'bad', spec: { tier: 'green', connector: 'http_json', publicIndex: 'yes' } }),
  );
  assert.throws(() => readSourceConfigs(dir), /publicIndex phải là true hoặc false/);
});
