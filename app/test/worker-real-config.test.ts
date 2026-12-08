import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import { REAL_SOURCES_DIR, workerConfig } from './worker-helpers.ts';
import { checkGates } from '../src/worker/gates.ts';
import { scheduleDay } from '../src/worker/scheduler.ts';
import { syncSources } from '../src/worker/sync.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');

test('config/sources thật: đủ ô duyệt nhưng chưa ghi duyệt vào DB thì chặn; web_research không vào lịch', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  const synced = syncSources(db, REAL_SOURCES_DIR, T0);
  assert.deepEqual(synced.rejected, [], 'bản khai thật không có khoá đăng nhập');
  assert.deepEqual(synced.archived, []);

  const ids = (db.prepare('SELECT id FROM source ORDER BY id').all() as { id: string }[]).map(
    (row) => row.id,
  );
  assert.equal(ids.length, 11);
  // CPO 08/12/2026 "mặc định approved hết các nguồn": vnw/unikorn đã đủ ô người trong bản khai.
  // DB mới chưa có dòng `source_approval` nên vẫn bị chặn: duyệt chỉ có hiệu lực qua `worker approve`.
  for (const id of ['vnw', 'unikorn', 'web_research']) {
    assert.ok(ids.includes(id));
    const gate = checkGates(db, id, cfg, T0, 'schedule');
    assert.equal(gate.allowed, false);
    assert.equal(gate.reasons.includes('legal_missing'), false, `${id} đã đủ ô duyệt trong bản khai`);
    assert.ok(gate.reasons.includes('legal_hash_mismatch'), `${id} chưa ghi duyệt vào DB`);
  }

  // Chưa duyệt nguồn nào trong DB mới → không nguồn nào được đặt lịch,
  // và web_research (không có nhịp hằng ngày) không bao giờ xuất hiện.
  const result = scheduleDay(db, cfg, new Date('2026-12-04T00:30:00.000Z'));
  assert.deepEqual(result.scheduled, []);
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM job WHERE source_id = 'web_research'").get() as { n: number }).n,
    0,
  );
  // Khối real config đọc chỉ để kiểm, không ghi ngược vào file.
  assert.ok(REAL_SOURCES_DIR.endsWith('/config/sources'));
});
