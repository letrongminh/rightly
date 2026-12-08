import type { Db } from '../db/connect.ts';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../db/connect.ts';
import { DEFAULT_MIGRATIONS_DIR, migrate } from '../db/migrate.ts';
import { createScriptFetchRunner } from '../jobs/fetch.ts';
import type { FetchRunnerResult } from './run.ts';
import { createRecordsRunner, importDataDir, readLatestRunId } from '../jobs/records.ts';
import { createSelectRunner } from '../jobs/select.ts';
import { runBench } from '../select/bench.ts';
import type { SelectionFile } from '../select/bench.ts';
import { createFakeLlm, FAKE_MODEL_VERSION } from '../select/fake.ts';
import { createFptLlm, createRoleLlm, pingRole, roleSpec } from '../select/llm.ts';
import { loadRunRecords, recordIdsByExternal } from '../select/records.ts';
import { selectRecords } from '../select/select.ts';
import {
  applyComposedText,
  composeCard,
  loadProposal,
  loadProposalRecords,
} from '../compose/index.ts';
import { createFakeComposeLlm, FAKE_COMPOSE_MODEL } from '../compose/fake.ts';
import {
  listCardsMissingKeyPoints,
  loadCardKeyPointInput,
  loadCardKeyPointRecords,
  markKeyPointsAttempt,
  storeCardKeyPoints,
  writeCardKeyPoints,
} from '../compose/key-points.ts';
import { countSelectionSets, parseBenchSet, selectionEntryInSet } from '../compose/holdout.ts';
import { listComposeCandidates } from '../compose/proposal.ts';
import {
  loadContentConfig,
  seedTemplateActive,
  activateTemplate,
  parseTemplateFile,
} from '../compose/templates.ts';
import {
  validateTemplateEdit,
  writePromptDiffArtifact,
} from '../compose/template-edit.ts';
import type { FreezeWindow, VerifyBenchResult } from '../compose/template-edit.ts';
import { loadVerifyFixtures, runVerifyBench } from '../compose/verify-bench.ts';
import { retryQuarantined } from '../select/retry.ts';
import { retryPublishFailed } from '../publish/retry.ts';
import { createPublishRunner, listPublishCandidates, publishProposals } from '../publish/index.ts';
import { runPipeline } from './pipeline.ts';
import type { PipelineResult } from './pipeline.ts';
import { removeCard, restoreCard } from '../cards/lifecycle.ts';
import { inviteReader, inviteReaders, readInviteNamesFile } from '../readers/invite.ts';
import { sendIssue } from '../readers/issue.ts';
import { computeMetrics } from '../metrics/metrics.ts';
import { computeGate, vnDayOf } from '../metrics/gate.ts';
import { createFakeDescribeLlm, describeCompany, FAKE_DESCRIBE_MODEL, listDescribeTargets } from '../company/describe.ts';
import { parentPassForRun, recheckKnowledgeParents, runEntityParents } from '../company/parents-run.ts';
import type { KnowledgeDeps } from '../company/knowledge.ts';
import { setEntityParent, splitEntityFromParent } from '../company/lineage.ts';
import { purgeExpired } from '../jobs/purge.ts';
import { addDeletionRequest } from '../jobs/lifecycle.ts';
import { processDeletionRequest, processOpenDeletionRequests } from '../jobs/dsar.ts';
import { apifyRunCost, loadApifyToken, settlePendingCosts } from '../jobs/settle-cost.ts';
import { assertHumanActor, recordApproval, recordGroupApproval, retryDeadJob, setSwitch, sourceCadenceOf, unpause } from './admin.ts';
import { remainingBudget } from './budget.ts';
import type { SwitchField } from './admin.ts';
import { loadWorkerConfig } from './config.ts';
import type { WorkerConfig } from './config.ts';
import {
  connectorIsApify,
  hasZeroCaps,
  isFreeSource,
  legalBlockOf,
  nonEmptyString,
  parseSourceConfig,
  readSourceConfig,
  readSourceConfigs,
  sourceCapsMicro,
  usdFromMicro,
} from './common.ts';
import { checkGates } from './gates.ts';
import { acquireWorkerLock, beat, newOwnerToken, release } from './lock.ts';
import { notify, notifyConfigRejected } from './notify.ts';
import type { StopFlag } from './service.ts';
import { attachStopSignals, runServiceLoop } from './service.ts';
import { runOnce } from './run.ts';
import { scheduleDay } from './scheduler.ts';
import { runDailyTasks } from './daily.ts';
import { closeIssue, issueCandidates, rankIssueCards } from '../publish/issue.ts';
import { deleteReader } from '../readers/retention.ts';
import { createFakeBriefLlm, writeIssueBrief, writeMissingBriefs } from '../publish/brief.ts';
import type { DailyState } from './daily.ts';
import { syncSources } from './sync.ts';
import { atVnTime, vnDay } from './time.ts';
import { demandAssign } from '../demand/assign.ts';
import { demandMerge, splitCluster } from '../demand/merge.ts';
import { createFakeDemandLlm, createFakeMergeLlm, FAKE_DEMAND_MODEL } from '../demand/fake.ts';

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
  seedTemplateActive(db, loadContentConfig());
  return db;
}

function flag(argv: string[], name: string): boolean {
  return argv.includes(`--${name}`);
}

