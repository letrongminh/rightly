import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { createTempDb } from './helpers.ts';
import {
  approveAll,
  approveSource,
  count,
  enableCollect,
  tempSourceDir,
  workerConfig,
  writeSource,
} from './worker-helpers.ts';
import { recordApproval } from '../src/worker/admin.ts';
import { legalHashOf } from '../src/worker/common.ts';
import type { SourceConfig } from '../src/worker/common.ts';
import { checkGates } from '../src/worker/gates.ts';
import { scheduleDay } from '../src/worker/scheduler.ts';
import { syncSources } from '../src/worker/sync.ts';
import { upsertSource } from '../src/db/repo.ts';

const T0 = new Date('2026-12-04T00:00:00.000Z');
const T1 = new Date('2026-12-04T00:01:00.000Z');
const T2 = new Date('2026-12-04T00:02:00.000Z');
const T3 = new Date('2026-12-04T00:03:00.000Z');

test('sync: tạo source + công tắc mặc định, không tạo duyệt/sức khoẻ; audit chỉ khi đổi', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);

  const first = syncSources(db, dir, T0);
  // delta có input.password → bị từ chối trước khi ghi DB (điều #1).
  assert.equal(first.sources.length, 4);
  assert.deepEqual(first.rejected, [
    { file: 'delta.json', id: 'delta', keyPath: '$.spec.input.password' },
  ]);
  assert.deepEqual(first.archived, []);
  assert.equal(first.sources.every((source) => source.changed), true);
  assert.equal(count(db, 'source'), 4);
  assert.equal(count(db, 'source_switch'), 4);
  assert.equal(count(db, 'source_approval'), 0);
  assert.equal(count(db, 'source_health'), 0);
  assert.equal(count(db, 'audit_log'), 4);
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM source WHERE id = 'delta'").get() as { n: number }).n,
    0,
    'nguồn có khoá đăng nhập không được lưu',
  );

  const switches = db
    .prepare('SELECT source_id, collect, visible, auto_publish FROM source_switch ORDER BY source_id')
    .all() as { source_id: string; collect: number; visible: number; auto_publish: number }[];
  for (const row of switches) {
    assert.equal(row.collect, 0);
    assert.equal(row.visible, 1);
    assert.equal(row.auto_publish, 0);
  }

  const second = syncSources(db, dir, T1);
  assert.equal(second.sources.every((source) => source.changed), false);
  assert.equal(count(db, 'audit_log'), 4, 'không đổi thì không ghi audit');
});

test('sync: khối legal đổi → hash mới → cổng legal_hash_mismatch tới khi ghi duyệt lại', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();

  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);
  assert.deepEqual(checkGates(db, 'alpha', cfg, T0, 'schedule'), { allowed: true, reasons: [] });

  const alphaPath = join(dir, 'alpha.json');
  const alpha = JSON.parse(readFileSync(alphaPath, 'utf8')) as {
    spec: { legal: Record<string, unknown> };
  };
  alpha.spec.legal.terms = `${String(alpha.spec.legal.terms)} (đã sửa)`;
  writeFileSync(alphaPath, JSON.stringify(alpha));

  const afterChange = syncSources(db, dir, T2);
  assert.equal(afterChange.sources.find((source) => source.id === 'alpha')?.changed, true);
  assert.equal(count(db, 'source_approval'), 1, 'sync không được ghi bảng duyệt');
  assert.equal(
    (db.prepare('SELECT collect FROM source_switch WHERE source_id = ?').get('alpha') as { collect: number }).collect,
    1,
    'sync không được sửa công tắc',
  );
  assert.deepEqual(checkGates(db, 'alpha', cfg, T2, 'schedule'), {
    allowed: false,
    reasons: ['legal_hash_mismatch'],
  });

  recordApproval(
    db,
    'alpha',
    { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
    T3,
    cfg,
  );
  assert.equal(count(db, 'source_approval'), 2);
  assert.deepEqual(checkGates(db, 'alpha', cfg, T3, 'schedule'), { allowed: true, reasons: [] });

  const syncAudits = db
    .prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'source_sync'")
    .get() as { n: number };
  assert.equal(syncAudits.n, 5, 'audit sync: 4 nguồn mới + một lần đổi legal của alpha');
});

