import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../db/connect.ts';
import { DEFAULT_MIGRATIONS_DIR, migrate } from '../db/migrate.ts';
import { recordApproval, setSwitch, unpause } from './admin.ts';
import { remainingBudget } from './budget.ts';
import type { SwitchField } from './admin.ts';
import { loadWorkerConfig } from './config.ts';
import type { WorkerConfig } from './config.ts';
import {
  hasZeroCaps,
  isFreeSource,
  legalBlockOf,
  nonEmptyString,
  parseSourceConfig,
  readSourceConfig,
  sourceCapsMicro,
  usdFromMicro,
} from './common.ts';
import { checkGates } from './gates.ts';
import { acquireWorkerLock, beat, newOwnerToken, release } from './lock.ts';
import { notifyConfigRejected } from './notify.ts';
import type { StopFlag } from './service.ts';
import { attachStopSignals, runServiceLoop } from './service.ts';
import { runOnce } from './run.ts';
import { scheduleDay } from './scheduler.ts';
import { syncSources } from './sync.ts';
import { atVnTime, vnDay } from './time.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = join(HERE, '..', '..');
const REPO_ROOT = join(APP_ROOT, '..');

function paths(): { dbPath: string; configPath: string; sourcesDir: string } {
  return {
    dbPath: process.env.RIGHTLY_DB && process.env.RIGHTLY_DB.length > 0
      ? process.env.RIGHTLY_DB
      : join(APP_ROOT, '.data', 'rightly.db'),
    configPath: process.env.RIGHTLY_WORKER_CONFIG && process.env.RIGHTLY_WORKER_CONFIG.length > 0
      ? process.env.RIGHTLY_WORKER_CONFIG
      : join(REPO_ROOT, 'config', 'worker.json'),
    sourcesDir: process.env.RIGHTLY_SOURCES_DIR && process.env.RIGHTLY_SOURCES_DIR.length > 0
      ? process.env.RIGHTLY_SOURCES_DIR
      : join(REPO_ROOT, 'config', 'sources'),
  };
}

function openPrepared(dbPath: string) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = openDb(dbPath, { busyTimeoutMs: 3000 });
  migrate(db, DEFAULT_MIGRATIONS_DIR);
  return db;
}

function flag(argv: string[], name: string): boolean {
  return argv.includes(`--${name}`);
}

function option(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(`--${name}`);
  if (index === -1) return undefined;
  const value = argv[index + 1];
  return value && !value.startsWith('--') ? value : undefined;
}

function requireOption(argv: string[], name: string): string {
  const value = option(argv, name);
  if (!value) throw new Error(`Thiếu --${name}`);
  return value;
}

function money(micro: number): string {
  return `$${usdFromMicro(micro).toFixed(4)}`;
}

function pad(value: string, width: number): string {
  return value.length >= width ? value : value + ' '.repeat(width - value.length);
}

function dryPlan(db: ReturnType<typeof openPrepared>, cfg: WorkerConfig, sourcesDir: string): void {
  const now = new Date();
  const synced = syncSources(db, sourcesDir, now);

  for (const rejected of synced.rejected) {
    console.log(
      `[dry] TỪ CHỐI bản khai ${rejected.file} (nguồn ${rejected.id ?? '?'}): ` +
        `có khoá đăng nhập ${rejected.keyPath} — điều #1 cấm; không ghi DB`,
    );
  }

  const day = vnDay(now, cfg.timezone);
  const target = atVnTime(day, cfg.dailyAt, cfg.timezone);
  const past = now.getTime() >= target.getTime();

  console.log(
    `[dry] ${now.toISOString()} · ngày VN ${day} · lịch ${cfg.dailyAt} (${target.toISOString()}) · ` +
      `${past ? 'đã qua giờ chạy' : 'chưa tới giờ chạy'}`,
  );
  console.log(
    `${pad('nguồn', 16)}${pad('cổng', 7)}${pad('lý do', 46)}${pad('còn/ngày nguồn', 17)}` +
      `${pad('còn/ngày hệ thống', 20)}sẽ đặt`,
  );

  const sources = db.prepare('SELECT id, config_json FROM source ORDER BY id').all() as {
    id: string;
    config_json: string;
  }[];

  let eligible = 0;
  let blocked = 0;
  for (const source of sources) {
    const config = parseSourceConfig(source);
    const gate = checkGates(db, source.id, cfg, now, 'schedule');
    const budget = remainingBudget(db, source.id, cfg, now);
    const freeSource = isFreeSource(config);
    // Actor Apify không đặt trần: cổng cho qua nhưng ngân sách chặn `budget_no_cap`.
    const noCap = config.spec.connector === 'apify_actor' && hasZeroCaps(config);
    const legal = legalBlockOf(config);
    const daily = legal !== null && nonEmptyString(legal.cadence) === 'Hằng ngày';
    const wouldSchedule = daily && gate.allowed && !noCap;
    if (wouldSchedule) eligible += 1;
    if (!gate.allowed || noCap) blocked += 1;
    const reasons = [...gate.reasons, ...(noCap ? ['budget_no_cap'] : [])];
    const reasonText = reasons.length > 0 ? reasons.join(',') : '—';
    console.log(
      `${pad(source.id, 16)}${pad(gate.allowed && !noCap ? 'CHO' : 'CHẶN', 7)}${pad(reasonText, 46)}` +
        `${pad(freeSource ? 'miễn phí' : money(budget.sourceDayMicroUsd), 17)}${pad(money(budget.systemDayMicroUsd), 20)}` +
        `${wouldSchedule ? `fetch:${source.id}:${day}` : '—'}`,
    );
    const caps = sourceCapsMicro(config);
    console.log(
      `  └ trần nguồn ${money(caps.dayMicroUsd)}/ngày, ${money(caps.monthMicroUsd)}/tháng; ` +
        `còn tháng nguồn ${money(budget.sourceMonthMicroUsd)}; ` +
        `hệ thống ${money(budget.systemMonthMicroUsd)}/tháng`,
    );
  }

  console.log(
    `Kế hoạch: ${eligible} việc sẽ đặt, ${blocked} nguồn bị chặn. ` +
      'Chế độ khô: không chạy nguồn, không tốn tiền.',
  );
}