function option(argv: string[], name: string): string | undefined {
  const inline = argv.find((arg) => arg.startsWith(`--${name}=`));
  if (inline !== undefined) {
    const value = inline.slice(`--${name}=`.length);
    return value === '' ? undefined : value;
  }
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

function usdMoney(micro: number): string {
  return `$${usdFromMicro(micro).toFixed(4)}`;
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
    // Actor Apify (kể cả connector ghép) không đặt trần: cổng cho qua nhưng ngân sách chặn `budget_no_cap`.
    const noCap = connectorIsApify(config) && hasZeroCaps(config);
    const legal = legalBlockOf(config);
    const legacyDaily = legal !== null && nonEmptyString(legal.cadence) === 'Hằng ngày';
    // Cùng luật với scheduleDay: dòng tần suất trên /admin quyết định nếu có.
    const cadenceRow = sourceCadenceOf(db, source.id);
    const isMonday = new Date(Date.parse(`${day}T00:00:00Z`)).getUTCDay() === 1;
    const runsToday = cadenceRow
      ? cadenceRow.cadence === 'daily' || (cadenceRow.cadence === 'weekly' && isMonday)
      : legacyDaily;
    const cadenceReason =
      cadenceRow && !runsToday ? [cadenceRow.cadence === 'off' ? 'cadence_off' : 'cadence_weekly_monday'] : [];
    const wouldSchedule = runsToday && source.id !== 'web_research' && gate.allowed && !noCap;
    if (wouldSchedule) eligible += 1;
    if (!gate.allowed || noCap) blocked += 1;
    const reasons = [...gate.reasons, ...cadenceReason, ...(noCap ? ['budget_no_cap'] : [])];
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

function makeRunner(useFake: boolean): (sourceId: string, options: { maxTotalChargeUsd: number | null }) => Promise<FetchRunnerResult> {
  if (useFake) {
    return async (_sourceId, options) => {
      console.log(
        `[fake-runner] ${_sourceId} maxTotalChargeUsd=${String(options.maxTotalChargeUsd)}`,
      );
      return { records: 10, costMicroUsd: 0 };
    };
  }
  return createScriptFetchRunner({
    repoRoot: REPO_ROOT,
    log: (message) => console.error(message),
  });
}

function makeRecordsRunner(): ReturnType<typeof createRecordsRunner> {
  return createRecordsRunner({
    repoRoot: REPO_ROOT,
    log: (message) => console.error(message),
  });
}

/** Mốc "bây giờ" cho compose-bench: `--as-of`, hoặc lúc lần chạy nguồn kết thúc. */
function benchNow(db: Db, runId: string, asOf: string | null | undefined): Date {
  if (asOf) return new Date(asOf);
  const row = db.prepare('SELECT finished_at, started_at FROM source_run WHERE id = ?').get(runId) as
    | { finished_at: string | null; started_at: string | null }
    | undefined;
  const at = row?.finished_at ?? row?.started_at;
  return at ? new Date(at) : new Date();
}

function dataDir(): string {
  return process.env.RIGHTLY_DATA_DIR && process.env.RIGHTLY_DATA_DIR.length > 0
    ? process.env.RIGHTLY_DATA_DIR
    : join(REPO_ROOT, 'data');
}

/** Runner `select` cho worker: LLM thật theo `cfg.select.model`, báo lỗi kiểu Telegram khô. */function makeSelectRunner(
  db: ReturnType<typeof openPrepared>,
  cfg: WorkerConfig,
): ReturnType<typeof createSelectRunner> {
  const inner = makeBaseSelectRunner(db, cfg);
  // Sau mỗi lượt chọn: gộp sản phẩm về công ty mẹ (luật tên, câu nguồn, hiểu biết + web).
  // Lỗi ở bước này không làm hỏng việc chọn tin.
  return async (runDb, input) => {
    const result = await inner(runDb, input);
    if (input.runId) await afterSelectParents(runDb, input.runId);
    return result;
  };
}

async function afterSelectParents(db: ReturnType<typeof openPrepared>, runId: string): Promise<void> {
  try {
    const report = await parentPassForRun(db, runId, {
      now: new Date(),
      configRoot: join(REPO_ROOT, 'config', 'sources'),
      knowledge: makeKnowledgeDeps(false, (message) => console.error(message)),
    });
    for (const row of report.merged) {
      console.error(`[entity] ${row.product} → ${row.parent} (${row.rule})`);
    }
  } catch (error) {
    console.error(`[entity] lỗi gộp công ty mẹ sau lượt ${runId}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function makeBaseSelectRunner(
  db: ReturnType<typeof openPrepared>,
  cfg: WorkerConfig,
): ReturnType<typeof createSelectRunner> {
  return createSelectRunner({
    llm: createFptLlm(cfg.select.model),
    select: cfg.select,
    log: (message) => console.error(message),
    notify: (event) => {
      try {
        notify(
          db,
          cfg,
          {
            kind: 'select_failed',
            dedupeKey: `select_failed:${event.sourceId}:${vnDay(new Date(), cfg.timezone)}`,
            // Không chép thông điệp lỗi vào Telegram: có thể lẫn email/số từ dịch vụ.
            text: `Nguồn ${event.sourceId}: chọn tin lỗi, không có đề xuất cho lô hỏng`,
          },
          new Date(),
        );
      } catch (error) {
        console.error(
          `[select] không gửi được thông báo select_failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    },
  });
}

/**
 * Runner đăng tự động sau `select` (Agentic first, kien-truc/07 §0): vai Viết
 * và vai Auditor thật theo `config/ai-providers.json`, cùng cấu hình compose.
 */
function makePublishRunner(cfg: WorkerConfig): ReturnType<typeof createPublishRunner> {
  return createPublishRunner({
    llm: createRoleLlm('writer'),
    auditorLlm: createRoleLlm('auditor'),
    auditorModel: roleSpec('auditor').model,
    modelVersion: roleSpec('writer').model,
    compose: cfg.compose,
    section: 'item',
    log: (message) => console.error(message),
  });
}

/** Chốt chi phí còn `pending` từ Apify; thiếu token thì để vòng sau thử lại. */
async function settleCosts(
  db: ReturnType<typeof openPrepared>,
  cfg: WorkerConfig,
  now: Date,
): Promise<void> {
  try {
    // Cùng chỗ đọc token với các script nguồn: biến môi trường trước, rồi
    // ~/.config/rightly/apify.env. Token không bao giờ được in ra log.
    const token = loadApifyToken();
    const result = await settlePendingCosts(db, {
      now,
      providerAvailable: token !== null,
      getRunCost: apifyRunCost(fetch, token ?? undefined),
      notify: (input) => notify(db, cfg, input, now),
      log: (message) => console.error(message),
    });
    if (result.checked > 0 || result.unknownSettled > 0) {
      console.error(
        `[settle-cost] xét ${result.checked} lần chạy: chốt ${result.settled}, ` +
          `còn chờ ${result.stillPending}, chốt mù ${result.unknownSettled}`,
      );
    }
  } catch (error) {
    console.error(
      `[settle-cost] lỗi: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/**
 * Sau bước `records` của MỘT nguồn: gom bản ghi nhu cầu mới vào cụm rồi gộp
 * cụm trùng nghĩa. Tự động hoàn toàn, không hàng chờ duyệt. Lỗi ở đây KHÔNG làm
 * hỏng việc `records` hay việc khác — chỉ in ra log.
 */
async function afterRecordsDemand(
  db: ReturnType<typeof openPrepared>,
  cfg: WorkerConfig,
  sourceId: string,
): Promise<void> {
  try {
    const model = roleSpec('writer').model;
    const log = (message: string): void => console.error(message);
    const assigned = await demandAssign(db, {
      llm: createRoleLlm('writer'),
      now: new Date(),
      sourceId,
      config: cfg.demand,
      model,
      log,
    });
    if (assigned.signals === 0) return;
    await demandMerge(db, {
      llm: createRoleLlm('writer'),
      now: new Date(),
      config: cfg.demand,
      model,
      apply: true,
      actor: 'worker',
      log,
    });
  } catch (error) {
    console.error(
      `[demand] lỗi sau records nguồn ${sourceId}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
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
    runDailyTasks(db, cfg, new Date(), {}, (message) => console.log(message), {
      dataDir: dataDir(),
    });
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
        recordsRunner: makeRecordsRunner(),
        afterRecords: (runDb, sourceId) => afterRecordsDemand(runDb, cfg, sourceId),
        selectRunner: makeSelectRunner(db, cfg),
        publishRunner: makePublishRunner(cfg),
        clock: () => new Date(),
        workerId,
        ownerToken,
        shouldStop: () => stop.requested,
      },
      new Date(),
    );
    await writeBriefs(db, (message) => console.log(message));
    if (result.runs.length === 0) console.log('Không có việc nào đến hạn.');
    else console.log(`Đã xử lý ${result.runs.length} việc.`);
    await settleCosts(db, cfg, new Date());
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
  let lastSettleAt = 0;
  const dailyState: DailyState = {};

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
          // Chốt số 07:45 và xoá dữ liệu quá hạn (B1c, purge nguồn Xám).
          runDailyTasks(db, cfg, at, dailyState, (message) => console.log(message), {
            dataDir: dataDir(),
          });
        },
        run: async (at) => {
          await runOnce(
            db,
            cfg,
            {
              fetchRunner: makeRunner(flag(argv, 'fake-runner')),
              recordsRunner: makeRecordsRunner(),
              afterRecords: (runDb, sourceId) => afterRecordsDemand(runDb, cfg, sourceId),
              selectRunner: makeSelectRunner(db, cfg),
              publishRunner: makePublishRunner(cfg),
              clock: () => new Date(),
              workerId,
              ownerToken,
              shouldStop: () => stop.requested,
            },
            at,
          );
          // Câu mở cho số vừa chốt (vai Publisher); lỗi không làm hỏng vòng chạy.
          await writeBriefs(db, (message) => console.log(message));
          // settle-cost mỗi giờ một lần, sau khi đã chạy việc đến hạn.
          if (at.getTime() - lastSettleAt >= 60 * 60 * 1000) {
            lastSettleAt = at.getTime();
            await settleCosts(db, cfg, at);
          }
        },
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

/**
 * `worker approve --group <nhóm> --by <tên> --cadence <nhịp>`: ghi duyệt cho MỌI
 * nguồn trong nhóm, mỗi nguồn một dòng `source_approval` + `audit_log` theo
 * `legal_hash` hiện tại. Người duyệt và người đọc là `--by`; thời điểm là lúc
 * chạy; nhịp lấy từ `--cadence`. Vẫn qua `assertHumanActor`: agent bị từ chối.
 */
function commandApproveGroup(argv: string[], group: string): void {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    const by = requireOption(argv, 'by');
    const cadence = requireOption(argv, 'cadence');
    // Kiểm người thật TRƯỚC khi ghi bất cứ dòng nào (điều #8).
    assertHumanActor(by, cfg.humans);

    const at = new Date();
    syncSources(db, sourcesDir, at);
    const { configs } = readSourceConfigs(sourcesDir);
    const members = configs
      .filter((config) => config.spec.group === group)
      .map((config) => config.id)
      .sort((a, b) => a.localeCompare(b));
    if (members.length === 0) throw new Error(`Nhóm "${group}" không có nguồn nào trong config/sources`);

    const result = recordGroupApproval(db, group, members, { by, cadence }, at, cfg);
    for (const { sourceId, legalHash } of result.approved) {
      console.log(`Đã ghi duyệt ${sourceId} (nhóm ${group}) cho legal_hash ${legalHash}`);
    }
    const approvedIds = result.approved.map((entry) => entry.sourceId);
    console.log(`Đã duyệt ${result.approved.length} nguồn nhóm ${group}: ${approvedIds.join(', ')}`);
    // Ghi duyệt vào DB chưa đủ: bản khai phải có ô người và tần suất khớp. Nói rõ
    // nguồn nào vẫn bị chặn để không ai tưởng nhóm đã chạy được.
    for (const sourceId of approvedIds) {
      const gate = checkGates(db, sourceId, cfg, at, 'schedule');
      const legalReasons = gate.reasons.filter((reason) =>
        ['legal_missing', 'legal_hash_mismatch', 'cadence_not_daily', 'approver_not_human'].includes(reason),
      );
      if (legalReasons.length > 0) {
        console.log(`  ! ${sourceId} vẫn bị chặn: ${legalReasons.join(', ')} (điền ô người trong config/sources/${sourceId}.json, tần suất "Hằng ngày")`);
      }
    }
  } finally {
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

function commandRetry(argv: string[], workerArg: string): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const jobId = Number(workerArg);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    throw new Error(`Mã việc không hợp lệ: ${workerArg}`);
  }
  const db = openPrepared(dbPath);
  try {
    const result = retryDeadJob(db, jobId, requireOption(argv, 'by'), new Date(), cfg);
    console.log(
      `Đã đưa việc ${result.jobId} về hàng (nguồn ${result.sourceId ?? '?'}); ` +
        `lý do trước: ${result.previousReason ?? '—'}`,
    );
  } finally {
    db.close();
  }
}

function commandImportData(argv: string[]): void {
  const { dbPath, configPath, sourcesDir } = paths();
  // Đọc cấu hình để từ chối file hỏng trước khi ghi DB (cùng quy tắc với worker).
  loadWorkerConfig(configPath);
  const dataDir =
    process.env.RIGHTLY_DATA_DIR && process.env.RIGHTLY_DATA_DIR.length > 0
      ? process.env.RIGHTLY_DATA_DIR
      : join(REPO_ROOT, 'data');
  const dry = flag(argv, 'dry');
  const sourceArg = option(argv, 'source');
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const summaries = importDataDir(db, {
      dataDir,
      sourceId: sourceArg ?? undefined,
      dry,
      log: (message) => console.log(message),
    });

    console.log(
      `${pad('nguồn', 12)}${pad('chạy', 6)}${pad('đủ tệp', 8)}` +
        `${pad('bản ghi tệp/ghi', 22)}${pad('sự kiện tệp/ghi', 22)}` +
        `${pad('cách ly', 9)}${pad('chi phí', 10)}${pad('trong DB: bản ghi/sự kiện', 26)}`,
    );
    // Số trong DB sau khi gộp trùng (cùng sự kiện ở nhiều lần chạy chỉ là một dòng) và
    // chi phí cộng MỌI lần chạy từ cost_event — đây là số đúng để đối chiếu.
    const dbCount = db.prepare(
      `SELECT (SELECT count(*) FROM source_record WHERE source_id = @s AND is_latest = 1) AS records,
              (SELECT count(*) FROM event WHERE source_id = @s) AS events,
              (SELECT COALESCE(sum(amount_micro_usd), 0) FROM cost_event WHERE source_id = @s) AS cost`,
    );
    let mismatch = 0;
    let failed = 0;
    let recordsFiles = 0;
    let recordsWritten = 0;
    let eventsFiles = 0;
    let eventsWritten = 0;
    let quarantine = 0;
    let costMicroUsd = 0;
    for (const summary of summaries) {
      const ok =
        summary.errors.length === 0 &&
        summary.recordsFiles === summary.recordsWritten &&
        summary.eventsFiles === summary.eventsWritten;
      if (!ok) mismatch += 1;
      if (summary.errors.length > 0) failed += 1;
      recordsFiles += summary.recordsFiles;
      recordsWritten += summary.recordsWritten;
      eventsFiles += summary.eventsFiles;
      eventsWritten += summary.eventsWritten;
      quarantine += summary.quarantine;
      const inDb = dry ? { records: 0, events: 0, cost: summary.costMicroUsd } : (dbCount.get({ s: summary.sourceId }) as { records: number; events: number; cost: number });
      costMicroUsd += inDb.cost;
      console.log(
        `${pad(summary.sourceId, 12)}${pad(String(summary.runs), 6)}` +
          `${pad(String(summary.runsWithFiles), 8)}` +
          `${pad(`${summary.recordsFiles}/${summary.recordsWritten}`, 22)}` +
          `${pad(`${summary.eventsFiles}/${summary.eventsWritten}`, 22)}` +
          `${pad(String(summary.quarantine), 9)}` +
          `${pad(usdMoney(inDb.cost), 10)}` +
          `${pad(dry ? '—' : `${inDb.records}/${inDb.events}`, 26)}` +
          `${summary.errors.length > 0 ? '  ← LỖI' : ok ? '' : '  ← LỆCH'}`,
      );
      for (const message of summary.errors) console.log(`  ${summary.sourceId}: ${message}`);
    }
    console.log(
      `${pad('TỔNG', 12)}${pad(String(summaries.reduce((n, s) => n + s.runs, 0)), 6)}` +
        `${pad(String(summaries.reduce((n, s) => n + s.runsWithFiles, 0)), 8)}` +
        `${pad(`${recordsFiles}/${recordsWritten}`, 22)}` +
        `${pad(`${eventsFiles}/${eventsWritten}`, 22)}` +
        `${pad(String(quarantine), 9)}${pad(usdMoney(costMicroUsd), 10)}`,
    );

    if (dry) {
      console.log('Chế độ khô: chỉ đếm tệp, không ghi DB.');
      return;
    }
    if (failed > 0) {
      throw new Error(`Nhập lại lỗi ${failed} nguồn; xem dòng ← LỖI ở trên`);
    }
    if (recordsFiles !== recordsWritten || eventsFiles !== eventsWritten) {
      throw new Error(
        `Nhập lại lệch: bản ghi ${recordsFiles}/${recordsWritten}, sự kiện ${eventsFiles}/${eventsWritten}`,
      );
    }
    console.log(
      `✔ Nhập lại khớp tệp JSON: ${recordsWritten} bản ghi, ${eventsWritten} sự kiện, ` +
        `${mismatch} nguồn lệch.`,
    );
  } finally {
    db.close();
  }
}