test('cổng: từng mã lý do riêng và trường hợp qua hết', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();

  syncSources(db, dir, T0);
  approveAll(db, dir, T0);
  enableCollect(db, 'alpha', T0);
  enableCollect(db, 'beta', T0);
  enableCollect(db, 'gamma', T0);

  // delta bị sync từ chối vì có input.password. Chèn tay một dòng cũ (như DB
  // trước S2) để kiểm cổng vẫn chặn dang bản khai có khoá đăng nhập.
  const deltaConfig = JSON.parse(readFileSync(join(dir, 'delta.json'), 'utf8')) as Record<string, unknown>;
  upsertSource(db, {
    id: 'delta',
    name: 'Nguồn thử delta',
    tier: 'grey',
    kind: 'http_json',
    config: deltaConfig,
    legalHash: legalHashOf(deltaConfig as unknown as SourceConfig),
    now: T0.toISOString(),
  });
  recordApproval(
    db,
    'delta',
    { by: 'CPO', approver: 'CPO', approvedAt: '03/12/2026', reader: 'Lev', readAt: '03/12/2026', cadence: 'Hằng ngày' },
    T0,
    cfg,
  );
  enableCollect(db, 'delta', T0);

  assert.deepEqual(checkGates(db, 'alpha', cfg, T0, 'schedule'), { allowed: true, reasons: [] });
  assert.deepEqual(checkGates(db, 'beta', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['cadence_not_daily'],
  });
  assert.deepEqual(checkGates(db, 'gamma', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['legal_missing'],
  });
  assert.deepEqual(checkGates(db, 'delta', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['login_input'],
  });
  assert.deepEqual(checkGates(db, 'epsilon', cfg, T0, 'schedule'), {
    allowed: false,
    reasons: ['switch_off'],
  });

  // Nguồn mới xuất hiện sau lần duyệt trước → chưa có dòng duyệt khớp hash.
  const alpha = JSON.parse(readFileSync(join(dir, 'alpha.json'), 'utf8')) as Record<string, unknown>;
  const spec = alpha.spec as Record<string, unknown>;
  writeSource(dir, 'zeta.json', {
    ...alpha,
    id: 'zeta',
    spec: { ...spec, id: 's-zeta', name: 'Nguồn thử zeta' },
  });
  syncSources(db, dir, T1);
  enableCollect(db, 'zeta', T1);
  assert.deepEqual(checkGates(db, 'zeta', cfg, T1, 'schedule'), {
    allowed: false,
    reasons: ['legal_hash_mismatch'],
  });

  db.prepare(
    `INSERT INTO source_health (source_id, paused, paused_at, pause_reason, consecutive_errors, consecutive_zero, updated_at)
     VALUES (?, 1, ?, 'lỗi liên tiếp', 3, 0, ?)`,
  ).run('alpha', T1.toISOString(), T1.toISOString());
  assert.deepEqual(checkGates(db, 'alpha', cfg, T1, 'schedule'), {
    allowed: false,
    reasons: ['auto_paused'],
  });

  const decisions = db
    .prepare('SELECT stage, allowed, reasons_json FROM gate_decision ORDER BY id')
    .all() as { stage: string; allowed: number; reasons_json: string }[];
  assert.ok(decisions.length >= 7, 'mỗi lần kiểm cổng ghi một gate_decision');
  assert.equal(decisions[0]?.stage, 'schedule');
});

