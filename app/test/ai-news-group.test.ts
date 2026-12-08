import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openDb } from '../src/db/connect.ts';
import { syncSources } from '../src/worker/sync.ts';
import { recordGroupApproval } from '../src/worker/admin.ts';
import { AI_NEWS_GROUP, isInGroup, splitByGroup } from '../src/reader/groups.ts';
import { createTempDb } from './helpers.ts';
import { REAL_WORKER_CONFIG, workerConfig } from './worker-helpers.ts';

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const MAIN_TS = fileURLToPath(new URL('../src/worker/main.ts', import.meta.url));
const NOW = new Date('2026-12-08T03:00:00.000Z');

function sourceConfig(id: string, group?: string): Record<string, unknown> {
  return {
    id,
    source: { id, name: id.toUpperCase(), lane: 'product' },
    spec: {
      id: `s-${id}`,
      name: id.toUpperCase(),
      tier: 'green',
      connector: 'feed',
      ...(group ? { group } : {}),
      legal: {
        terms: 'RSS công khai',
        purpose: 'Đọc tin AI',
        pii: 'Không có dữ liệu cá nhân',
        abroad: 'Có',
      },
    },
  };
}

function tempConfigDir(t: import('node:test').TestContext): string {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-ai-news-src-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'feed-a.json'), JSON.stringify(sourceConfig('feed-a', AI_NEWS_GROUP)));
  writeFileSync(join(dir, 'feed-b.json'), JSON.stringify(sourceConfig('feed-b', AI_NEWS_GROUP)));
  writeFileSync(join(dir, 'market.json'), JSON.stringify(sourceConfig('market')));
  return dir;
}

function approvalIds(db: ReturnType<typeof createTempDb>['db']): string[] {
  return (db.prepare('SELECT source_id FROM source_approval ORDER BY source_id').all() as {
    source_id: string;
  }[]).map((row) => row.source_id);
}

test('duyệt cả nhóm: chỉ ghi nguồn trong nhóm, approver/reader/cadence đúng, audit có dòng', (t) => {
  const { db } = createTempDb(t);
  const dir = tempConfigDir(t);
  syncSources(db, dir, NOW);
  const cfg = workerConfig();

  const result = recordGroupApproval(
    db,
    AI_NEWS_GROUP,
    ['feed-b', 'feed-a'],
    { by: 'CPO', cadence: 'daily' },
    NOW,
    cfg,
  );
  assert.deepEqual(result.approved.map((entry) => entry.sourceId), ['feed-a', 'feed-b']);

  const rows = db
    .prepare(
      `SELECT source_id, approver, approved_at, reader, read_at, cadence, legal_hash
         FROM source_approval ORDER BY source_id`,
    )
    .all() as Array<Record<string, string>>;
  assert.deepEqual(rows.map((row) => row.source_id), ['feed-a', 'feed-b']);
  for (const row of rows) {
    assert.equal(row.approver, 'CPO');
    assert.equal(row.reader, 'CPO');
    assert.equal(row.approved_at, NOW.toISOString());
    assert.equal(row.read_at, NOW.toISOString());
    assert.equal(row.cadence, 'daily');
    const source = db.prepare('SELECT legal_hash FROM source WHERE id = ?').get(row.source_id) as {
      legal_hash: string;
    };
    assert.equal(row.legal_hash, source.legal_hash, 'duyệt theo legal_hash hiện tại');
  }

  assert.deepEqual(approvalIds(db), ['feed-a', 'feed-b'], 'nguồn ngoài nhóm không bị đụng');
  const audit = db
    .prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'source_approval'")
    .get() as { n: number };
  assert.equal(audit.n, 2);
});

test('duyệt cả nhóm: tên agent bị từ chối, không ghi dòng nào', (t) => {
  const { db } = createTempDb(t);
  const dir = tempConfigDir(t);
  syncSources(db, dir, NOW);
  const cfg = workerConfig();

  assert.throws(
    () =>
      recordGroupApproval(
        db,
        AI_NEWS_GROUP,
        ['feed-a', 'feed-b'],
        { by: 'Claude', cadence: 'daily' },
        NOW,
        cfg,
      ),
    /không phải người thật|agent/i,
  );
  assert.deepEqual(approvalIds(db), []);
});

