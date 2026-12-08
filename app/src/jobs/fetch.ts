import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FetchRunnerOptions, FetchRunnerResult } from '../worker/run.ts';
import { connectorIsApify, readSourceConfig } from '../worker/common.ts';

/**
 * Runner thật của việc `fetch`: chạy script nguồn hiện có (scripts/<nguồn>-fetch.mjs)
 * trong tiến trình con, truyền hạn mức ngân sách worker đã giữ chỗ qua
 * `RIGHTLY_MAX_TOTAL_USD`, rồi đọc nhật ký `data/<nguồn>/run-<id>.json`.
 *
 * Script vẫn là nơi duy nhất gọi mạng và ghi data/ (kien-truc/05 §3). Runner chỉ:
 *   - chặn khi script thoát mã khác 0 (không nhập nửa vời);
 *   - trả số bản ghi + chi phí thật để worker chốt ngân sách;
 *   - trả mã lần chạy + mã các lần gọi nhà cung cấp để `settle-cost` đọc lại chi phí.
 *
 * Không gọi mạng trong test: `exec` được tiêm vào.
 */

/** Nguồn → script lấy dữ liệu. Script tự kiểm điều kiện pháp lý của nó. */
export const FETCH_SCRIPTS: Readonly<Record<string, string>> = {
  tender: 'scripts/tender-fetch.mjs',
  vnw: 'scripts/vnw-fetch.mjs',
  ads: 'scripts/ads-fetch.mjs',
  reddit: 'scripts/reddit-fetch.mjs',
  g2: 'scripts/g2-fetch.mjs',
  x: 'scripts/x-apify-fetch.mjs',
  hn: 'scripts/hn-fetch.mjs',
  github: 'scripts/github-fetch.mjs',
  ph: 'scripts/ph-fetch.mjs',
  unikorn: 'scripts/unikorn-fetch.mjs',
};

/**
 * Script theo KIỂU KẾT NỐI, cho nguồn chưa có dòng riêng trong `FETCH_SCRIPTS`.
 * Nguồn dùng chung một script phải truyền mã nguồn làm tham số.
 */
export const CONNECTOR_FETCH_SCRIPTS: Readonly<Record<string, string>> = {
  feed: 'scripts/feed-fetch.mjs',
  thebatch: 'scripts/thebatch-fetch.mjs',
};

/** Chọn script + tham số cho một nguồn: ưu tiên dòng riêng, rồi tới kiểu kết nối. */
export function resolveFetchScript(
  sourceId: string,
  connector: string | null | undefined,
): { script: string; args: string[] } | null {
  const direct = FETCH_SCRIPTS[sourceId];
  if (direct) return { script: direct, args: [] };
  const byConnector = connector ? CONNECTOR_FETCH_SCRIPTS[connector] : undefined;
  if (byConnector) return { script: byConnector, args: [sourceId] };
  return null;
}

/**
 * Lỗi của một lần chạy script, kèm hai thông tin worker cần:
 * - `billable`: nhà cung cấp có thể đã tính tiền (đừng trả khoản giữ chỗ);
 * - `capBlocked`: script tự từ chối vì trần chi (mã thoát 2) — đây là kết quả
 *   `budget`, không phải lỗi nguồn, không được làm sức khoẻ tụt.
 * `result` là nhật ký đọc được (nếu script kịp ghi lần chạy mới).
 */
export class FetchError extends Error {
  readonly billable: boolean;
  readonly capBlocked: boolean;
  readonly result: FetchRunnerResult | null;

  constructor(
    message: string,
    options: { billable: boolean; capBlocked?: boolean; result?: FetchRunnerResult | null },
  ) {
    super(message);
    this.name = 'FetchError';
    this.billable = options.billable;
    this.capBlocked = options.capBlocked ?? false;
    this.result = options.result ?? null;
  }
}

export interface ScriptExecInput {
  file: string;
  args: string[];
  cwd: string;
  env: NodeJS.ProcessEnv;
  /** Quá hạn thì SIGTERM, 10 giây sau SIGKILL. */
  timeoutMs?: number;
}