test('sync: nguồn bị xoá khỏi config → archived_at + audit, cổng archived, lịch bỏ qua; quay lại thì gỡ', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);

  const alphaPath = join(dir, 'alpha.json');
  const raw = readFileSync(alphaPath, 'utf8');
  rmSync(alphaPath);

  const archived = syncSources(db, dir, T1);
  assert.deepEqual(archived.archived, ['alpha']);
  const row = db.prepare('SELECT archived_at FROM source WHERE id = ?').get('alpha') as {
    archived_at: string | null;
  };
  assert.equal(row.archived_at, T1.toISOString(), 'không xoá dòng nguồn, chỉ đánh dấu');
  assert.equal(count(db, 'source'), 4, 'nguồn lưu trữ vẫn còn trong bảng source');
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'source_archive' AND object_id = 'alpha'").get() as { n: number }).n,
    1,
  );

  assert.deepEqual(checkGates(db, 'alpha', cfg, T1, 'run'), { allowed: false, reasons: ['archived'] });

  const scheduleDecisionsBefore = (
    db.prepare("SELECT count(*) AS n FROM gate_decision WHERE source_id = 'alpha' AND stage = 'schedule'").get() as { n: number }
  ).n;
  const scheduled = scheduleDay(db, cfg, new Date('2026-12-04T00:30:00.000Z'));
  assert.equal(scheduled.blocked.some((item) => item.source === 'alpha'), false);
  assert.equal(scheduled.scheduled.some((item) => item.source === 'alpha'), false);
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM job WHERE source_id = 'alpha'").get() as { n: number }).n,
    0,
    'nguồn lưu trữ không được đặt việc',
  );
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM gate_decision WHERE source_id = 'alpha' AND stage = 'schedule'").get() as { n: number }).n,
    scheduleDecisionsBefore,
    'nguồn lưu trữ không ghi quyết định cổng',
  );

  writeFileSync(alphaPath, raw);
  const restored = syncSources(db, dir, T2);
  assert.deepEqual(restored.archived, []);
  const after = db.prepare('SELECT archived_at FROM source WHERE id = ?').get('alpha') as {
    archived_at: string | null;
  };
  assert.equal(after.archived_at, null);
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'source_unarchive' AND object_id = 'alpha'").get() as { n: number }).n,
    1,
  );
  assert.deepEqual(checkGates(db, 'alpha', cfg, T2, 'run'), { allowed: true, reasons: [] });
});

test('sync: khoá bí mật (apiToken) bị từ chối, không ghi source/audit; Bearer trong giá trị cũng bị từ chối', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);

  const alphaPath = join(dir, 'alpha.json');
  const alpha = JSON.parse(readFileSync(alphaPath, 'utf8')) as {
    spec: Record<string, unknown>;
  };
  alpha.spec.apiToken = 'super-secret-value-123';
  writeFileSync(alphaPath, JSON.stringify(alpha));

  const second = syncSources(db, dir, T1);
  assert.ok(
    second.rejected.some(
      (source) => source.id === 'alpha' && source.keyPath === '$.spec.apiToken',
    ),
    'apiToken là khoá bí mật nên bản khai bị từ chối',
  );
  assert.equal(
    second.sources.some((source) => source.id === 'alpha'),
    false,
    'bản khai bị từ chối không được coi là đã đồng bộ',
  );

  const row = db
    .prepare(
      "SELECT config_json, archived_at, config_rejected_at, config_rejected_path FROM source WHERE id = 'alpha'",
    )
    .get() as {
    config_json: string;
    archived_at: string | null;
    config_rejected_at: string | null;
    config_rejected_path: string | null;
  };
  assert.equal(row.config_json.includes('super-secret-value-123'), false, 'không ghi giá trị bí mật vào source');
  assert.equal(row.archived_at, null, 'nguồn không bị lưu trữ');
  assert.equal(row.config_rejected_at, T1.toISOString());
  assert.equal(row.config_rejected_path, '$.spec.apiToken');
  assert.equal(
    (
      db
        .prepare("SELECT count(*) AS n FROM audit_log WHERE detail_json LIKE '%super-secret-value-123%'")
        .get() as { n: number }
    ).n,
    0,
    'không ghi giá trị bí mật vào audit_log',
  );

  // Tên khoá vô hại nhưng giá trị bắt đầu bằng "Bearer " vẫn là bí mật.
  const beta = JSON.parse(readFileSync(join(dir, 'beta.json'), 'utf8')) as {
    spec: Record<string, unknown>;
  };
  writeSource(dir, 'bearer.json', {
    ...beta,
    id: 'bearer',
    spec: {
      ...beta.spec,
      id: 's-bearer',
      name: 'Nguồn thử bearer',
      params: [['Header', 'Bearer abcdef123456']],
    },
  });
  const third = syncSources(db, dir, T2);
  assert.ok(
    third.rejected.some(
      (source) => source.id === 'bearer' && source.keyPath === '$.spec.params[0][1]',
    ),
    'giá trị "Bearer …" bị từ chối dù tên khoá vô hại',
  );
  assert.equal(
    (db.prepare("SELECT count(*) AS n FROM source WHERE id = 'bearer'").get() as { n: number }).n,
    0,
    'nguồn có giá trị Bearer không được lưu',
  );
});