function makeRunner(useFake: boolean): (sourceId: string, options: { maxTotalChargeUsd: number | null }) => Promise<{ records: number; costMicroUsd: number | null }> {
  if (useFake) {
    return async (_sourceId, options) => {
      console.log(
        `[fake-runner] ${_sourceId} maxTotalChargeUsd=${String(options.maxTotalChargeUsd)}`,
      );
      return { records: 10, costMicroUsd: 0 };
    };
  }
  return async () => {
    throw new Error('fetch runner chưa có (S4)');
  };
}

async function runOnceCommand(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  const workerId = process.env.RIGHTLY_WORKER_ID ?? 'worker-main';
  const ownerToken = newOwnerToken();
  const now = new Date();
  const lock = acquireWorkerLock(db, workerId, now, { ownerToken });
  if (!lock.ok) {
    db.close();
    throw new Error(`Không lấy được khoá worker: ${lock.lockedBy ?? '?'} đang chạy`);
  }

  // `--once` xử lý SIGINT/SIGTERM như vòng lặp: chỉ ngừng nhận việc KẾ, việc
  // đang chạy trả về xong mới nhả khoá + đóng DB (không bỏ rơi việc `running`).
  const stop: StopFlag = { requested: false };
  const detachSignals = attachStopSignals(stop);

  try {
    syncSources(db, sourcesDir, new Date());
    const schedule = scheduleDay(db, cfg, new Date());
    if (schedule.scheduled.length > 0) {
      console.log(
        `Đã đặt ${schedule.scheduled.filter((item) => item.created).length} việc mới; ` +
          `${schedule.blocked.length} nguồn bị chặn.`,
      );
    }
    const result = await runOnce(
      db,
      cfg,
      {
        fetchRunner: makeRunner(flag(argv, 'fake-runner')),
        clock: () => new Date(),
        workerId,
        ownerToken,
        shouldStop: () => stop.requested,
      },
      new Date(),
    );
    if (result.runs.length === 0) console.log('Không có việc nào đến hạn.');
    else console.log(`Đã xử lý ${result.runs.length} việc.`);
  } finally {
    detachSignals();
    release(db, workerId, ownerToken);
    db.close();
  }
}