export interface ScriptExecResult {
  code: number;
  stdout: string;
  stderr: string;
  timedOut?: boolean;
}

export type ScriptExec = (input: ScriptExecInput) => Promise<ScriptExecResult>;

export interface ScriptFetchRunnerOptions {
  /** Gốc repo (chứa scripts/ và data/). */
  repoRoot: string;
  /** Thư mục data; mặc định <repoRoot>/data. */
  dataDir?: string;
  /** Chạy tiến trình con; test tiêm hàm giả. */
  exec?: ScriptExec;
  /** Đồng hồ; test truyền mốc cố định. */
  now?: () => Date;
  /** Nhật ký lần chạy cũ hơn chừng này bị coi là "script không ghi lần mới". 0 = tắt. */
  freshWithinMs?: number;
  /** Hạn một lần chạy script; mặc định 25 phút. */
  timeoutMs?: number;
  /** Nơi ghi log stdout/stderr; mặc định <repoRoot>/app/.data/logs. */
  logDir?: string;
  /**
   * Nguồn có gọi actor Apify (có thể bị thu tiền)? Mặc định đọc
   * `config/sources/<id>.json` và kiểm connector CHỨA `apify_actor`.
   */
  isPaidSource?: (sourceId: string) => boolean;
  log?: (message: string) => void;
}

interface RunLog {
  run_id?: unknown;
  actor?: unknown;
  connector?: unknown;
  build?: unknown;
  status?: unknown;
  started?: unknown;
  finished?: unknown;
  fetched?: unknown;
  valid?: unknown;
  duplicates?: unknown;
  cost_usd?: unknown;
  runs?: unknown;
}

function numberOr(...values: unknown[]): number | null {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return null;
}

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

/** Chạy tiến trình con, gom stdout/stderr; không ném khi mã thoát khác 0. */
export const spawnExec: ScriptExec = (input) =>
  new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(input.file, input.args, {
      cwd: input.cwd,
      env: input.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let killTimer: NodeJS.Timeout | null = null;
    const timeoutMs = input.timeoutMs ?? 0;
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            child.kill('SIGTERM');
            killTimer = setTimeout(() => child.kill('SIGKILL'), 10_000);
          }, timeoutMs)
        : null;
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
    child.once('error', (error) => {
      if (timer) clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      rejectPromise(error);
    });
    child.once('close', (code) => {
      if (timer) clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      resolvePromise({ code: code ?? 1, stdout, stderr, timedOut });
    });
  });

function tail(text: string, max = 800): string {
  const trimmed = text.trim();
  return trimmed.length > max ? `…${trimmed.slice(-max)}` : trimmed;
}