function commandPurge(argv: string[]): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const dry = flag(argv, 'dry');
  const daysArg = argv.find((arg) => arg.startsWith('--days='))?.slice('--days='.length);
  const days = daysArg === undefined ? cfg.purge.days : Number(daysArg);
  if (!Number.isInteger(days) || days < 0) {
    throw new Error(`--days phải là số nguyên >= 0, nhận ${String(daysArg)}`);
  }
  const deleteFiles = cfg.purge.deleteFiles || flag(argv, 'delete-files');
  const dataDir =
    process.env.RIGHTLY_DATA_DIR && process.env.RIGHTLY_DATA_DIR.length > 0
      ? process.env.RIGHTLY_DATA_DIR
      : join(REPO_ROOT, 'data');
  const db = openPrepared(dbPath);
  try {
    const result = purgeExpired(db, {
      days,
      deleteFiles,
      dataDir,
      dry,
      log: (message) => console.log(message),
    });
    console.log(
      `[purge]${dry ? ' (khô)' : ''} quá ${days} ngày: ${result.records} bản ghi, ` +
        `${result.envelopes} phong bì, ${result.events} sự kiện, ${result.cards} thẻ, ` +
        `${result.files.length} tệp`,
    );
  } finally {
    db.close();
  }
}

function commandDsar(argv: string[]): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const dry = flag(argv, 'dry');
  const url = option(argv, 'url');
  const author = option(argv, 'author');
  const dataDir =
    process.env.RIGHTLY_DATA_DIR && process.env.RIGHTLY_DATA_DIR.length > 0
      ? process.env.RIGHTLY_DATA_DIR
      : join(REPO_ROOT, 'data');
  const db = openPrepared(dbPath);
  try {
    // Ghi yêu cầu mới: cần người thật trong `humans`; chỉ giữ băm + tham chiếu
    // tạm để tìm bản ghi, xoá tham chiếu khi hoàn tất.
    if (url !== undefined || author !== undefined) {
      const by = assertHumanActor(option(argv, 'by') ?? '', cfg.humans);
      if (dry) {
        console.log(`[dsar] (khô) sẽ ghi yêu cầu ${url !== undefined ? 'theo link' : 'theo tác giả'}`);
        return;
      }
      const created = addDeletionRequest(db, { url, author, by, now: new Date() });
      console.log(`[dsar] đã ghi yêu cầu ${created.id}, hạn ${created.dueAt}`);
      return;
    }

    const requestId = argv[1] && !argv[1].startsWith('--') ? argv[1] : undefined;
    if (requestId) {
      const result = processDeletionRequest(db, requestId, {
        dry,
        dataDir,
        now: new Date(),
        log: (message) => console.log(message),
      });
      console.log(
        `[dsar]${dry ? ' (khô)' : ''} ${result.requestId}: ${result.status} — ` +
          `${result.records} bản ghi, ${result.envelopes} phong bì, ${result.events} sự kiện, ` +
          `${result.cards} thẻ, ${result.files} tệp` +
          `${result.reason ? ` (${result.reason})` : ''}`,
      );
      return;
    }
    const results = processOpenDeletionRequests(db, {
      dry,
      dataDir,
      now: new Date(),
      log: (message) => console.log(message),
    });
    console.log(`[dsar]${dry ? ' (khô)' : ''} xử lý ${results.length} yêu cầu.`);
  } finally {
    db.close();
  }
}

function latestRunInDb(db: ReturnType<typeof openPrepared>, sourceId: string): string | null {
  const row = db
    .prepare('SELECT id FROM source_run WHERE source_id = ? ORDER BY started_at DESC LIMIT 1')
    .get(sourceId) as { id: string } | undefined;
  return row?.id ?? null;
}

function percent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

/** `worker select --source <id> [--run <id>] [--dry]` */
async function commandSelect(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const sourceId = requireOption(argv, 'source');
    if (flag(argv, 'retry-quarantined')) {
      const retried = retryQuarantined(db, { sourceId, runId: option(argv, 'run') ?? null });
      console.log(
        `[retry-quarantined] ${sourceId}: xoá ${retried.deleted} đề xuất cách ly lỗi hệ thống` +
          `${retried.reasons.length > 0 ? ` (${retried.reasons.join(', ')})` : ''}; ` +
          `giữ ${retried.keptContent} đề xuất cách ly nội dung`,
      );
    }
    const runId =
      option(argv, 'run') ?? readLatestRunId(dataDir(), sourceId) ?? latestRunInDb(db, sourceId);
    if (!runId) {
      throw new Error(`Nguồn ${sourceId}: chưa biết mã lần chạy — chạy worker import-data trước`);
    }
    const records = loadRunRecords(db, sourceId, runId);
    if (records.length === 0) {
      throw new Error(
        `Nguồn ${sourceId}/${runId}: chưa có bản ghi trong DB — chạy worker import-data trước`,
      );
    }
    const common = {
      packId: 'tu-van-ai',
      select: cfg.select,
      compose: cfg.compose,
      now: new Date(),
    };

    if (flag(argv, 'dry')) {
      const preview = await selectRecords(
        db,
        { sourceId, runId, records },
        {
          ...common,
          llm: async () => ({ text: '', tokensIn: 0, tokensOut: 0 }),
          dryRun: true,
        },
      );
      if (preview.stoppedReason === 'feed_off') {
        throw new Error(`Nguồn ${sourceId}: khai "feed": false, không chọn tin lên thẻ`);
      }
      if (!preview.firstPrompt) throw new Error(`Nguồn ${sourceId}: không có bản ghi để dựng prompt`);
      console.log(preview.firstPrompt);
      console.log(
        `\n[select --dry] nguồn ${sourceId} · lần chạy ${runId} · ` +
          `${preview.recordsConsidered}/${preview.recordsInRun} bản ghi (bỏ ${preview.skippedRecords}) · ` +
          `${preview.batches} lô · prompt_version ${preview.promptVersion} · model ${preview.modelVersion} · ` +
          'KHÔNG gọi LLM.',
      );
      return;
    }

    const result = await selectRecords(
      db,
      { sourceId, runId, records },
      { ...common, llm: createFptLlm(cfg.select.model) },
    );
    console.log(
      `Nguồn ${sourceId}/${runId}: ${result.recordsConsidered} bản ghi, ${result.batches} lô · ` +
        `${result.selected.length} đề xuất, ${result.quarantined.length} cách ly · ` +
        `${result.tokensIn + result.tokensOut} token · prompt_version ${result.promptVersion}`,
    );
    let index = 0;
    for (const proposal of result.selected) {
      index += 1;
      console.log(
        `  thẻ ${index}: ${proposal.recordIds.join(', ')} · ${proposal.entityName} · ${proposal.lane}` +
          (proposal.tags.length > 0 ? ` · ${proposal.tags.join(' ')}` : ''),
      );
    }
    for (const card of result.quarantined) {
      console.log(`  cách ly: ${card.reason}${card.entityName ? ` · ${card.entityName}` : ''}`);
    }
    if (result.stoppedReason) console.log(`  dừng sớm: ${result.stoppedReason}`);
  } finally {
    db.close();
  }
}

/** `worker select-bench [--sources a,b] [--fake]` */
async function commandSelectBench(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const selectionDir = join(REPO_ROOT, 'config', 'selection');
    const wanted = option(argv, 'sources')
      ?.split(',')
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
    const selections: SelectionFile[] = [];
    for (const file of readdirSync(selectionDir)
      .filter((name) => name.endsWith('.json'))
      .sort((a, b) => a.localeCompare(b))) {
      const parsed = JSON.parse(readFileSync(join(selectionDir, file), 'utf8')) as SelectionFile;
      if (wanted && wanted.length > 0 && !wanted.includes(parsed.source)) continue;
      // reddit.json có `topics`, không có `entries`: không so thẻ được.
      if (!Array.isArray(parsed.entries) || parsed.entries.length === 0) continue;
      selections.push(parsed);
    }
    if (selections.length === 0) throw new Error('Không có tệp lựa chọn tay nào để đo');

    const fake = flag(argv, 'fake');
    if (!fake) {
      console.error('[select-bench] KHÔNG có --fake: sẽ gọi LLM thật theo cfg.select.model');
    }
    const report = await runBench(db, {
      selections,
      llm: fake ? createFakeLlm() : createFptLlm(cfg.select.model),
      select: cfg.select,
      compose: cfg.compose,
      now: new Date(),
      modelVersion: fake ? FAKE_MODEL_VERSION : cfg.select.model,
      ensureImported: (sourceId) => {
        importDataDir(db, {
          dataDir: dataDir(),
          sourceId,
          now: new Date(),
          log: (message) => console.log(message),
        });
      },
      log: (message) => console.error(message),
    });

    console.log(
      `${pad('nguồn', 12)}${pad('|H|', 5)}${pad('|L|', 5)}${pad('∩', 5)}` +
        `${pad('recall', 9)}${pad('falsePub', 10)}${pad('entity', 9)}` +
        `${pad('cách ly', 9)}${pad('token', 10)}kết quả`,
    );
    for (const row of report.rows) {
      if (row.skipped) {
        console.log(`${pad(row.sourceId, 12)}bỏ khỏi bộ đo: ${row.skipped}`);
        continue;
      }
      const verdict = row.error
        ? `LỖI ${row.error}`
        : row.recall >= report.thresholds.minRecall &&
            row.falsePublish <= report.thresholds.maxFalsePublish
          ? 'PASS'
          : 'FAIL';
      console.log(
        `${pad(row.sourceId, 12)}${pad(String(row.human), 5)}${pad(String(row.llm), 5)}` +
          `${pad(String(row.intersection), 5)}${pad(percent(row.recall), 9)}` +
          `${pad(percent(row.falsePublish), 10)}` +
          `${pad(row.entityAgreement === null ? '—' : percent(row.entityAgreement), 9)}` +
          `${pad(String(row.quarantined), 9)}` +
          `${pad(String(row.tokensIn + row.tokensOut), 10)}${verdict}`,
      );
      const reasons = Object.entries(row.quarantineReasons);
      if (reasons.length > 0) {
        console.log(`  └ cách ly: ${reasons.map(([reason, n]) => `${reason}×${n}`).join(', ')}`);
      }
    }
    const t = report.totals;
    console.log(
      `${pad('TỔNG', 12)}${pad(String(t.human), 5)}${pad(String(t.llm), 5)}` +
        `${pad(String(t.intersection), 5)}${pad(percent(t.recall), 9)}` +
        `${pad(percent(t.falsePublish), 10)}` +
        `${pad(t.entityAgreement === null ? '—' : percent(t.entityAgreement), 9)}` +
        `${pad(String(t.quarantined), 9)}${pad(String(t.tokensIn + t.tokensOut), 10)}` +
        `${t.pass ? 'PASS' : 'FAIL'}`,
    );
    console.log(
      `Ngưỡng: recall ≥ ${percent(report.thresholds.minRecall)}, ` +
        `falsePublish ≤ ${percent(report.thresholds.maxFalsePublish)}` +
        (fake ? ' · LLM giả (không gọi mạng)' : '') +
        (t.errors > 0 ? ` · ${t.errors} nguồn lỗi` : ''),
    );

    const outDir = join(APP_ROOT, '.data');
    mkdirSync(outDir, { recursive: true });
    const stamp = report.generatedAt.replace(/[:.]/g, '-');
    const outPath = join(outDir, `select-bench-${stamp}.json`);
    writeFileSync(outPath, JSON.stringify({ fake, ...report }, null, 2));
    console.log(`Báo cáo: ${outPath}`);
  } finally {
    db.close();
  }
}

function positiveIntOption(argv: string[], name: string, fallback: number): number {
  const raw = option(argv, name);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`--${name} phải là số nguyên > 0, nhận ${raw}`);
  }
  return value;
}