test('sync: che diff audit bằng CÙNG mẫu khoá bí mật; keywords không bị che', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);

  const alphaPath = join(dir, 'alpha.json');
  const alpha = JSON.parse(readFileSync(alphaPath, 'utf8')) as {
    spec: Record<string, unknown>;
  };
  alpha.spec.keywords = ['alpha', 'beta'];
  writeFileSync(alphaPath, JSON.stringify(alpha));

  const second = syncSources(db, dir, T1);
  assert.equal(second.sources.find((source) => source.id === 'alpha')?.changed, true);
  const audit = db
    .prepare(
      "SELECT detail_json FROM audit_log WHERE action = 'source_sync' AND object_id = 'alpha' ORDER BY id DESC LIMIT 1",
    )
    .get() as { detail_json: string };
  assert.equal(
    audit.detail_json.includes('"keywords":["alpha","beta"]'),
    true,
    'keywords không phải khoá bí mật nên không bị che',
  );
});

test('sync: bản khai bị từ chối KHÔNG lưu trữ nguồn; giữ dòng cũ, đánh dấu config_rejected, cổng chặn; bản khai lành quay lại thì xoá dấu', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  const cfg = workerConfig();
  syncSources(db, dir, T0);
  approveSource(db, 'alpha', T0);
  enableCollect(db, 'alpha', T0);
  assert.deepEqual(checkGates(db, 'alpha', cfg, T0, 'schedule'), { allowed: true, reasons: [] });

  const alphaPath = join(dir, 'alpha.json');
  const original = readFileSync(alphaPath, 'utf8');
  const alpha = JSON.parse(original) as { spec: Record<string, unknown> };
  alpha.spec.login = 'someone';
  writeFileSync(alphaPath, JSON.stringify(alpha));

  const rejected = syncSources(db, dir, T1);
  assert.deepEqual(rejected.archived, [], 'nguồn có bản khai bị từ chối không bị lưu trữ');
  const row = db
    .prepare(
      "SELECT config_json, archived_at, config_rejected_at, config_rejected_path FROM source WHERE id = 'alpha'",
    )
    .get() as {
    config_json: string;
    archived_at: string | null;
    config_rejected_at: string | null;
    config_rejected_path: string | null;
  };
  assert.equal(row.archived_at, null);
  assert.equal(row.config_rejected_at, T1.toISOString());
  assert.equal(row.config_rejected_path, '$.spec.login');
  assert.equal(row.config_json.includes('"login"'), false, 'giữ bản khai đã nhận trước đó');
  assert.deepEqual(checkGates(db, 'alpha', cfg, T1, 'schedule'), {
    allowed: false,
    reasons: ['config_rejected'],
  });

  const scheduled = scheduleDay(db, cfg, new Date('2026-12-04T00:30:00.000Z'));
  assert.equal(scheduled.scheduled.some((item) => item.source === 'alpha'), false);
  assert.deepEqual(
    scheduled.blocked.find((item) => item.source === 'alpha')?.reasons,
    ['config_rejected'],
  );

  writeFileSync(alphaPath, original);
  const back = syncSources(db, dir, T2);
  assert.equal(back.archived.includes('alpha'), false);
  const after = db
    .prepare("SELECT config_rejected_at, config_rejected_path FROM source WHERE id = 'alpha'")
    .get() as { config_rejected_at: string | null; config_rejected_path: string | null };
  assert.equal(after.config_rejected_at, null, 'bản khai được nhận quay lại thì xoá dấu từ chối');
  assert.equal(after.config_rejected_path, null);
  assert.deepEqual(checkGates(db, 'alpha', cfg, T2, 'schedule'), { allowed: true, reasons: [] });
});

test('sync: hai lần không đổi → updated_at giữ nguyên, không ghi audit thêm', (t) => {
  const { db } = createTempDb(t);
  const dir = tempSourceDir(t);
  syncSources(db, dir, T0);
  const before = db
    .prepare('SELECT id, updated_at FROM source ORDER BY id')
    .all() as { id: string; updated_at: string }[];
  const audits = count(db, 'audit_log');

  syncSources(db, dir, T1);
  const after = db
    .prepare('SELECT id, updated_at FROM source ORDER BY id')
    .all() as { id: string; updated_at: string }[];
  assert.deepEqual(after, before, 'updated_at không đổi khi bản khai không đổi');
  assert.equal(count(db, 'audit_log'), audits, 'không ghi audit khi không có gì đổi');
});
