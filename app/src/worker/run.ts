import type { Db } from '../db/connect.ts';
import type { Job } from '../db/queue.ts';
import { claim, complete, fail, heartbeat } from '../db/queue.ts';
import { FetchError } from '../jobs/fetch.ts';
import type { SelectRunnerInput, SelectRunnerResult } from '../jobs/select.ts';
import type { PublishRunnerInput, PublishRunnerResult } from '../publish/index.ts';
import {
  budgetAlerts,
  releaseReservation,
  reserve,
  settle,
  spent,
} from './budget.ts';
import type { WorkerConfig } from './config.ts';
import { getSourceRow } from './common.ts';
import { checkGates } from './gates.ts';
import { recordRun } from './health.ts';
import { beat } from './lock.ts';
import { notify } from './notify.ts';
import { vnDay, vnMonth } from './time.ts';

export interface FetchRunnerResult {
  records: number;
  costMicroUsd: number | null;
  /** Mã lần chạy do script nguồn tự ghi (data/<nguồn>/run-<id>.json). */
  runId?: string | null;
  /** Số lấy về trước khi lọc/khử trùng. */
  fetched?: number | null;
  duplicates?: number | null;
  actorId?: string | null;
  actorBuild?: string | null;
  /** Mã các lần gọi nhà cung cấp (Apify) để `settle-cost` đọc lại chi phí. */
  providerRunIds?: string[] | null;
}

export interface FetchRunnerOptions {
  /** null = nguồn miễn phí: runner không gửi tham số trần cho nhà cung cấp. */
  maxTotalChargeUsd: number | null;
}

export interface RecordsRunnerInput {
  sourceId: string;
  /** Mã lần chạy fetch đã sinh ra tệp L1/L2; null = lấy latest.txt. */
  runId: string | null;
}

export interface RecordsRunnerResult {
  runId?: string;
  records: number;
  events: number;
}

export interface RunDeps {
  fetchRunner: (sourceId: string, options: FetchRunnerOptions) => Promise<FetchRunnerResult>;
  /**
   * Runner của việc `records`. Có runner thì `fetch` mới đặt tiếp `records`
   * trong cùng giao dịch complete (và worker mới nhận việc `records`).
   */
  recordsRunner?: (db: Db, input: RecordsRunnerInput) => Promise<RecordsRunnerResult>;
  /**
   * Chạy NGAY sau khi một việc `records` nhập xong (worker dùng để gom tín hiệu
   * nhu cầu). Lỗi ở bước này không làm hỏng việc `records`.
   */
  afterRecords?: (db: Db, sourceId: string) => Promise<void>;
  /** Runner của việc `select`; có runner thì worker mới nhận việc `select`. */
  selectRunner?: (db: Db, input: SelectRunnerInput) => Promise<SelectRunnerResult>;
  /**
   * Đăng tự động NGAY sau khi chọn xong (Agentic first, kien-truc/07 §0):
   * không có bước người duyệt. Thiếu runner thì đề xuất nằm chờ ở `proposed`.
   */
  publishRunner?: (db: Db, input: PublishRunnerInput) => Promise<PublishRunnerResult>;
  /** Đồng hồ cho nhịp sống; test truyền mốc cố định. */
  clock?: () => Date;
  workerId?: string;
  /** Token chủ sở hữu worker (khớp dòng khoá) để gia hạn nhịp sống. */
  ownerToken?: string;
  heartbeatMs?: number;
  log?: (message: string) => void;
  /** Tín hiệu dừng: kiểm trước mỗi lần nhận việc kế tiếp, không cắt việc đang chạy. */
  shouldStop?: () => boolean;
}

export interface RunOutcome {
  sourceId: string;
  status: 'done' | 'error' | 'blocked' | 'budget';
  records: number;
  /** Số sự kiện đã ghi (chỉ có ở việc `records`). */
  events?: number;
  /** Số đề xuất đã chọn và số thẻ bị cách ly (chỉ có ở việc `select`). */
  selected?: number;
  quarantined?: number;
  /** Số thẻ đã đăng và số đề xuất gộp vào thẻ đã có (chỉ có ở việc `select`). */
  published?: number;
  deduped?: number;
  deferred?: number;
  failed?: number;
  costMicroUsd: number | null;
  reasons?: string[];
}