/** `worker compose [--source s] [--limit n] [--proposal id] [--template id] [--dry]` */
async function commandCompose(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const sourceId = option(argv, 'source');
    const limit = positiveIntOption(argv, 'limit', 20);
    const templateId = option(argv, 'template');
    const proposalArg = option(argv, 'proposal');
    const cardArg = option(argv, 'card');
    const cardId = cardArg === undefined ? null : Number(cardArg);
    if (cardArg !== undefined && (!Number.isInteger(cardId) || (cardId as number) <= 0)) {
      throw new Error(`--card phải là số nguyên > 0, nhận ${cardArg}`);
    }
    const sectionOption = option(argv, 'section');
    if (sectionOption !== undefined && sectionOption !== 'lead' && sectionOption !== 'item') {
      throw new Error('--section chỉ nhận lead hoặc item');
    }
    const section = sectionOption === 'lead' ? 'lead' : 'item';

    const single = proposalArg ? loadProposal(db, Number(proposalArg)) : null;
    const proposals = single ? [single] : proposalArg ? [] : listComposeCandidates(db, { sourceId, limit });
    if (proposalArg && proposals.length === 0) {
      throw new Error(`Không có đề xuất id ${proposalArg}`);
    }
    if (proposals.length === 0) {
      console.log('[compose] không có đề xuất nào đang chờ viết');
      return;
    }

    const dry = flag(argv, 'dry');
    const fake = flag(argv, 'fake');
    const llm = dry
      ? async () => ({ text: '', tokensIn: 0, tokensOut: 0 })
      : fake
        ? createFakeComposeLlm()
        : createRoleLlm('writer');
    const auditorLlm = dry
      ? async () => ({ text: '', tokensIn: 0, tokensOut: 0 })
      : fake
        ? createFakeComposeLlm()
        : createRoleLlm('auditor');
    const modelVersion = fake ? FAKE_COMPOSE_MODEL : roleSpec('writer').model;
    const auditorModel = fake ? FAKE_COMPOSE_MODEL : roleSpec('auditor').model;
    if (!dry && !fake) {
      console.error(
        `[compose] KHÔNG có --fake: vai Viết ${modelVersion}, vai Auditor ${auditorModel} (LLM thật)`,
      );
    }

    let ready = 0;
    let deferred = 0;
    for (const proposal of proposals) {
      const records = loadProposalRecords(db, proposal);
      const result = await composeCard(db, proposal, {
        llm,
        auditorLlm,
        auditorModel,
        contentMode: 'llm',
        now: new Date(),
        compose: cfg.compose,
        modelVersion,
        templateId,
        section,
        cardId,
        dryRun: dry,
        records,
        log: (message) => console.error(message),
      });
      if (dry) {
        console.log(result.status === 'deferred' && result.prompt ? result.prompt : '(không có prompt)');
        console.log(
          `\n[compose --dry] đề xuất ${proposal.id ?? '—'} · template ${result.templateId ?? '—'}@` +
            `${result.templateVersion ?? '—'} · KHÔNG gọi LLM.`,
        );
        return;
      }
      if (result.status === 'published-ready') {
        ready += 1;
        console.log(
          `  đề xuất ${proposal.id}: ĐẠT · ${result.text.templateId}@${result.text.templateVersion} · ` +
            `${result.tokensIn + result.tokensOut} token`,
        );
        console.log(`    ${result.text.tieuDe}`);
        console.log(`    ${result.text.tomTat}`);
        console.log(`    ${result.text.nhanDinh}`);
        if (cardId !== null) {
          applyComposedText(db, cardId, result);
          console.log(`    đã ghi chữ vào thẻ ${cardId} (text_origin=llm)`);
          break;
        }
      } else {
        deferred += 1;
        console.log(
          `  đề xuất ${proposal.id}: HOÃN (${result.reason}) · ${result.issues
            .map((issue) => issue.message)
            .join('; ')}`,
        );
      }
    }
    console.log(`[compose] ${ready} đạt · ${deferred} hoãn · ${proposals.length} đề xuất`);
  } finally {
    db.close();
  }
}

/**
 * `worker roles ping [writer editor auditor publisher manager]` — gọi thử ĐÚNG
 * MỘT lần mỗi vai để chắc model + params sống. Trả rỗng là lỗi hạ tầng (F4).
 */