/** Ghi stdout/stderr của script vào app/.data/logs; trả đường dẫn tương đối. */
function writeFetchLog(
  dir: string,
  sourceId: string,
  now: Date,
  stdout: string,
  stderr: string,
): string {
  mkdirSync(dir, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const file = join(dir, `fetch-${sourceId}-${stamp}.log`);
  writeFileSync(
    file,
    `# ${sourceId} ${now.toISOString()}\n## stdout\n${stdout}\n## stderr\n${stderr}\n`,
    'utf8',
  );
  return file;
}

function latestRunIdAt(dataDir: string, sourceId: string): string | null {
  const path = join(dataDir, sourceId, 'latest.txt');
  if (!existsSync(path)) return null;
  const id = readFileSync(path, 'utf8').trim();
  return id === '' ? null : id;
}

/**
 * Đọc nhật ký lần chạy mới nhất của một nguồn và chuyển thành kết quả runner.
 * Tách riêng để `records` và test dùng lại được mà không chạy mạng.
 */
export function readFetchResult(
  dataDir: string,
  sourceId: string,
  options: { now?: Date; freshWithinMs?: number } = {},
): FetchRunnerResult {
  const latestPath = join(dataDir, sourceId, 'latest.txt');
  if (!existsSync(latestPath)) {
    throw new Error(`Nguồn ${sourceId}: script không ghi data/${sourceId}/latest.txt`);
  }
  const runId = readFileSync(latestPath, 'utf8').trim();
  if (runId === '') throw new Error(`Nguồn ${sourceId}: latest.txt rỗng`);

  const logPath = join(dataDir, sourceId, `run-${runId}.json`);
  if (!existsSync(logPath)) {
    throw new Error(`Nguồn ${sourceId}: không thấy nhật ký run-${runId}.json`);
  }
  const log = readJson(logPath) as RunLog;

  const freshWithinMs = options.freshWithinMs ?? 30 * 60 * 1000;
  if (freshWithinMs > 0) {
    const finished = Date.parse(String(log.finished ?? log.started ?? ''));
    const now = (options.now ?? new Date()).getTime();
    if (!Number.isFinite(finished) || finished < now - freshWithinMs) {
      throw new Error(
        `Nguồn ${sourceId}: nhật ký ${runId} cũ hơn ${Math.round(freshWithinMs / 60_000)} phút — ` +
          'script có thể đã không ghi lần chạy mới',
      );
    }
  }

  const fetched = numberOr(log.fetched);
  const records = numberOr(log.valid, log.fetched) ?? 0;
  if (!Number.isInteger(records) || records < 0) {
    throw new Error(`Nguồn ${sourceId}: số bản ghi không hợp lệ (${String(log.valid ?? log.fetched)})`);
  }

  const costUsd = numberOr(log.cost_usd);
  const costMicroUsd = costUsd === null ? null : Math.round(costUsd * 1_000_000);

  const providerIds: string[] = [];
  if (Array.isArray(log.runs)) {
    for (const entry of log.runs) {
      const id = entry && typeof entry === 'object' ? (entry as { run_id?: unknown }).run_id : null;
      if (typeof id === 'string' && id !== '' && !providerIds.includes(id)) providerIds.push(id);
    }
  }

  return {
    records,
    costMicroUsd,
    runId,
    fetched: fetched ?? records,
    duplicates: numberOr(log.duplicates),
    actorId: textOrNull(log.actor) ?? textOrNull(log.connector),
    actorBuild: textOrNull(log.build),
    providerRunIds: providerIds,
  };
}

export function createScriptFetchRunner(
  options: ScriptFetchRunnerOptions,
): (sourceId: string, runnerOptions: FetchRunnerOptions) => Promise<FetchRunnerResult> {
  const dataDir = options.dataDir ?? join(options.repoRoot, 'data');
  const exec = options.exec ?? spawnExec;
  const now = options.now ?? (() => new Date());
  const log = options.log ?? (() => undefined);
  const timeoutMs = options.timeoutMs ?? 25 * 60 * 1000;
  const logDir = options.logDir ?? join(options.repoRoot, 'app', '.data', 'logs');
  const configDir = join(options.repoRoot, 'config', 'sources');
  const isPaid =
    options.isPaidSource ??
    ((sourceId: string): boolean => {
      try {
        if (!existsSync(configDir)) return false;
        const config = readSourceConfig(configDir, sourceId);
        return config ? connectorIsApify(config) : false;
      } catch {
        return false;
      }
    });

  /** Kiểu kết nối của nguồn, đọc từ bản khai; không đọc được thì null. */
  const connectorOf = (sourceId: string): string | null => {
    try {
      const config = readSourceConfig(configDir, sourceId);
      const connector = config?.spec?.connector;
      return typeof connector === 'string' ? connector : null;
    } catch {
      return null;
    }
  };

  return async (sourceId, runnerOptions) => {
    const resolved = resolveFetchScript(sourceId, connectorOf(sourceId));
    if (!resolved) {
      throw new FetchError(`Chưa có script lấy dữ liệu cho nguồn ${sourceId}`, { billable: false });
    }
    const { script, args: scriptArgs } = resolved;
    const scriptPath = join(options.repoRoot, script);
    if (!existsSync(scriptPath)) {
      throw new FetchError(`Không thấy ${script} cho nguồn ${sourceId}`, { billable: false });
    }

    const env: NodeJS.ProcessEnv = { ...process.env };
    if (runnerOptions.maxTotalChargeUsd === null) delete env.RIGHTLY_MAX_TOTAL_USD;
    else env.RIGHTLY_MAX_TOTAL_USD = String(runnerOptions.maxTotalChargeUsd);

    // Nguồn có gọi actor Apify: mọi lần thoát khác 0 đều có thể đã bị thu tiền,
    // kể cả khi script chưa kịp ghi latest.txt. Chỉ lỗi "chưa chạy" (spawn) và
    // mã 2 (trần chi) là chắc chắn không mất tiền.
    const paid = isPaid(sourceId);
    const previousRunId = latestRunIdAt(dataDir, sourceId);
    log(
      `[fetch] ${sourceId}: ${script}` +
        (runnerOptions.maxTotalChargeUsd === null
          ? ' (nguồn miễn phí, không gửi trần)'
          : ` (trần $${runnerOptions.maxTotalChargeUsd})`),
    );
    const startedAt = now();
    let result: ScriptExecResult;
    try {
      result = await exec({
        file: process.execPath,
        args: [scriptPath, ...scriptArgs],
        cwd: options.repoRoot,
        env,
        timeoutMs,
      });
    } catch (error) {
      // Không chạy được tiến trình con: chưa chạm nhà cung cấp.
      throw new FetchError(
        `Không chạy được script ${sourceId}: ${error instanceof Error ? error.message : String(error)}`,
        { billable: false },
      );
    }
    const logPath = writeFetchLog(logDir, sourceId, startedAt, result.stdout, result.stderr);

    // Script kịp ghi lần chạy mới chưa? Nếu có, đọc nhật ký để biết mã lần gọi
    // nhà cung cấp và chi phí đã biết — kể cả khi script thoát lỗi.
    const currentRunId = latestRunIdAt(dataDir, sourceId);
    const newRun = currentRunId !== null && currentRunId !== previousRunId;
    let partial: FetchRunnerResult | null = null;
    if (newRun) {
      try {
        partial = readFetchResult(dataDir, sourceId, { now: now(), freshWithinMs: 0 });
      } catch {
        partial = null;
      }
    }

    if (result.timedOut) {
      // Quá hạn: script có thể đã gọi nhà cung cấp → coi như có thể đã chi.
      throw new FetchError(
        `Script ${sourceId} quá hạn ${Math.round(timeoutMs / 60_000)} phút; đã dừng (log: ${logPath})`,
        { billable: paid, result: partial },
      );
    }
    if (result.code !== 0) {
      // Mã 2 = CapError (trần chi cấu hình sai/quá nhỏ, thiếu token): kết quả
      // ngân sách, không phải lỗi nguồn, chưa chạm nhà cung cấp. Mọi mã khác
      // của nguồn Apify đều có thể đã bị thu tiền — không đoán dựa vào
      // latest.txt, vì script có thể chết sau khi actor chạy xong.
      throw new FetchError(`Script ${sourceId} thoát mã ${String(result.code)} (log: ${logPath})`, {
        billable: paid && result.code !== 2,
        capBlocked: result.code === 2,
        result: partial,
      });
    }

    if (currentRunId === null) {
      throw new FetchError(`Nguồn ${sourceId}: script không ghi latest.txt (log: ${logPath})`, {
        billable: false,
      });
    }
    if (currentRunId === previousRunId) {
      throw new FetchError(
        `Nguồn ${sourceId}: script không ghi lần chạy mới (vẫn là ${currentRunId}; log: ${logPath})`,
        { billable: false },
      );
    }

    const parsed = partial ?? readFetchResult(dataDir, sourceId, {
      now: now(),
      freshWithinMs: options.freshWithinMs,
    });
    const costText =
      parsed.costMicroUsd === null
        ? 'chưa chốt'
        : `$${(parsed.costMicroUsd / 1_000_000).toFixed(4)}`;
    log(`[fetch] ${sourceId}: run ${parsed.runId ?? '?'} · ${parsed.records} bản ghi · chi phí ${costText}`);
    return parsed;
  };
}