export interface RunOnceResult {
  runs: RunOutcome[];
  summarySent: boolean;
}

const DEFAULT_HEARTBEAT_MS = 60_000;
const MAX_JOBS_PER_CALL = 1000;

function usd(micro: number): string {
  return `$${(micro / 1_000_000).toFixed(4)}`;
}

function markDead(db: Db, job: Job, reason: string, now: Date): void {
  db.prepare(
    `UPDATE job
        SET status = 'dead', last_error = ?, updated_at = ?, finished_at = ?,
            lease_token = NULL, locked_until = NULL, locked_by = NULL
      WHERE id = ? AND status = 'running' AND lease_token = ?`,
  ).run(reason.slice(0, 2000), now.toISOString(), now.toISOString(), job.id, job.lease_token ?? '');
}

function safeNotify(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  input: { kind: string; dedupeKey: string; text: string },
  now: Date,
): boolean {
  try {
    return notify(db, cfg, input, now).sent;
  } catch (error) {
    deps.log?.(`notify bỏ qua: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

/** Thông báo tự tạm dừng: một lần cho mỗi nguồn mỗi ngày VN. */
function notifyPause(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  sourceId: string,
  reason: string,
  now: Date,
): void {
  safeNotify(
    db,
    cfg,
    deps,
    {
      kind: 'source_paused',
      dedupeKey: `source_paused:${sourceId}:${vnDay(now, cfg.timezone)}`,
      text: `Nguồn ${sourceId} tự tạm dừng: ${reason}`,
    },
    now,
  );
}

function runIdFromPayload(job: Job): string | null {
  try {
    const payload = JSON.parse(job.payload_json) as unknown;
    if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
      const value = (payload as { runId?: unknown }).runId;
      return typeof value === 'string' && value.trim() !== '' ? value : null;
    }
  } catch {
    // payload hỏng: runner tự lấy latest.txt của nguồn.
  }
  return null;
}

/**
 * Một việc `records`: đọc tệp L1/L2 của lần chạy (chạy `records.mjs` nếu thiếu)
 * rồi ghi vào DB. Không có khoản giữ chỗ — không gọi nhà cung cấp.
 */
async function runRecordsJob(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  job: Job,
  now: Date,
): Promise<RunOutcome> {
  const sourceId = job.source_id;
  const leaseToken = job.lease_token;
  if (!leaseToken) throw new Error(`Việc ${job.id} không có lease_token sau khi claim`);
  if (!sourceId) {
    markDead(db, job, 'missing_source', now);
    return {
      sourceId: '(không rõ)',
      status: 'blocked',
      records: 0,
      costMicroUsd: null,
      reasons: ['missing_source'],
    };
  }
  if (!deps.recordsRunner) {
    markDead(db, job, 'missing_records_runner', now);
    return {
      sourceId,
      status: 'blocked',
      records: 0,
      costMicroUsd: null,
      reasons: ['missing_records_runner'],
    };
  }

  try {
    const imported = await deps.recordsRunner(db, {
      sourceId,
      runId: runIdFromPayload(job),
    });
    // Đặt tiếp `select` trong CÙNG giao dịch complete: sập giữa chừng không
    // mất chuỗi records → select. Chỉ đặt khi có mã lần chạy.
    const next = imported.runId
      ? [
          {
            kind: 'select',
            sourceId,
            idemKey: `select:${sourceId}:${imported.runId}`,
            payload: { runId: imported.runId },
            runAfter: now,
          },
        ]
      : [];
    complete(db, job.id, leaseToken, next, now);
    deps.log?.(
      `[records] ${sourceId}: ${imported.records} bản ghi, ${imported.events} sự kiện`,
    );
    if (deps.afterRecords) {
      try {
        await deps.afterRecords(db, sourceId);
      } catch (error) {
        deps.log?.(
          `[records] ${sourceId}: bước sau records lỗi (không ảnh hưởng việc records): ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
    return {
      sourceId,
      status: 'done',
      records: imported.records,
      events: imported.events,
      costMicroUsd: null,
    };
  } catch (error) {
    const failure = fail(db, job.id, leaseToken, error, now);
    safeNotify(
      db,
      cfg,
      deps,
      failure.status === 'dead'
        ? {
            kind: 'job_dead',
            dedupeKey: `job_dead:${job.id}`,
            text: `Nguồn ${sourceId}: việc records ${job.id} thất bại sau ${job.attempts} lần, không thử lại`,
          }
        : {
            kind: 'records_error',
            dedupeKey: `records_error:${sourceId}:${vnDay(now, cfg.timezone)}`,
            text: `Nguồn ${sourceId} lỗi nhập bản ghi lần ${job.attempts}; hàng việc sẽ thử lại`,
          },
      now,
    );
    return { sourceId, status: 'error', records: 0, costMicroUsd: null };
  }
}

/**
 * Một việc `select`: bằng chứng đã nhập xong, chỉ chọn bằng LLM. Không có
 * ngân sách Apify; phanh bản ghi/token nằm trong `selectRecords`. Nguồn đã lưu
 * trữ hoặc bản khai bị từ chối thì không chọn.
 */
async function runSelectJob(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  job: Job,
  now: Date,
): Promise<RunOutcome> {
  const sourceId = job.source_id;
  const leaseToken = job.lease_token;
  if (!leaseToken) throw new Error(`Việc ${job.id} không có lease_token sau khi claim`);
  const blocked = (reason: string): RunOutcome => {
    markDead(db, job, reason, now);
    return {
      sourceId: sourceId ?? '(không rõ)',
      status: 'blocked',
      records: 0,
      costMicroUsd: null,
      reasons: [reason],
    };
  };
  if (!sourceId) return blocked('missing_source');
  if (!deps.selectRunner) return blocked('missing_select_runner');
  const source = getSourceRow(db, sourceId);
  if (!source) return blocked('unknown_source');
  if (source.archived_at !== null) return blocked('source_archived');
  if (source.config_rejected_at !== null) return blocked('source_rejected');

  const clock = deps.clock ?? (() => now);
  const workerId = deps.workerId ?? 'worker';
  const ownerToken = deps.ownerToken ?? workerId;
  const heartbeatMs = deps.heartbeatMs ?? DEFAULT_HEARTBEAT_MS;
  let leaseLost = false;
  const timer = setInterval(() => {
    const at = clock();
    if (!heartbeat(db, job.id, leaseToken, at)) leaseLost = true;
    beat(db, workerId, at, ownerToken);
  }, heartbeatMs);
  timer.unref();

  try {
    const runId = runIdFromPayload(job);
    const result = await deps.selectRunner(db, {
      sourceId,
      runId,
    });
    clearInterval(timer);
    if (leaseLost) {
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'lease_lost',
          dedupeKey: `lease_lost:${job.id}`,
          text: `Nguồn ${sourceId}: mất hạn thuê việc ${job.id}, không đánh dấu chọn xong`,
        },
        clock(),
      );
      return {
        sourceId,
        status: 'error',
        records: 0,
        selected: result.selected,
        quarantined: result.quarantined,
        costMicroUsd: 0,
      };
    }
    complete(db, job.id, leaseToken, [], clock());

    // Đăng tự động ngay sau khi chọn (Agentic first): không có bước người
    // duyệt. Lỗi đăng không làm hỏng việc `select` — đề xuất đã có trạng thái
    // riêng (`published` / `compose_deferred` / `publish_failed` + lý do).
    let published = 0;
    let deduped = 0;
    let deferred = 0;
    let failed = 0;
    // Công tắc `auto_publish` của nguồn (`worker switch <nguồn> auto_publish on|off`)
    // quyết định có tự đăng sau `select` hay không; tắt thì đề xuất chờ ở `proposed`
    // cho tới khi bật hay chạy tay `worker publish`.
    const autoPublish =
      (
        db.prepare('SELECT auto_publish FROM source_switch WHERE source_id = ?').get(sourceId) as
          | { auto_publish: number }
          | undefined
      )?.auto_publish === 1;
    if (deps.publishRunner && runId && !autoPublish) {
      deps.log?.(`[publish] ${sourceId}/${runId}: công tắc auto_publish tắt, đề xuất chờ ở proposed`);
    }
    if (deps.publishRunner && runId && autoPublish) {
      try {
        const pub = await deps.publishRunner(db, {
          sourceId,
          runId,
          limit: cfg.select.maxPublishPerBatch ?? 20,
        });
        published = pub.published;
        deduped = pub.deduped;
        deferred = pub.deferred;
        failed = pub.failed;
        deps.log?.(
          `[publish] ${sourceId}/${runId}: đăng ${pub.published}, gộp ${pub.deduped}, ` +
            `hoãn ${pub.deferred}, lỗi ${pub.failed}` +
            (pub.tokensIn + pub.tokensOut > 0
              ? `, ${pub.tokensIn + pub.tokensOut} token`
              : ''),
        );
      } catch (error) {
        deps.log?.(
          `[publish] ${sourceId}/${runId}: lỗi bước đăng: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    if (result.stoppedReason === 'max_tokens_per_day') {
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'select_token_cap',
          dedupeKey: `select_token_cap:${sourceId}:${vnDay(clock(), cfg.timezone)}`,
          text: `Nguồn ${sourceId}: chọn tin dừng vì hết trần token trong ngày; giữ hàng chờ, không đăng`,
        },
        clock(),
      );
    }
    deps.log?.(
      `[select] ${sourceId}/${result.runId}: ${result.selected} đề xuất, ` +
        `${result.quarantined} cách ly`,
    );
    return {
      sourceId,
      status: 'done',
      records: 0,
      selected: result.selected,
      quarantined: result.quarantined,
      published,
      deduped,
      deferred,
      failed,
      costMicroUsd: 0,
    };
  } catch (error) {
    clearInterval(timer);
    const failure = fail(db, job.id, leaseToken, error, clock());
    safeNotify(
      db,
      cfg,
      deps,
      failure.status === 'dead'
        ? {
            kind: 'job_dead',
            dedupeKey: `job_dead:${job.id}`,
            text: `Nguồn ${sourceId}: việc select ${job.id} thất bại sau ${job.attempts} lần, không thử lại`,
          }
        : {
            kind: 'select_error',
            dedupeKey: `select_error:${sourceId}:${vnDay(clock(), cfg.timezone)}`,
            text: `Nguồn ${sourceId} lỗi chọn tin lần ${job.attempts}; hàng việc sẽ thử lại`,
          },
      clock(),
    );
    return { sourceId, status: 'error', records: 0, costMicroUsd: 0 };
  }
}

/**
 * Một vòng nhận việc `fetch`: claim → cổng lại → giữ chỗ ngân sách → nhịp sống
 * trong lúc chạy → settle → ghi sức khoẻ → xong. Lỗi runner thì trả việc về
 * hàng với lùi dần; cổng/ngân sách chặn thì việc thành `dead` kèm lý do và
 * khoản giữ chỗ cũ (nếu có) được trả lại vì chắc chắn không phát sinh chi phí.
 */
export async function runOnce(
  db: Db,
  cfg: WorkerConfig,
  deps: RunDeps,
  now: Date,
): Promise<RunOnceResult> {
  const workerId = deps.workerId ?? 'worker';
  const ownerToken = deps.ownerToken ?? workerId;
  const clock = deps.clock ?? (() => now);
  const heartbeatMs = deps.heartbeatMs ?? DEFAULT_HEARTBEAT_MS;
  const runs: RunOutcome[] = [];
  const kinds = ['fetch'];
  if (deps.recordsRunner) kinds.push('records');
  if (deps.selectRunner) kinds.push('select');

  for (let i = 0; i < MAX_JOBS_PER_CALL; i += 1) {
    // Đã có tín hiệu dừng: không nhận việc mới; việc đang chạy đã trả về trước vòng này.
    if (deps.shouldStop?.()) break;
    const tick = clock(); // giờ mới mỗi vòng: lượt chạy dài không dùng mốc cũ cho hạn thuê, cổng, ngân sách
    const job = claim(db, { workerId, kinds }, tick);
    if (!job) break;
    if (job.kind === 'records') {
      runs.push(await runRecordsJob(db, cfg, deps, job, clock()));
      continue;
    }
    if (job.kind === 'select') {
      runs.push(await runSelectJob(db, cfg, deps, job, clock()));
      continue;
    }
    const leaseToken = job.lease_token;
    if (!leaseToken) throw new Error(`Việc ${job.id} không có lease_token sau khi claim`);
    const sourceId = job.source_id;
    if (!sourceId) {
      releaseReservation(db, job.id, clock(), leaseToken);
      markDead(db, job, 'missing_source', clock());
      runs.push({ sourceId: '(không rõ)', status: 'blocked', records: 0, costMicroUsd: null, reasons: ['missing_source'] });
      continue;
    }

    const gate = checkGates(db, sourceId, cfg, tick, 'run');
    if (!gate.allowed) {
      const reason = `gate:${gate.reasons.join(',')}`;
      // Trả khoản giữ chỗ TRƯỚC khi xoá lease_token: hàm trả kiểm token của
      // khoản giữ chỗ hoặc (khi khoản cũ) việc đang running thuộc worker này.
      releaseReservation(db, job.id, clock(), leaseToken);
      markDead(db, job, reason, clock());
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'gate_blocked',
          dedupeKey: `gate:${sourceId}:${gate.reasons.join(',')}:${vnDay(clock(), cfg.timezone)}`,
          text: `Nguồn ${sourceId} bị cổng chặn khi chạy: ${gate.reasons.join(', ')}`,
        },
        clock(),
      );
      runs.push({ sourceId, status: 'blocked', records: 0, costMicroUsd: null, reasons: gate.reasons });
      continue;
    }

    const reservation = reserve(db, job, sourceId, cfg, tick);
    if (!reservation.ok) {
      releaseReservation(db, job.id, clock(), leaseToken);
      markDead(db, job, reservation.reason, clock());
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'budget_blocked',
          dedupeKey: `budget_blocked:${sourceId}:${reservation.reason}:${vnDay(clock(), cfg.timezone)}`,
          text:
            reservation.reason === 'budget_no_cap'
              ? `Nguồn ${sourceId} không chạy: actor Apify chưa đặt trần ngày/tháng`
              : `Nguồn ${sourceId} không chạy: hết ngân sách`,
        },
        clock(),
      );
      runs.push({
        sourceId,
        status: 'budget',
        records: 0,
        costMicroUsd: null,
        reasons: [reservation.reason],
      });
      continue;
    }

    // Mất hạn thuê giữa lúc chạy: vẫn chốt tiền (đã chi là thật) và ghi sức khoẻ,
    // nhưng KHÔNG complete việc (worker khác đã thu hồi) và báo người vận hành.
    let leaseLost = false;
    const timer = setInterval(() => {
      const at = clock();
      if (!heartbeat(db, job.id, leaseToken, at)) leaseLost = true;
      beat(db, workerId, at, ownerToken);
    }, heartbeatMs);
    timer.unref();

    let fetched: FetchRunnerResult;
    try {
      fetched = await deps.fetchRunner(sourceId, {
        maxTotalChargeUsd: reservation.maxTotalChargeUsd,
      });
    } catch (error) {
      clearInterval(timer);
      const message = error instanceof Error ? error.message : String(error);
      const fetchError = error instanceof FetchError ? error : null;

      // Script tự chặn vì trần chi (mã 2): kết quả ngân sách, không phải lỗi
      // nguồn. Trả khoản giữ chỗ, đánh dấu việc chết kèm lý do, không hạ sức khoẻ.
      if (fetchError?.capBlocked) {
        releaseReservation(db, job.id, clock(), leaseToken);
        markDead(db, job, 'cap_blocked', clock());
        safeNotify(
          db,
          cfg,
          deps,
          {
            kind: 'budget_blocked',
            dedupeKey: `budget_blocked:${sourceId}:cap_blocked:${vnDay(clock(), cfg.timezone)}`,
            text: `Nguồn ${sourceId} không chạy: script từ chối trần chi (mã 2)`,
          },
          clock(),
        );
        runs.push({
          sourceId,
          status: 'budget',
          records: 0,
          costMicroUsd: null,
          reasons: ['cap_blocked'],
        });
        continue;
      }

      // Chỉ giữ khoản giữ chỗ khi nhà cung cấp có thể đã tính tiền. Lỗi chắc
      // chắn trước khi gọi mạng (mã cấu hình, script không chạy được) thì trả lại.
      const billable = fetchError === null ? true : fetchError.billable;
      const partial = fetchError?.result ?? null;
      if (billable) {
        // Chi phí chưa rõ: giữ `held` (tính như đã tiêu hết hạn mức) và gắn
        // danh tính lần thử (run_id + mã nhà cung cấp) để `settle-cost` chốt
        // đúng lần chạy, không đoán theo việc.
        settle(db, job.id, null, clock(), leaseToken, {
          runId: partial?.runId ?? null,
          providerRunIds: partial?.providerRunIds ?? null,
        });
      } else {
        releaseReservation(db, job.id, clock(), leaseToken);
      }
      const health = recordRun(
        db,
        sourceId,
        {
          ok: false,
          records: 0,
          error: message,
          runId: partial?.runId ?? null,
          // Chi phí chưa rõ để `pending` (settle-cost đọc lại), không ghi 0.
          costMicroUsd: billable ? undefined : 0,
          providerRunIds: partial?.providerRunIds ?? null,
          jobId: job.id,
        },
        clock(),
        cfg,
      );
      if (health.pauseReason !== null) {
        notifyPause(db, cfg, deps, sourceId, health.pauseReason, clock());
      }
      if (leaseLost) {
        safeNotify(
          db,
          cfg,
          deps,
          {
            kind: 'lease_lost',
            dedupeKey: `lease_lost:${job.id}`,
            text: `Nguồn ${sourceId}: mất hạn thuê việc ${job.id} khi đang chạy lỗi`,
          },
          clock(),
        );
      } else if (billable) {
        // Đã có thể bị thu tiền: KHÔNG tự thử lại (mỗi lần thử có thể chi
        // thêm và khoản giữ chỗ cũ đang giữ hạn mức). Việc chết chờ người đối
        // chiếu chi phí rồi `settle-cost` hoặc `worker retry <việc> --by <tên>`.
        markDead(db, job, 'billable_unknown', clock());
        safeNotify(
          db,
          cfg,
          deps,
          {
            kind: 'job_dead_billable',
            dedupeKey: `job_dead_billable:${job.id}`,
            text:
              `Nguồn ${sourceId}: việc ${job.id} lỗi sau khi có thể đã bị thu tiền; ` +
              'giữ khoản giữ chỗ và không tự thử lại. Đối chiếu chi phí (settle-cost) ' +
              'rồi thử lại bằng tay nếu cần.',
          },
          clock(),
        );
      } else {
        const failure = fail(db, job.id, leaseToken, error, clock());
        if (failure.status === 'dead') {
          safeNotify(
            db,
            cfg,
            deps,
            {
              kind: 'job_dead',
              dedupeKey: `job_dead:${job.id}`,
              text: `Nguồn ${sourceId}: việc ${job.id} thất bại sau ${job.attempts} lần, không thử lại`,
            },
            clock(),
          );
        } else {
          safeNotify(
            db,
            cfg,
            deps,
            {
              kind: 'run_error',
              dedupeKey: `run_error:${sourceId}:${vnDay(clock(), cfg.timezone)}`,
              text: `Nguồn ${sourceId} lỗi lần ${job.attempts}; hàng việc sẽ thử lại`,
            },
            clock(),
          );
        }
      }
      runs.push({ sourceId, status: 'error', records: 0, costMicroUsd: null });
      continue;
    }
    clearInterval(timer);

    const finishedAt = clock();
    const settled = settle(db, job.id, fetched.costMicroUsd, finishedAt, leaseToken, {
      runId: fetched.runId ?? null,
      providerRunIds: fetched.providerRunIds ?? null,
    });
    if (settled.status === 'settled' && settled.overAllowance) {
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'over_allowance',
          dedupeKey: `over_allowance:${sourceId}:${vnDay(finishedAt, cfg.timezone)}`,
          text:
            `Nguồn ${sourceId}: chi thật ${usd(settled.amountMicroUsd)} vượt khoản giữ chỗ ` +
            `đã cấp cho việc ${job.id}`,
        },
        finishedAt,
      );
    }
    const health = recordRun(
      db,
      sourceId,
      {
        ok: true,
        records: fetched.records,
        costMicroUsd: fetched.costMicroUsd,
        runId: fetched.runId ?? null,
        fetchedCount: fetched.fetched ?? null,
        duplicateCount: fetched.duplicates ?? null,
        actorId: fetched.actorId ?? null,
        actorBuild: fetched.actorBuild ?? null,
        providerRunIds: fetched.providerRunIds ?? null,
        jobId: job.id,
      },
      finishedAt,
      cfg,
    );
    if (health.pauseReason !== null) {
      notifyPause(db, cfg, deps, sourceId, health.pauseReason, finishedAt);
    }
    if (leaseLost) {
      safeNotify(
        db,
        cfg,
        deps,
        {
          kind: 'lease_lost',
          dedupeKey: `lease_lost:${job.id}`,
          text: `Nguồn ${sourceId}: mất hạn thuê việc ${job.id}, không đánh dấu xong`,
        },
        finishedAt,
      );
    } else {
      // Đặt tiếp `records` trong CÙNG giao dịch với complete: sập giữa chừng
      // không mất chuỗi. Chỉ đặt khi runner records có mặt và script đã ghi mã lần chạy.
      const next =
        deps.recordsRunner && fetched.runId
          ? [
              {
                kind: 'records',
                sourceId,
                idemKey: `records:${sourceId}:${fetched.runId}`,
                payload: { runId: fetched.runId },
                runAfter: finishedAt,
              },
            ]
          : [];
      complete(db, job.id, leaseToken, next, finishedAt);
    }
    runs.push({
      sourceId,
      status: 'done',
      records: fetched.records,
      costMicroUsd: fetched.costMicroUsd,
    });
  }

  if (runs.length === 0) return { runs, summarySent: false };

  const at = clock();
  const day = vnDay(at, cfg.timezone);
  const records = runs.reduce((sum, run) => sum + run.records, 0);
  const systemSpend = spent(db, { sourceId: null, now: at, timeZone: cfg.timezone });
  const summarySent = safeNotify(
    db,
    cfg,
    deps,
    {
      kind: 'daily_summary',
      dedupeKey: `daily_summary:${day}`,
      text:
        `Tóm tắt ${day}: ${runs.length} lượt chạy, ${records} bản ghi; ` +
        `chi phí ngày đã chi ${usd(systemSpend.day.settledMicroUsd)}, ` +
        `đang giữ chỗ ${usd(systemSpend.day.heldMicroUsd)}; ` +
        `tháng đã chi ${usd(systemSpend.month.settledMicroUsd)}, ` +
        `đang giữ chỗ ${usd(systemSpend.month.heldMicroUsd)}`,
    },
    at,
  );

  for (const alert of budgetAlerts(db, cfg, at)) {
    const periodKey = alert.period === 'day' ? day : vnMonth(at, cfg.timezone);
    const label = alert.sourceId ? `Nguồn ${alert.sourceId}` : 'Toàn hệ thống';
    safeNotify(
      db,
      cfg,
      deps,
      {
        kind: 'budget_alert',
        dedupeKey: `budget:${alert.scope}:${alert.sourceId ?? 'system'}:${alert.period}:${periodKey}`,
        text:
          `${label} đã dùng ${alert.pct.toFixed(0)}% trần ` +
          `${alert.period === 'day' ? 'ngày' : 'tháng'} (tính cả giữ chỗ: ` +
          `đã chi ${usd(alert.settledMicroUsd)}, đang giữ chỗ ${usd(alert.heldMicroUsd)})`,
      },
      at,
    );
  }

  return { runs, summarySent };
}