async function commandRolesPing(argv: string[]): Promise<void> {
  const known = ['writer', 'editor', 'auditor', 'publisher', 'manager'] as const;
  const wanted = argv
    .slice(2)
    .filter((item) => !item.startsWith('-'))
    .filter((item) => (known as readonly string[]).includes(item));
  const roles = wanted.length > 0 ? (wanted as (typeof known)[number][]) : [...known];
  let failed = 0;
  for (const role of roles) {
    const spec = roleSpec(role);
    try {
      const startedAt = Date.now();
      const result = await pingRole(role);
      console.log(
        `✓ ${role}  ${spec.provider}/${result.model}  ${Date.now() - startedAt}ms  → ${result.text.slice(0, 40)}`,
      );
    } catch (error) {
      failed += 1;
      console.error(
        `✖ ${role}  ${spec.provider}/${spec.model}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  if (failed > 0) process.exitCode = 1;
}

/**
 * `worker verify-bench` — bộ ca kiểm MÁY (không LLM) cho bộ kiểm nền B1d2.
 * In tỷ lệ bắt câu sai và tỷ lệ cho qua câu đúng theo từng nhóm.
 */
/** Tổng kết verify-bench để đưa vào kiểm sửa template (phải giữ 100%). */
function verifyBenchTotals(): VerifyBenchResult {
  const fixtures = loadVerifyFixtures(join(REPO_ROOT, 'config', 'content', 'verify_bench.json'));
  const stats = runVerifyBench(fixtures, loadContentConfig().genericNames);
  const total: VerifyBenchResult = { badCaught: 0, bad: 0, goodPassed: 0, good: 0 };
  for (const row of stats) {
    total.badCaught += row.badCaught;
    total.bad += row.bad;
    total.goodPassed += row.goodPassed;
    total.good += row.good;
  }
  return total;
}

/**
 * `worker template check|activate [--file <path>] [--at <ISO>] [--freeze HH:MM-HH:MM]`
 * — kiểm một lần sửa template trước khi kích hoạt (07 §0.5 mục 9): schema,
 * khoá gắn nguồn, cụm làm lỏng luật, cửa sổ đóng băng, verify-bench 100%,
 * version tăng; ghi diff prompt thành artifact.
 */
function commandTemplate(argv: string[]): void {
  const action = argv[1];
  if (action !== 'check' && action !== 'activate') {
    throw new Error('Dùng: worker template check|activate [--file <path>] [--at <ISO>] [--freeze HH:MM-HH:MM]');
  }
  const filePath = option(argv, 'file') ?? join(REPO_ROOT, 'config', 'content', 'template.json');
  const atRaw = option(argv, 'at');
  const at = atRaw ? new Date(atRaw) : new Date();
  if (Number.isNaN(at.getTime())) throw new Error(`--at không phải mốc thời gian: ${atRaw ?? ''}`);
  const freezeWindows: FreezeWindow[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] !== '--freeze') continue;
    const value = argv[index + 1] ?? '';
    const [start, end] = value.split('-');
    if (!start || !end) throw new Error(`--freeze phải dạng HH:MM-HH:MM: ${value}`);
    freezeWindows.push({ start, end });
  }

  const previous = loadContentConfig().templateFile;
  const nextRaw = JSON.parse(readFileSync(filePath, 'utf8')) as unknown;
  const report = validateTemplateEdit({
    previous,
    nextRaw,
    at,
    freezeWindows,
    verifyBench: verifyBenchTotals(),
  });

  for (const warning of report.warnings) console.error(`! ${warning}`);
  for (const error of report.errors) console.error(`✖ ${error}`);
  if (!report.ok) {
    console.error('✖ không kích hoạt: bản sửa chưa đạt kiểm');
    process.exitCode = 1;
    return;
  }

  const diffsDir = join(REPO_ROOT, 'config', 'content', 'diffs');
  const nextFile = parseTemplateFile(nextRaw);
  const diffPath = writePromptDiffArtifact(report, diffsDir, nextFile, at);
  console.log(`✓ bản sửa đạt kiểm; diff: ${diffPath}`);
  if (action === 'activate') {
    const activated = activateTemplate();
    console.log(`✓ kích hoạt ${activated.id}@v${activated.version} hash ${activated.hash}`);
    console.log(`  bản chụp: ${activated.snapshot}`);
  }
}

function commandVerifyBench(): void {
  const fixtures = loadVerifyFixtures(join(REPO_ROOT, 'config', 'content', 'verify_bench.json'));
  const files = loadContentConfig();
  const stats = runVerifyBench(fixtures, files.genericNames);
  let bad = 0;
  let badCaught = 0;
  let good = 0;
  let goodPassed = 0;
  console.log('nhóm                 kiểm                  bắt/ sai   qua/ đúng');
  for (const row of stats) {
    bad += row.bad;
    badCaught += row.badCaught;
    good += row.good;
    goodPassed += row.goodPassed;
    const recall = row.bad === 0 ? '—' : percent(row.badCaught / row.bad);
    const pass = row.good === 0 ? '—' : percent(row.goodPassed / row.good);
    console.log(
      `${pad(row.category, 21)}${pad(row.check, 18)}` +
        `${pad(`${row.badCaught}/${row.bad}`, 11)}${pad(`${row.goodPassed}/${row.good}`, 10)}` +
        `  recall ${recall} · qua ${pass}`,
    );
  }
  console.log(
    `Tổng: bắt ${badCaught}/${bad} câu sai (${bad === 0 ? '—' : percent(badCaught / bad)}) · ` +
      `cho qua ${goodPassed}/${good} câu đúng (${good === 0 ? '—' : percent(goodPassed / good)})`,
  );
  if (badCaught !== bad || goodPassed !== good) {
    process.exitCode = 1;
    console.log('✖ bộ kiểm máy chưa đạt 100% ở mọi nhóm');
  } else {
    console.log('✓ bộ kiểm máy bắt 100% câu sai và cho qua 100% câu đúng');
  }
}

/** `worker compose-bench [--fake] [--limit n] [--set tune|holdout|all]` trên tin người đã chọn */
async function commandComposeBench(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const selectionDir = join(REPO_ROOT, 'config', 'selection');
    const limit = positiveIntOption(argv, 'limit', 20);
    const fake = flag(argv, 'fake');
    const set = parseBenchSet(option(argv, 'set'));
    // `--out <file.jsonl>`: ghi chữ từng thẻ (đạt hay hoãn) để so hai phiên bản template (E10-S6).
    const outPath = option(argv, 'out');
    const outRows: string[] = [];
    const llm = fake ? createFakeComposeLlm() : createRoleLlm('writer');
    const auditorLlm = fake ? createFakeComposeLlm() : createRoleLlm('auditor');
    // Tuổi tin trong bộ đo tính theo lúc chụp dữ liệu, không theo hôm nay. `--as-of <ISO>` để ghi đè.
    const asOf = option(argv, 'as-of');
    const modelVersion = fake ? FAKE_COMPOSE_MODEL : roleSpec('writer').model;
    const auditorModel = fake ? FAKE_COMPOSE_MODEL : roleSpec('auditor').model;
    if (!fake) console.error('[compose-bench] KHÔNG có --fake: sẽ gọi LLM thật');

    const perCheck = new Map<string, { pass: number; fail: number }>();
    const reasons = new Map<string, number>();
    let cards = 0;
    let full = 0;
    let deferredCards = 0;
    let tokens = 0;

    const selections = readdirSync(selectionDir)
      .filter((name) => name.endsWith('.json'))
      .sort((a, b) => a.localeCompare(b))
      .map((file) => JSON.parse(readFileSync(join(selectionDir, file), 'utf8')) as SelectionFile);
    const setCounts = countSelectionSets(selections);
    console.log(
      `[compose-bench] bộ ${set}: tune ${setCounts.tune} · holdout ${setCounts.holdout} · all ${setCounts.all}`,
    );

    for (const selection of selections) {
      if (cards >= limit) break;
      if (!Array.isArray(selection.entries) || selection.entries.length === 0) continue;

      let records = loadRunRecords(db, selection.source, selection.run);
      if (records.length === 0) {
        importDataDir(db, {
          dataDir: dataDir(),
          sourceId: selection.source,
          now: new Date(),
          log: (message) => console.log(message),
        });
        records = loadRunRecords(db, selection.source, selection.run);
      }
      if (records.length === 0) continue;
      const byId = new Map(records.map((record) => [record.recordId, record]));

      for (const entry of selection.entries) {
        if (cards >= limit) break;
        if (!selectionEntryInSet(selection, entry, set)) continue;
        const externalIds = entry.ids.map(String);
        const idMap = recordIdsByExternal(db, selection.source, selection.run, externalIds);
        const recordIds = [...new Set(externalIds.flatMap((id) => idMap.get(id) ?? []))];
        if (recordIds.length === 0) continue;
        const entryRecords = recordIds
          .map((id) => byId.get(id))
          .filter((record): record is NonNullable<typeof record> => record !== undefined);
        const proposal = {
          id: null,
          sourceId: selection.source,
          runId: selection.run,
          recordIds,
          entityId: null,
          entityName: entry.name,
          lane: entry.lane ?? null,
          tags: entry.tags ?? [],
          reason: null,
        };
        const result = await composeCard(db, proposal, {
          llm,
          auditorLlm,
          auditorModel,
          contentMode: 'llm',
          benchSet: set,
          now: benchNow(db, selection.run, asOf),
          compose: cfg.compose,
          modelVersion,
          records: entryRecords,
          section: 'item',
        });
        cards += 1;
        tokens += result.tokensIn + result.tokensOut;
        if (outPath) {
          outRows.push(
            JSON.stringify({
              source: selection.source,
              entity: entry.name,
              status: result.status,
              reason: result.status === 'deferred' ? result.reason : null,
              template: `${result.templateId ?? '?'}@v${result.templateVersion ?? '?'}`,
              tieu_de: result.status === 'published-ready' ? result.text.tieuDe : null,
              tom_tat: result.status === 'published-ready' ? result.text.tomTat : null,
              nhan_dinh: result.status === 'published-ready' ? result.text.nhanDinh : null,
              issues: result.status === 'deferred' ? result.issues.slice(0, 3) : [],
            }),
          );
        }
        if (result.status === 'published-ready') full += 1;
        else {
          deferredCards += 1;
          reasons.set(result.reason, (reasons.get(result.reason) ?? 0) + 1);
        }
        for (const check of result.checks) {
          if (!check.blocking) continue;
          const row = perCheck.get(check.name) ?? { pass: 0, fail: 0 };
          if (check.passed) row.pass += 1;
          else row.fail += 1;
          perCheck.set(check.name, row);
        }
      }
    }

    console.log('kiểm                     đạt     trượt   tỷ lệ đạt');
    for (const [name, row] of perCheck) {
      const total = row.pass + row.fail;
      console.log(
        `${pad(name, 24)}${pad(String(row.pass), 8)}${pad(String(row.fail), 8)}` +
          `${total === 0 ? '—' : percent(row.pass / total)}`,
      );
    }
    console.log(
      `Đạt trọn: ${full}/${cards} (${cards === 0 ? '—' : percent(full / cards)}) · ` +
        `hoãn ${deferredCards} · ${tokens} token` +
        (reasons.size > 0
          ? ` · lý do: ${[...reasons].map(([reason, n]) => `${reason}×${n}`).join(', ')}`
          : '') +
        (fake ? ' · LLM giả (không gọi mạng)' : ''),
    );
    if (outPath) {
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, outRows.join('\n') + (outRows.length > 0 ? '\n' : ''));
      console.log(`[compose-bench] chữ từng thẻ: ${outPath}`);
    }
  } finally {
    db.close();
  }
}

function actorOf(argv: string[], cfg: WorkerConfig): string {
  return option(argv, 'by') ?? cfg.humans[0] ?? 'CPO';
}

/** `worker card remove <id> --reason "<text>" [--by <tên>]` */
function commandCardRemove(argv: string[], idArg: string): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const cardId = Number(idArg);
  if (!Number.isInteger(cardId) || cardId <= 0) {
    throw new Error(`Mã thẻ không hợp lệ: ${idArg}`);
  }
  const reason = requireOption(argv, 'reason');
  const db = openPrepared(dbPath);
  try {
    const result = removeCard(db, cardId, { actor: actorOf(argv, cfg), reason });
    console.log(
      `Đã Gỡ thẻ ${result.cardId} (${result.entityId}/${result.storyId}); lý do: ${result.reason}`,
    );
  } finally {
    db.close();
  }
}

/** `worker card restore <id> [--by <tên>]` */
function commandCardRestore(argv: string[], idArg: string): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const cardId = Number(idArg);
  if (!Number.isInteger(cardId) || cardId <= 0) {
    throw new Error(`Mã thẻ không hợp lệ: ${idArg}`);
  }
  const db = openPrepared(dbPath);
  try {
    const result = restoreCard(db, cardId, { actor: actorOf(argv, cfg) });
    console.log(
      `Đã khôi phục thẻ ${result.cardId} (${result.entityId}/${result.storyId}); ` +
        `lý do Gỡ trước: ${result.reason ?? '—'}`,
    );
  } finally {
    db.close();
  }
}

/** `worker card key-points [--all | --card <id>] [--fake] [--limit n]` */
async function commandCardKeyPoints(argv: string[]): Promise<void> {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    const fake = flag(argv, 'fake');
    const cardArg = option(argv, 'card');
    const limit = positiveIntOption(argv, 'limit', 50);
    let cards;
    if (cardArg !== undefined) {
      const cardId = Number(cardArg);
      if (!Number.isInteger(cardId) || cardId <= 0) {
        throw new Error(`--card phải là số nguyên > 0, nhận ${cardArg}`);
      }
      const card = loadCardKeyPointInput(db, cardId);
      if (!card) throw new Error(`Không có thẻ đã đăng id ${cardId}`);
      cards = [card];
    } else {
      cards = listCardsMissingKeyPoints(db, { limit });
    }
    if (cards.length === 0) {
      console.log('[key-points] không có thẻ nào cần viết');
      return;
    }

    const llm = fake ? createFakeComposeLlm() : createRoleLlm('writer');
    const auditorLlm = fake ? createFakeComposeLlm() : createRoleLlm('auditor');
    const modelVersion = fake ? FAKE_COMPOSE_MODEL : roleSpec('writer').model;
    const auditorModel = fake ? FAKE_COMPOSE_MODEL : roleSpec('auditor').model;
    if (!fake) {
      console.error(
        `[key-points] KHÔNG có --fake: vai Viết ${modelVersion}, vai Auditor ${auditorModel} (LLM thật)`,
      );
    }

    let written = 0;
    let empty = 0;
    let failed = 0;
    let skipped = 0;
    for (const card of cards) {
      const records = loadCardKeyPointRecords(db, card);
      const result = await writeCardKeyPoints(db, card, records, {
        llm,
        auditorLlm,
        auditorModel,
        modelVersion,
        now: new Date(),
        compose: cfg.compose,
        log: (message) => console.error(message),
      });
      if (result.status === 'ok') {
        storeCardKeyPoints(db, card.id, result.keyPoints, {
          modelVersion: result.modelVersion,
        });
        if (result.keyPoints.length > 0) {
          written += 1;
          console.log(
            `  thẻ ${card.id}: ${result.keyPoints.length} ý chính · ` +
              `${result.tokensIn + result.tokensOut} token`,
          );
          for (const keyPoint of result.keyPoints) {
            console.log(`    · ${keyPoint.text}`);
          }
        } else {
          empty += 1;
          console.log(`  thẻ ${card.id}: không có ý chính đạt kiểm, ghi [] để không viết lại`);
        }
      } else if (result.status === 'skipped') {
        // Hết ngân sách hay thiếu bản ghi: chưa thử viết, lượt sau còn xét lại.
        skipped += 1;
        console.log(`  thẻ ${card.id}: BỎ QUA (${result.reason ?? '—'})`);
      } else {
        failed += 1;
        markKeyPointsAttempt(db, card.id);
        console.log(`  thẻ ${card.id}: LỖI (${result.status}: ${result.reason ?? '—'})`);
      }
    }
    console.log(
      `[key-points] ${written} thẻ có ý chính · ${empty} thẻ rỗng · ${failed} thẻ lỗi · ` +
        `${skipped} bỏ qua · ${cards.length} thẻ xét`,
    );
  } finally {
    db.close();
  }
}

/** `worker reader invite <tên hiển thị>` hoặc `worker reader invite --file <đường dẫn>` */
function commandReaderInvite(argv: string[]): void {
  const { dbPath } = paths();
  const file = option(argv, 'file');
  const names = file
    ? readInviteNamesFile(file)
    : argv.slice(2).filter((arg) => !arg.startsWith('--'));
  if (names.length === 0) {
    throw new Error('Dùng: worker reader invite <tên hiển thị> | worker reader invite --file <đường dẫn>');
  }
  const db = openPrepared(dbPath);
  try {
    const invited = names.length === 1
      ? [inviteReader(db, { displayName: names[0] as string, now: new Date() })]
      : inviteReaders(db, names, new Date());
    for (const reader of invited) {
      console.log(`${reader.displayName}\t${reader.signingCode}`);
    }
    console.log(
      `Đã mời ${invited.length} người. Mã mời dùng cho link t.me/<bot>?start=<mã> (B1a2).`,
    );
  } finally {
    db.close();
  }
}

/** `worker issue send <số> [--base <url>]` — in link ký cho người chưa /start. */
/** Viết tiêu đề + phần mở số cho số đã chốt còn thiếu, bằng vai Publisher (`--fake` dùng LLM giả). */
async function writeBriefs(
  db: Db,
  log: (message: string) => void,
  fake = false,
  issueNo?: number,
): Promise<void> {
  try {
    const deps = {
      llm: fake ? createFakeBriefLlm() : createRoleLlm('publisher'),
      model: fake ? 'fake-publisher' : roleSpec('publisher').model,
    };
    const results =
      issueNo !== undefined
        ? [await writeIssueBrief(db, issueNo, deps)]
        : await writeMissingBriefs(db, deps);
    for (const result of results) {
      if (result.status === 'written') {
        log(
          `[issue] số #${result.issueNo}: tiêu đề "${result.title ?? '—'}", ` +
            `${result.sentences.length} câu mở`,
        );
      } else if (result.status === 'failed') {
        log(
          `[issue] số #${result.issueNo}: bản tin chưa đạt sau ${result.attempts} lượt ` +
            `(${result.issues.join('; ')})`,
        );
      }
    }
  } catch (error) {
    log(`[issue] lỗi viết bản tin: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** `worker issue brief [--fake] [--issue <n>]` — viết tiêu đề + phần mở cho số đã chốt còn thiếu. */
async function commandIssueBrief(argv: string[]): Promise<void> {
  const { dbPath } = paths();
  const db = openPrepared(dbPath);
  try {
    const raw = option(argv, 'issue');
    const issueNo = raw === undefined ? undefined : Number(raw);
    if (issueNo !== undefined && (!Number.isInteger(issueNo) || issueNo <= 0)) {
      throw new Error(`--issue phải là số nguyên dương: ${raw ?? ''}`);
    }
    await writeBriefs(db, (message) => console.log(message), flag(argv, 'fake'), issueNo);
  } finally {
    db.close();
  }
}

function atOption(argv: string[]): Date {
  const raw = option(argv, 'at');
  const at = raw ? new Date(raw) : new Date();
  if (Number.isNaN(at.getTime())) throw new Error(`--at không phải mốc thời gian: ${raw ?? ''}`);
  return at;
}

/** `worker issue close [--at <ISO>] [--force]` — chốt số của ngày VN (B1c). */
function commandIssueClose(argv: string[]): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    const result = closeIssue(db, cfg, atOption(argv), {
      force: flag(argv, 'force'),
      actor: option(argv, 'by') ?? 'cli',
    });
    const label = {
      closed: `chốt số #${result.issueNo ?? '?'}`,
      exists: `số #${result.issueNo ?? '?'} đã có (bất biến)`,
      skipped: `không chốt (${result.reason ?? '—'})`,
      wait: `chưa chốt: ${result.reason ?? ''}`,
      early: `chưa tới giờ chốt ${cfg.issue.closeAt} (dùng --force để chốt ngay)`,
    }[result.status];
    console.log(`[issue close] ${result.day}: ${label}`);
    if (result.cardIds.length > 0) console.log(`  thẻ: ${result.cardIds.join(', ')}`);
  } finally {
    db.close();
  }
}