test('CLI approve --group ghi đúng nhóm, nguồn khác không bị đụng', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-ai-news-cli-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const sourcesDir = tempConfigDir(t);
  const dbPath = join(dir, 'cli.db');

  execFileSync(process.execPath, [MAIN_TS, 'approve', '--group', AI_NEWS_GROUP, '--by', 'CPO', '--cadence', 'daily'], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      RIGHTLY_DB: dbPath,
      RIGHTLY_SOURCES_DIR: sourcesDir,
      RIGHTLY_WORKER_CONFIG: REAL_WORKER_CONFIG,
    },
    stdio: 'pipe',
  });

  const db = openDb(dbPath, { busyTimeoutMs: 500 });
  try {
    assert.deepEqual(approvalIds(db), ['feed-a', 'feed-b']);
    const market = db.prepare("SELECT count(*) AS n FROM source_approval WHERE source_id = 'market'").get() as {
      n: number;
    };
    assert.equal(market.n, 0);
  } finally {
    db.close();
  }
});

test('chia tab: thẻ AI News chỉ vào tab AI News, tab thị trường không trộn', () => {
  const sources = [
    { id: 'openai', group: AI_NEWS_GROUP },
    { id: 'thebatch', group: AI_NEWS_GROUP },
    { id: 'hn', group: null },
    { id: 'tender', group: null },
  ];
  const cards = [
    { id: 1, sourceIds: ['openai'] },
    { id: 2, sourceIds: ['hn'] },
    { id: 3, sourceIds: ['thebatch'] },
    { id: 4, sourceIds: ['hn', 'openai'] },
  ];
  const split = splitByGroup(cards, sources, AI_NEWS_GROUP);
  assert.deepEqual(split.inGroup.map((card) => card.id), [1, 3, 4]);
  assert.deepEqual(split.outOfGroup.map((card) => card.id), [2]);
  assert.deepEqual([...split.groupSourceIds].sort(), ['openai', 'thebatch']);
  assert.equal(isInGroup(cards[1]!, split.groupSourceIds), false);
  assert.equal(isInGroup(cards[0]!, split.groupSourceIds), true);
});

test('bản khai thật nhóm ai-news: duyệt cả nhóm "Hằng ngày" thì gate không còn chặn vì pháp lý', (t) => {
  const { db } = createTempDb(t);
  const cfg = workerConfig();
  const sourcesDir = fileURLToPath(new URL('../../config/sources', import.meta.url));
  syncSources(db, sourcesDir, NOW);
  const members = (
    db.prepare('SELECT id, config_json FROM source').all() as { id: string; config_json: string }[]
  )
    .filter((row) => JSON.parse(row.config_json)?.spec?.group === AI_NEWS_GROUP)
    .map((row) => row.id);
  assert.equal(members.length, 9);
  recordGroupApproval(db, AI_NEWS_GROUP, members, { by: 'CPO', cadence: 'Hằng ngày' }, NOW, cfg);
  return import('../src/worker/gates.ts').then(({ checkGates }) => {
    for (const id of members) {
      const gate = checkGates(db, id, cfg, NOW, 'schedule');
      for (const reason of ['legal_missing', 'legal_hash_mismatch', 'cadence_not_daily', 'approver_not_human']) {
        assert.ok(!gate.reasons.includes(reason), `${id}: ${gate.reasons.join(',')}`);
      }
    }
  });
});

test('tin qua The Batch ghi nguồn theo trang gốc, nguồn đọc thẳng giữ tên nguồn (CPO 08/12/2026)', async () => {
  const { recordSourceName } = await import('../src/reader/data.ts');
  const sources = new Map([
    ['thebatch', { shortName: 'The Batch' }],
    ['openai', { shortName: 'OpenAI' }],
  ]);
  assert.equal(
    recordSourceName({ source_id: 'thebatch', org_name: 'Google', discovered_via: 'https://www.deeplearning.ai/the-batch/x' }, sources),
    'Google',
  );
  assert.equal(recordSourceName({ source_id: 'thebatch', org_name: null, discovered_via: 'https://x' }, sources), 'The Batch');
  assert.equal(recordSourceName({ source_id: 'openai', org_name: 'OpenAI Blog', discovered_via: null }, sources), 'OpenAI');
});