async function loopCommand(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  const workerId = process.env.RIGHTLY_WORKER_ID ?? 'worker-main';
  const ownerToken = newOwnerToken();
  const now = new Date();
  const lock = acquireWorkerLock(db, workerId, now, { ownerToken });
  if (!lock.ok) {
    db.close();
    throw new Error(`Không lấy được khoá worker: ${lock.lockedBy ?? '?'} đang chạy`);
  }

  // Tín hiệu dừng: chỉ đặt cờ. sync/đặt lịch/nhận việc dừng sau việc đang chạy
  // (chờ tới khi xong), rồi mới nhả khoá và đóng DB — không bỏ rơi việc `running`.
  const stop: StopFlag = { requested: false };
  const detachSignals = attachStopSignals(stop);

  try {
    syncSources(db, sourcesDir, new Date());
    console.log(`[worker] ${workerId} bắt đầu; lịch ${cfg.dailyAt} ${cfg.timezone}`);
    await runServiceLoop(
      {
        beat: (at) => {
          beat(db, workerId, at, ownerToken);
        },
        // Mỗi tick đồng bộ lại: sửa/xoá bản khai có hiệu lực ngay khi đang chạy.
        sync: () => syncSources(db, sourcesDir, new Date()).rejected,
        notifyRejected: (rejected, at) => {
          notifyConfigRejected(db, cfg, rejected, at);
        },
        schedule: (at) => {
          scheduleDay(db, cfg, at);
        },
        run: (at) =>
          runOnce(
            db,
            cfg,
            {
              fetchRunner: makeRunner(flag(argv, 'fake-runner')),
              clock: () => new Date(),
              workerId,
              ownerToken,
              shouldStop: () => stop.requested,
            },
            at,
          ).then(() => undefined),
        log: (message) => {
          console.error(message);
        },
      },
      stop,
    );
  } finally {
    detachSignals();
    release(db, workerId, ownerToken);
    db.close();
  }
}

function commandApprove(argv: string[], sourceId: string): void {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const config = readSourceConfig(sourcesDir, sourceId);
    if (!config) throw new Error(`Không có bản khai ${sourceId}`);
    const legal = legalBlockOf(config);
    if (!legal) throw new Error(`Nguồn ${sourceId} thiếu khối legal`);
    const row = recordApproval(
      db,
      sourceId,
      {
        by: requireOption(argv, 'by'),
        approver: nonEmptyString(legal.approver) ?? '',
        approvedAt: nonEmptyString(legal.approvedAt) ?? '',
        reader: nonEmptyString(legal.reader) ?? '',
        readAt: nonEmptyString(legal.readAt) ?? '',
        cadence: nonEmptyString(legal.cadence) ?? '',
      },
      new Date(),
      cfg,
    );
    console.log(`Đã ghi duyệt ${sourceId} cho legal_hash ${row.legal_hash}`);
  } finally {
    db.close();
  }
}

function commandSwitch(argv: string[], sourceId: string, field: string, value: string): void {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    if (field !== 'collect' && field !== 'visible' && field !== 'auto_publish') {
      throw new Error(`Công tắc phải là collect|visible|auto_publish, nhận ${field}`);
    }
    if (value !== 'on' && value !== 'off') throw new Error(`Giá trị phải là on|off, nhận ${value}`);
    const row = setSwitch(
      db,
      sourceId,
      field as SwitchField,
      value === 'on',
      requireOption(argv, 'by'),
      new Date(),
      cfg,
    );
    console.log(`Đã đặt ${sourceId}.${field} = ${String(row[field as SwitchField])}`);
  } finally {
    db.close();
  }
}

function commandUnpause(argv: string[], sourceId: string): void {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const row = unpause(db, sourceId, requireOption(argv, 'by'), new Date(), cfg);
    console.log(`Đã bỏ tạm dừng ${sourceId} (paused=${String(row.paused)})`);
  } finally {
    db.close();
  }
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const command = argv[0] && !argv[0].startsWith('--') ? argv[0] : undefined;

  if (command === 'approve') {
    const sourceId = argv[1];
    if (!sourceId) throw new Error('Dùng: worker approve <nguồn> --by <tên>');
    commandApprove(argv, sourceId);
    return;
  }
  if (command === 'switch') {
    const [sourceId, field, value] = [argv[1], argv[2], argv[3]];
    if (!sourceId || !field || !value) {
      throw new Error('Dùng: worker switch <nguồn> <collect|visible|auto_publish> <on|off> --by <tên>');
    }
    commandSwitch(argv, sourceId, field, value);
    return;
  }
  if (command === 'unpause') {
    const sourceId = argv[1];
    if (!sourceId) throw new Error('Dùng: worker unpause <nguồn> --by <tên>');
    commandUnpause(argv, sourceId);
    return;
  }
  if (command) throw new Error(`Lệnh không rõ: ${command}`);

  if (flag(argv, 'dry')) {
    const { dbPath, configPath, sourcesDir } = paths();
    const cfg = loadWorkerConfig(configPath);
    const db = openPrepared(dbPath);
    try {
      dryPlan(db, cfg, sourcesDir);
    } finally {
      db.close();
    }
    return;
  }

  if (flag(argv, 'once')) {
    await runOnceCommand(argv);
    return;
  }

  await loopCommand(argv);
}

main().catch((error: unknown) => {
  console.error(`✖ worker: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