/** `worker issue preview [--at <ISO>]` — xem top N sẽ vào số, không ghi gì. */
function commandIssuePreview(argv: string[]): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    const candidates = issueCandidates(db);
    const ranked = rankIssueCards(candidates, { maxCards: cfg.issue.maxCards, now: atOption(argv) });
    const headline = db.prepare('SELECT headline_vi FROM card WHERE id = ?');
    console.log(`[issue preview] ${candidates.length} thẻ đủ điều kiện, lấy ${ranked.length}:`);
    for (const card of ranked) {
      const title = (headline.get(card.id) as { headline_vi: string | null } | undefined)?.headline_vi ?? '';
      console.log(
        `  ${card.rank}. #${card.id} ${card.sourceId}/${card.lane ?? '—'} điểm ${card.total.toFixed(1)} ` +
          `(chuyện ${card.score.toFixed(1)} + mới ${card.freshness}) ${title}`,
      );
    }
  } finally {
    db.close();
  }
}

/** `worker reader delete <mã người đọc> --by <tên>` — DSAR người đọc, xoá cứng ngay. */
function commandReaderDelete(argv: string[]): void {
  const readerId = argv[2];
  const by = option(argv, 'by');
  if (!readerId || !by) throw new Error('Dùng: worker reader delete <mã người đọc> --by <tên>');
  const { dbPath } = paths();
  const db = openPrepared(dbPath);
  try {
    const result = deleteReader(db, readerId, { actor: by });
    if (!result.found) {
      console.log(`[reader delete] không có người đọc ${readerId}`);
      return;
    }
    console.log(
      `[reader delete] đã xoá: ${Object.entries(result.rows)
        .map(([table, n]) => `${table} ${n}`)
        .join(' · ')}`,
    );
  } finally {
    db.close();
  }
}

function commandIssueSend(argv: string[], issueArg: string | undefined): void {
  const { dbPath, configPath } = paths();
  const cfg = loadWorkerConfig(configPath);
  const issueNo = Number(issueArg);
  if (!Number.isInteger(issueNo) || issueNo <= 0) {
    throw new Error(`Số bản tin không hợp lệ: ${issueArg ?? '—'}`);
  }
  const baseUrl = option(argv, 'base') ?? process.env.RIGHTLY_APP_URL ?? '';
  const db = openPrepared(dbPath);
  try {
    const result = sendIssue(db, issueNo, {
      now: new Date(),
      timezone: cfg.timezone,
      baseUrl,
    });
    console.log(
      `[issue send] số ${result.issueNo}: ${result.invitees} người được mời, ` +
        `tạo ${result.created} dòng gửi, sent_at ${result.sentAt}` +
        (result.firstSend ? ' (lần đầu)' : ' (đã có, không đổi)'),
    );
    for (const entry of result.manualLinks) {
      console.log(`${entry.displayName}\t${entry.link}`);
    }
    if (result.botTargets.length > 0) {
      console.log(
        `— ${result.botTargets.length} người đã /start: bot sẽ nhắn (B1a2), không in link.`,
      );
    }
    if (result.invitees === 0) {
      console.log('— Chưa có người được mời: chạy "worker reader invite" trước.');
    }
  } finally {
    db.close();
  }
}

/**
 * `worker publish [--source <id>] [--run <mã lần chạy>] [--limit n] [--fake]`
 * hoặc `worker publish --retry-failed [--source <id>]`.
 *
 * Đăng thật (B1b): đề xuất `proposed` → chữ LLM đã đạt kiểm → câu chuyện →
 * thẻ đã đăng, có chỉ mục tìm kiếm. Không có bước người duyệt. `--retry-failed`
 * đưa các đề xuất `publish_failed` về `proposed` để lần chạy sau đăng lại.
 */
async function commandPublish(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const sourceId = option(argv, 'source') ?? null;

  if (flag(argv, 'retry-failed')) {
    const db = openPrepared(dbPath);
    try {
      const result = retryPublishFailed(db, {
        actor: actorOf(argv, cfg),
        sourceId,
        now: new Date(),
      });
      console.log(
        `[publish --retry-failed] đưa ${result.moved} đề xuất về proposed` +
          `${sourceId ? ` (nguồn ${sourceId})` : ''}`,
      );
    } finally {
      db.close();
    }
    return;
  }

  const runId = option(argv, 'run') ?? null;
  const limit = positiveIntOption(argv, 'limit', 20);
  const fake = flag(argv, 'fake');
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    const proposals = listPublishCandidates(db, {
      sourceId: sourceId ?? undefined,
      runId: runId ?? undefined,
      limit,
    });
    if (proposals.length === 0) {
      console.log('[publish] không có đề xuất nào đang chờ đăng');
      return;
    }
    if (!fake) {
      console.error(
        `[publish] KHÔNG có --fake: vai Viết ${roleSpec('writer').model}, ` +
          `vai Auditor ${roleSpec('auditor').model} (LLM thật)`,
      );
    }
    const summary = await publishProposals(db, proposals, {
      llm: fake ? createFakeComposeLlm() : createRoleLlm('writer'),
      auditorLlm: fake ? createFakeComposeLlm() : createRoleLlm('auditor'),
      auditorModel: fake ? FAKE_COMPOSE_MODEL : roleSpec('auditor').model,
      modelVersion: fake ? FAKE_COMPOSE_MODEL : roleSpec('writer').model,
      compose: cfg.compose,
      section: 'item',
      now: new Date(),
      log: (message) => console.error(message),
    });
    for (const result of summary.results) {
      if (result.status === 'published') {
        console.log(
          `#${result.proposalId}: đăng thẻ ${result.cardId} (${result.storyId ?? '—'})`,
        );
      } else if (result.status === 'deduped') {
        console.log(`#${result.proposalId}: gộp vào thẻ ${result.cardId} (cùng câu chuyện)`);
      } else if (result.status === 'compose_deferred') {
        console.log(`#${result.proposalId}: hoãn — ${result.reason ?? 'không rõ'}`);
      } else {
        console.log(`#${result.proposalId}: LỖI ĐĂNG — ${result.reason ?? 'không rõ'}`);
      }
    }
    console.log(
      `[publish] ${proposals.length} đề xuất: đăng ${summary.published}, gộp ${summary.deduped}, ` +
        `hoãn ${summary.deferred}, lỗi ${summary.failed} · ` +
        `${summary.tokensIn + summary.tokensOut} token (vào ${summary.tokensIn}/ra ${summary.tokensOut})`,
    );
  } finally {
    db.close();
  }
}

function percentText(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function deferredText(deferred: Record<string, number>): string {
  const parts = Object.entries(deferred)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([reason, count]) => `${reason} ${count}`);
  return parts.length > 0 ? parts.join(', ') : '—';
}

/** In bảng tổng kết từng nguồn của `worker pipeline`. */
function printPipelineSummary(result: PipelineResult, replay: boolean): void {
  console.log(
    `${pad('nguồn', 16)}${pad('lần chạy', 10)}${pad('chọn', 7)}${pad('đăng', 7)}${pad('gộp', 7)}` +
      `${pad('hoãn', 40)}${pad('lỗi', 7)}token`,
  );
  let totals = { runs: 0, selected: 0, published: 0, deduped: 0, failed: 0, tokens: 0 };
  for (const source of result.sources) {
    totals = {
      runs: totals.runs + source.runs,
      selected: totals.selected + source.selected,
      published: totals.published + source.published,
      deduped: totals.deduped + source.deduped,
      failed: totals.failed + source.failed,
      tokens: totals.tokens + source.tokens,
    };
    console.log(
      `${pad(source.sourceId, 16)}${pad(String(source.runs), 10)}${pad(String(source.selected), 7)}` +
        `${pad(String(source.published), 7)}${pad(String(source.deduped), 7)}` +
        `${pad(deferredText(source.deferred), 40)}${pad(String(source.failed), 7)}${source.tokens}`,
    );
    for (const message of source.errors) console.log(`  └ ${source.sourceId}: ${message}`);
  }
  console.log(
    `Tổng: ${totals.runs} lần chạy, chọn ${totals.selected}, đăng ${totals.published}, ` +
      `gộp ${totals.deduped}, lỗi ${totals.failed}, ${totals.tokens} token` +
      `${replay ? ' · replay: tuổi tin tính theo lúc lần chạy nguồn kết thúc' : ''}`,
  );
  const issue = result.issue;
  if (issue) {
    const label = {
      closed: `đã chốt số #${issue.issueNo ?? '?'}`,
      exists: `số #${issue.issueNo ?? '?'} đã có`,
      skipped: `không chốt (${issue.reason ?? '—'})`,
      wait: `chưa chốt: ${issue.reason ?? 'chờ'}`,
      early: `chưa tới giờ chốt (${issue.reason ?? '—'})`,
    }[issue.status];
    console.log(`Số: ${label}`);
  }
  if (result.briefs.length > 0) {
    console.log(
      `Bản tin: viết ${result.briefs.filter((brief) => brief.status === 'written').length}/` +
        `${result.briefs.length} số còn thiếu`,
    );
  }
  for (const message of result.errors) console.log(`✖ ${message}`);
}

/** `worker pipeline [--source <id>] [--limit n] [--fake] [--replay] [--close-issue]`. */
async function commandPipeline(argv: string[]): Promise<void> {
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const fake = flag(argv, 'fake');
  const replay = flag(argv, 'replay');
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());
    if (!fake) {
      console.error(
        `[pipeline] KHÔNG có --fake: chọn ${cfg.select.model}, viết ${roleSpec('writer').model}, ` +
          `kiểm chéo ${roleSpec('auditor').model}, viết số ${roleSpec('publisher').model} (LLM thật)`,
      );
    }
    const result = await runPipeline(db, {
      selectLlm: fake ? createFakeLlm() : createFptLlm(cfg.select.model),
      afterSelect: fake ? undefined : (runId: string) => afterSelectParents(db, runId),
      publish: {
        llm: fake ? createFakeComposeLlm() : createRoleLlm('writer'),
        auditorLlm: fake ? createFakeComposeLlm() : createRoleLlm('auditor'),
        auditorModel: fake ? FAKE_COMPOSE_MODEL : roleSpec('auditor').model,
        modelVersion: fake ? FAKE_COMPOSE_MODEL : roleSpec('writer').model,
        compose: cfg.compose,
        section: 'item',
        log: (message) => console.error(message),
      },
      brief: {
        llm: fake ? createFakeBriefLlm() : createRoleLlm('publisher'),
        model: fake ? 'fake-publisher' : roleSpec('publisher').model,
      },
      cfg,
      replay,
      closeIssueNow: flag(argv, 'close-issue'),
      sourceId: option(argv, 'source') ?? null,
      limit: positiveIntOption(argv, 'limit', 20),
      log: (message) => console.log(message),
    });
    printPipelineSummary(result, replay);
  } finally {
    db.close();
  }
}

/** `worker metrics` — tính §5 kien-truc/06 từ DB, in cho CPO. */
function commandMetrics(): void {
  const { dbPath } = paths();
  const db = openPrepared(dbPath);
  try {
    const m = computeMetrics(db);
    console.log(
      `Mốc 25/12 · người được mời n=${m.invitees} ` +
        `(${m.inviteesWithoutChat} chưa /start, chưa có chat_id)`,
    );
    console.log(
      `Tuần thứ hai (18–24/12): ${m.weekTwoIssues.length} số` +
        (m.weekTwoIssues.length > 0 ? ` [${m.weekTwoIssues.join(', ')}]` : '') +
        ` · cần đọc ${m.requiredReads} số`,
    );
    console.log(
      `Đọc: ${m.readMet}/${m.invitees} người được mời (${percentText(m.readRateOnInvitees)}) ` +
        `· trên người đã nhận: ${m.readMetDelivered}/${m.deliveredInvitees} ` +
        `(${percentText(m.readRateOnDelivered)})`,
    );
    console.log(
      `Khảo sát "Rất tiếc": ${m.surveySorry}/${m.invitees} người được mời ` +
        `(${percentText(m.sorryRateOnInvitees)}) · trên người trả lời: ` +
        `${m.surveySorry}/${m.surveyRespondents} (${percentText(m.sorryRateOnRespondents)}) ` +
        `· tỷ lệ trả lời ${percentText(m.surveyResponseRate)}`,
    );
    console.log(
      `Cổng: "Rất tiếc" ≥ 40% trên người được mời: ${m.continueBySurvey ? 'ĐẠT' : 'chưa'} · ` +
        `đọc ≥ 50% trên người được mời: ${m.continueByRead ? 'ĐẠT' : 'chưa'} → ${m.verdict === 'PENDING' ? 'chưa tới hạn (cửa sổ đọc đóng 25/12 23:59 VN)' : m.verdict}`,
    );
  } finally {
    db.close();
  }
}

/** `worker gate --start YYYY-MM-DD [--end YYYY-MM-DD] [--json]` — số của cổng 25/12. */
function commandGate(argv: string[]): void {
  const { dbPath } = paths();
  const db = openPrepared(dbPath);
  try {
    const minRow = db.prepare('SELECT min(day) AS day FROM visit_day').get() as {
      day: string | null;
    };
    const envStart = (process.env.RIGHTLY_GATE_START ?? '').trim();
    const start = option(argv, 'start') ?? (envStart.length > 0 ? envStart : null) ?? minRow.day;
    if (!start) {
      throw new Error('Chưa có ngày bắt đầu: dùng --start hoặc RIGHTLY_GATE_START (chưa có visit_day)');
    }
    const today = option(argv, 'today') ?? vnDayOf(new Date());
    const end = option(argv, 'end') ?? today;
    const result = computeGate(db, { start, end, today });

    if (flag(argv, 'json')) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    const verdictLabel: Record<string, string> = {
      CHUA_DU_MAU: 'CHƯA ĐỦ MẪU (< 150 người xem)',
      CONTINUE: 'TIẾP TỤC',
      KILL: 'DỪNG',
      DOI_HUONG: 'ĐỔI HƯỚNG',
    };
    console.log(`Cổng 25/12 · ${result.start} → ${result.end} (hôm nay ${result.today})`);
    console.log(
      `Người xem khác nhau ${result.viewers} · quay lại ${result.returners} ` +
        `(${percentText(result.returnRate)}) · đang chờ ${result.pending}`,
    );
    console.log(`Đăng ký nhận tin ${result.signups}`);
    console.log(
      `Kết luận: ${verdictLabel[result.verdict] ?? result.verdict} ` +
        `(ngưỡng: ≥ ${result.thresholds.minViewers} người xem; quay lại ≥ ` +
        `${percentText(result.thresholds.continueReturnRate)} + ${result.thresholds.continueSignups} đăng ký → tiếp; ` +
        `quay lại < ${percentText(result.thresholds.killReturnRate)} + < ${result.thresholds.killSignups} đăng ký → dừng)`,
    );
    for (const day of result.daily) {
      console.log(
        `  ${day.day}  xem ${day.views}/${day.viewers}  mới ${day.newViewers}  ` +
          `quay lại ${day.returners}  đăng ký ${day.signups}`,
      );
    }
    const refs = Object.entries(result.byRef);
    if (refs.length > 0) {
      console.log(`Theo mã giới thiệu: ${refs.map(([ref, n]) => `${ref} ${n}`).join(' · ')}`);
    }
  } finally {
    db.close();
  }
}

/** `worker company describe <entity_id> [--url <trang>] | --all [--limit n] [--fake] [--dry]` */
async function commandCompanyDescribe(argv: string[]): Promise<void> {
  const { dbPath } = paths();
  const db = openPrepared(dbPath);
  try {
    const fake = flag(argv, 'fake');
    const dry = flag(argv, 'dry');
    const all = flag(argv, 'all');
    const limit = positiveIntOption(argv, 'limit', 50);
    const extras: string[] = [];
    for (let index = 0; index < argv.length; index += 1) {
      const arg = argv[index] ?? '';
      if (arg.startsWith('--url=')) {
        const value = arg.slice('--url='.length);
        if (value) extras.push(value);
      } else if (arg === '--url' && argv[index + 1] && !argv[index + 1]!.startsWith('--')) {
        extras.push(argv[index + 1]!);
      }
    }
    const targets = all
      ? listDescribeTargets(db, 2).slice(0, limit)
      : (() => {
          const entityId = argv[2];
          if (!entityId || entityId.startsWith('--')) {
            throw new Error(
              'Dùng: worker company describe <entity_id> [--url <trang>] | --all [--limit n] [--fake] [--dry]',
            );
          }
          return [{ id: entityId, name: entityId, cards: 0 }];
        })();
    if (targets.length === 0) {
      console.log('[company] không có công ty nào có ≥ 2 tin công khai');
      return;
    }
    if (dry) {
      console.log(`[company --dry] ${targets.length} công ty sẽ viết mô tả${fake ? ' (LLM giả)' : ''}:`);
      for (const target of targets) console.log(`  ${target.id} · ${target.name} · ${target.cards} tin`);
      return;
    }
    if (!fake) {
      console.error(`[company] KHÔNG có --fake: gọi LLM thật, vai Viết ${roleSpec('writer').model}`);
    }
    const llm = fake
      ? createFakeDescribeLlm()
      : async (prompt: string) => {
          const result = await createRoleLlm('writer')(prompt, { temperature: 0.2, maxTokens: 2000 });
          return { text: result.text, model: roleSpec('writer').model };
        };
    let ok = 0;
    let failed = 0;
    for (const target of targets) {
      console.log(`[company] ${target.id} · ${target.name}`);
      try {
        const result = await describeCompany(db, target.id, {
          llm,
          model: fake ? FAKE_DESCRIBE_MODEL : roleSpec('writer').model,
          extras,
          log: (message) => console.log(message),
        });
        ok += 1;
        console.log(
          `[company] ${result.entityId}: giữ ${result.kept} câu · ${result.links.length} link · ` +
            `đọc ${result.pagesRead} trang · model ${result.model}`,
        );
        if (result.kept < 5) {
          console.log(
            `[company] ${result.entityId}: chỉ ${result.kept} câu đạt; trang sẽ hiện "đang thu thập thêm nguồn"`,
          );
        }
      } catch (error) {
        failed += 1;
        console.error(
          `[company] ${target.id}: ✖ ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    console.log(`[company] xong: ${ok} công ty có mô tả · ${failed} lỗi`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    db.close();
  }
}

/**
 * `worker entity parents --dry|--apply` — chạy bù việc gộp sản phẩm về công ty mẹ.
 * `worker entity split <sản_phẩm> --by <tên>` — tách lại.
 * `worker entity set-parent <sản_phẩm> <công_ty> --by <tên> [--evidence "…"]` — gộp tay.
 */
/**
 * Tầng hiểu biết cho việc gộp sản phẩm về công ty mẹ: LLM vai Viết + kiểm web.
 * `fake`: LLM giả luôn trả "không phải sản phẩm" (chạy thử không gọi mạng LLM).
 */
export function makeKnowledgeDeps(fake: boolean, log: (message: string) => void): KnowledgeDeps {
  const llm = fake
    ? async () => ({ text: '{"is_product":false,"parent":null,"parent_domain":null}', model: 'fake' })
    : async (prompt: string) => {
        const result = await createRoleLlm('writer')(prompt, { temperature: 0, maxTokens: 200 });
        return { text: result.text, model: roleSpec('writer').model };
      };
  return { llm, log };
}

async function commandEntity(argv: string[]): Promise<void> {
  const { dbPath, configPath } = paths();
  const db = openPrepared(dbPath);
  try {
    const sub = argv[1];
    if (sub === 'parents') {
      const apply = flag(argv, 'apply');
      const dry = flag(argv, 'dry');
      if (!apply && !dry) {
        throw new Error('Dùng: worker entity parents --dry | --apply [--recheck] [--no-knowledge] [--fake]');
      }
      const useKnowledge = !flag(argv, 'no-knowledge');
      const knowledge = useKnowledge ? makeKnowledgeDeps(flag(argv, 'fake'), (message) => console.log(message)) : undefined;
      if (flag(argv, 'recheck')) {
        const rows = await recheckKnowledgeParents(db, { now: new Date(), knowledge: knowledge ?? {}, apply });
        console.log(`[entity parents --recheck] ${rows.length} lần gộp theo hiểu biết chưa kiểm web`);
        for (const row of rows) console.log(`  ${row.productId} → ${row.parentId}: ${row.outcome} — ${row.detail}`);
        return;
      }
      if (useKnowledge && !flag(argv, 'fake')) {
        console.error(`[entity] tầng hiểu biết: gọi LLM thật (${roleSpec('writer').model}) + kiểm web; --no-knowledge để tắt`);
      }
      const report = await runEntityParents(db, {
        apply,
        now: new Date(),
        configRoot: join(REPO_ROOT, 'config', 'sources'),
        knowledge,
      });
      const total = report.merged.length + report.kept.length;
      console.log(
        `[entity parents${apply ? ' --apply' : ' --dry'}] ${total} thực thể company · ` +
          `gộp ${report.merged.length} · để nguyên ${report.kept.length}` +
          (apply ? '' : ' · chế độ khô, chưa ghi DB'),
      );
      if (report.merged.length > 0) {
        console.log('GỘP:');
        console.log(
          `${pad('sản phẩm', 34)}${pad('công ty mẹ', 26)}${pad('luật', 8)}bằng chứng`,
        );
        for (const row of report.merged) {
          const parent = row.parentId === null ? `${row.parent} (sẽ tạo)` : row.parent;
          console.log(
            `${pad(row.productId, 34)}${pad(parent, 26)}${pad(row.rule, 8)}${row.evidence}`,
          );
        }
      }
      if (report.kept.length > 0) {
        console.log('ĐỂ NGUYÊN:');
        for (const row of report.kept) {
          console.log(`  ${row.id} · ${row.name} — ${row.reason}`);
        }
      }
      if (apply && report.createdParents.length > 0) {
        console.log(`Công ty mẹ mới tạo: ${report.createdParents.join(' · ')}`);
      }
      return;
    }

    if (sub === 'split') {
      const productId = argv[2];
      if (!productId || productId.startsWith('--')) {
        throw new Error('Dùng: worker entity split <sản_phẩm> --by <tên>');
      }
      const cfg = loadWorkerConfig(configPath);
      const by = assertHumanActor(requireOption(argv, 'by'), cfg.humans);
      const result = splitEntityFromParent(db, productId, by, new Date());
      console.log(
        `[entity split] ${result.productId}: trả ${result.cards} tin và ${result.proposals} đề xuất ` +
          `về sản phẩm, tách khỏi ${result.parentId}; người thao tác ${by}`,
      );
      return;
    }

    if (sub === 'set-parent') {
      const productId = argv[2];
      const parentId = argv[3];
      if (!productId || productId.startsWith('--') || !parentId || parentId.startsWith('--')) {
        throw new Error('Dùng: worker entity set-parent <sản_phẩm> <công_ty> --by <tên> [--evidence "…"]');
      }
      const cfg = loadWorkerConfig(configPath);
      const by = assertHumanActor(requireOption(argv, 'by'), cfg.humans);
      const evidence = option(argv, 'evidence') ?? `Gộp tay bởi ${by}`;
      const result = setEntityParent(db, productId, parentId, by, evidence, new Date());
      console.log(
        `[entity set-parent] ${result.productId} → ${result.parentId}: ` +
          `${result.cards} tin, ${result.proposals} đề xuất; người thao tác ${by}`,
      );
      return;
    }

    throw new Error(
      'Dùng: worker entity parents --dry|--apply | split <sản_phẩm> --by <tên> | ' +
        'set-parent <sản_phẩm> <công_ty> --by <tên>',
    );
  } finally {
    db.close();
  }
}

/**
 * `worker demand assign [--limit n] [--fake] [--dry]`
 * `worker demand merge [--dry|--apply] [--fake]`
 * `worker demand split <cluster_id> [--by <tên>]`
 *
 * Gom tín hiệu nhu cầu vào cụm, tính bằng LLM + bộ kiểm tất định. Không hàng
 * chờ người duyệt: mọi thứ hợp lệ được ghi ngay.
 */
async function commandDemand(argv: string[]): Promise<void> {
  const action = argv[1];
  const { dbPath, configPath, sourcesDir } = paths();
  const cfg = loadWorkerConfig(configPath);
  const db = openPrepared(dbPath);
  try {
    syncSources(db, sourcesDir, new Date());

    if (action === 'assign') {
      const fake = flag(argv, 'fake');
      const dry = flag(argv, 'dry');
      const limit = positiveIntOption(argv, 'limit', cfg.demand.maxRecordsPerRun);
      const model = fake ? FAKE_DEMAND_MODEL : roleSpec('writer').model;
      const llm = dry
        ? async () => ({ text: '', tokensIn: 0, tokensOut: 0 })
        : fake
          ? createFakeDemandLlm()
          : createRoleLlm('writer');
      if (!dry && !fake) {
        console.error(`[demand assign] KHÔNG có --fake: vai Viết ${model} (LLM thật)`);
      }
      const result = await demandAssign(db, {
        llm,
        now: new Date(),
        limit,
        config: cfg.demand,
        model,
        dryRun: dry,
        log: (message) => console.error(message),
      });
      if (dry) {
        console.log(result.firstPrompt ?? '(không có bản ghi nhu cầu nào chưa xét)');
        console.log(
          `\n[demand assign --dry] ${result.recordsConsidered} bản ghi, ${result.batches} lô · KHÔNG gọi LLM.`,
        );
        return;
      }
      const totalTokens = result.tokensIn + result.tokensOut;
      console.log(
        `[demand assign] ${result.recordsConsidered} bản ghi xét · ${result.batches} lô · ` +
          `${result.signals} tín hiệu · ${result.skipped} bị loại · ` +
          `${result.missing} bỏ sót · ${result.duplicate} trùng · ${result.clustersCreated} cụm mới · ${totalTokens} token`,
      );
      const reasons = Object.entries(result.byReason).sort((a, b) => b[1] - a[1]);
      for (const [reason, count] of reasons) console.log(`  loại ${reason}: ${count}`);
      if (result.stoppedReason) console.log(`  dừng: ${result.stoppedReason}`);
      const clusters = db
        .prepare(
          `SELECT kind, count(*) AS clusters FROM demand_cluster
            WHERE merged_into IS NULL GROUP BY kind ORDER BY kind`,
        )
        .all() as { kind: string; clusters: number }[];
      const signals = db
        .prepare('SELECT kind, count(*) AS signals FROM demand_signal GROUP BY kind ORDER BY kind')
        .all() as { kind: string; signals: number }[];
      console.log(
        `Cụm còn sống: ${clusters.map((row) => `${row.kind} ${row.clusters}`).join(' · ') || '—'}; ` +
          `tín hiệu: ${signals.map((row) => `${row.kind} ${row.signals}`).join(' · ') || '—'}`,
      );
      return;
    }

    if (action === 'merge') {
      if (flag(argv, 'dry') && flag(argv, 'apply')) {
        throw new Error('Chọn một: --dry (xem trước) hoặc --apply (gộp thật)');
      }
      const fake = flag(argv, 'fake');
      const apply = flag(argv, 'apply');
      const model = fake ? FAKE_DEMAND_MODEL : roleSpec('writer').model;
      if (!fake) console.error(`[demand merge] KHÔNG có --fake: vai Viết ${model} (LLM thật)`);
      const result = await demandMerge(db, {
        llm: fake ? createFakeMergeLlm() : createRoleLlm('writer'),
        now: new Date(),
        config: cfg.demand,
        apply,
        model,
        actor: actorOf(argv, cfg),
        log: (message) => console.error(message),
      });
      for (const proposal of result.proposals) {
        const state = apply ? 'ĐÃ GỘP' : 'đề xuất';
        console.log(
          `  ${state}: "${proposal.mergeLabel}" → "${proposal.keepLabel}" (${proposal.kind})` +
            (proposal.reason ? ` — ${proposal.reason}` : ''),
        );
      }
      console.log(
        `[demand merge]${apply ? '' : ' (xem trước)'} ${result.proposals.length} cặp đề xuất · ` +
          `${result.applied.length} cặp đã gộp · ${result.signalsMoved} tín hiệu chuyển · ` +
          `${result.tokensIn + result.tokensOut} token` +
          (result.stoppedReason ? ` · dừng: ${result.stoppedReason}` : ''),
      );
      if (!apply) console.log('Xem trước, chưa gộp. Thêm --apply để gộp thật.');
      return;
    }

    if (action === 'split') {
      const id = argv[2] && !argv[2].startsWith('--') ? argv[2] : requireOption(argv, 'id');
      const result = splitCluster(db, id, { actor: actorOf(argv, cfg), now: new Date() });
      console.log(
        `[demand split] ${result.clusterId}: tách khỏi ${result.from}, ` +
          `${result.signalsRestored} tín hiệu trả về`,
      );
      return;
    }

    throw new Error(
      'Dùng: worker demand assign [--limit n] [--fake] [--dry] | ' +
        'merge [--dry|--apply] [--fake] | split <cluster_id>',
    );
  } finally {
    db.close();
  }
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const command = argv[0] && !argv[0].startsWith('--') ? argv[0] : undefined;

  if (command === 'approve') {
    const group = option(argv, 'group');
    if (group) {
      commandApproveGroup(argv, group);
      return;
    }
    const sourceId = argv[1];
    if (!sourceId) {
      throw new Error('Dùng: worker approve <nguồn> --by <tên> | worker approve --group <nhóm> --by <tên> --cadence <nhịp>');
    }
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
  if (command === 'retry') {
    const jobArg = argv[1];
    if (!jobArg) throw new Error('Dùng: worker retry <việc> --by <tên>');
    commandRetry(argv, jobArg);
    return;
  }
  if (command === 'card') {
    const [sub, idArg] = [argv[1], argv[2]];
    if (sub === 'remove') {
      if (!idArg) throw new Error('Dùng: worker card remove <id> --reason "<lý do>" [--by <tên>]');
      commandCardRemove(argv, idArg);
      return;
    }
    if (sub === 'restore') {
      if (!idArg) throw new Error('Dùng: worker card restore <id> [--by <tên>]');
      commandCardRestore(argv, idArg);
      return;
    }
    if (sub === 'key-points') {
      await commandCardKeyPoints(argv);
      return;
    }
    throw new Error('Dùng: worker card <remove|restore|key-points> <id>');
  }
  if (command === 'reader') {
    if (argv[1] === 'invite') {
      commandReaderInvite(argv);
      return;
    }
    if (argv[1] === 'delete') {
      commandReaderDelete(argv);
      return;
    }
    throw new Error('Dùng: worker reader invite <tên hiển thị> | --file <đường dẫn> | delete <mã> --by <tên>');
  }
  if (command === 'company') {
    if (argv[1] === 'describe') {
      await commandCompanyDescribe(argv);
      return;
    }
    throw new Error('Dùng: worker company describe <entity_id> [--url <trang>] | --all [--fake] [--dry]');
  }
  if (command === 'entity') {
    await commandEntity(argv);
    return;
  }
  if (command === 'issue') {
    if (argv[1] === 'send') {
      commandIssueSend(argv, argv[2]);
      return;
    }
    if (argv[1] === 'close') {
      commandIssueClose(argv);
      return;
    }
    if (argv[1] === 'preview') {
      commandIssuePreview(argv);
      return;
    }
    if (argv[1] === 'brief') {
      await commandIssueBrief(argv);
      return;
    }
    if (argv[1] === 'intro') {
      console.log('[issue] "issue intro" đã thay bằng "issue brief".');
      await commandIssueBrief(argv);
      return;
    }
    throw new Error(
      'Dùng: worker issue close [--at <ISO>] [--force] | preview [--at <ISO>] | ' +
        'brief [--fake] [--issue <n>] | send <số>',
    );
  }
  if (command === 'pipeline') {
    await commandPipeline(argv);
    return;
  }
  if (command === 'publish') {
    await commandPublish(argv);
    return;
  }
  if (command === 'metrics') {
    commandMetrics();
    return;
  }
  if (command === 'gate') {
    commandGate(argv);
    return;
  }
  if (command === 'import-data') {
    commandImportData(argv);
    return;
  }
  if (command === 'select') {
    await commandSelect(argv);
    return;
  }
  if (command === 'select-bench') {
    await commandSelectBench(argv);
    return;
  }
  if (command === 'demand') {
    await commandDemand(argv);
    return;
  }
  if (command === 'compose') {
    await commandCompose(argv);
    return;
  }
  if (command === 'compose-bench') {
    await commandComposeBench(argv);
    return;
  }
  if (command === 'verify-bench') {
    commandVerifyBench();
    return;
  }
  if (command === 'template') {
    commandTemplate(argv);
    return;
  }
  if (command === 'roles') {
    if (argv[1] === 'ping') {
      await commandRolesPing(argv);
      return;
    }
    throw new Error('Dùng: worker roles ping [writer editor auditor publisher manager]');
  }
  if (command === 'purge') {
    commandPurge(argv);
    return;
  }
  if (command === 'dsar') {
    commandDsar(argv);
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
