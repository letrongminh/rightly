import type { Db } from '../db/connect.ts';
import { listBudgetDeferrals, listRepairableDeferrals, markPipelineRetry } from '../compose/proposal.ts';
import {
  listCardsMissingKeyPoints,
  loadCardKeyPointRecords,
  markKeyPointsAttempt,
  storeCardKeyPoints,
  writeCardKeyPoints,
} from '../compose/key-points.ts';
import type { ComposeProposal } from '../compose/types.ts';
import { writeMissingBriefs } from '../publish/brief.ts';
import type { BriefDeps, BriefResult } from '../publish/brief.ts';
import { closeIssue } from '../publish/issue.ts';
import type { CloseResult } from '../publish/issue.ts';
import { listPublishCandidates, publishProposals } from '../publish/index.ts';
import type { PublishDeps } from '../publish/index.ts';
import { loadRunRecords } from '../select/records.ts';
import { selectRecords } from '../select/select.ts';
import type { Llm } from '../select/select.ts';
import type { WorkerConfig } from './config.ts';
import { acquireWorkerLock, beat, newOwnerToken, release } from './lock.ts';

/**
 * `worker pipeline` — một lượt chạy trọn đường ống trên dữ liệu ĐÃ có trong DB:
 *
 *  1. chọn tin cho mọi lần chạy nguồn chưa có lô chọn `ok` (không gọi nguồn ngoài);
 *  2. đăng mọi đề xuất `proposed` (có trần `limit` mỗi nguồn), rồi thử lại ĐÚNG MỘT
 *     lần các đề xuất hoãn vì lý do sửa được (length/voice/shape);
 *  3. chốt số nếu đã tới giờ chốt (hoặc `--close-issue`);
 *  4. viết tiêu đề + phần mở cho số đã chốt còn thiếu.
 *
 * Mỗi bước idempotent nên chạy lại không nhân đôi thẻ, không đổi số đã chốt. Lỗi
 * một nguồn không làm dừng cả lượt: lỗi được ghi vào dòng của nguồn đó rồi đi
 * tiếp. Khoá worker dùng chung với worker chạy nền: hai pipeline (hoặc pipeline
 * chen giữa worker) không chạy cùng lúc.
 */

export interface PipelineDeps {
  selectLlm: Llm;
  /** Đăng: vai Viết + Auditor + cấu hình compose; `now` bị ghi đè bởi mốc của lượt. */
  publish: PublishDeps;
  brief: BriefDeps;
  cfg: WorkerConfig;
  now?: Date;
  /** `--replay`: tuổi tin tính theo lúc lần chạy nguồn kết thúc, thẻ giữ ngày nguồn. */
  replay?: boolean;
  /** `--close-issue`: chốt số ngay, không chờ giờ chốt. */
  closeIssueNow?: boolean;
  sourceId?: string | null;
  /** Trần số đề xuất đăng/thử lại mỗi nguồn; mặc định 20. */
  limit?: number;
  log?: (message: string) => void;
  /** Chỉ test: bỏ qua khoá worker. */
  skipLock?: boolean;
  /** Sau mỗi lượt chọn: gộp sản phẩm về công ty mẹ (worker truyền vào; test bỏ trống). */
  afterSelect?: (runId: string) => Promise<void>;
  workerId?: string;
  ownerToken?: string;
}

export interface PipelineSourceStats {
  sourceId: string;
  runs: number;
  selected: number;
  published: number;
  deduped: number;
  deferred: Record<string, number>;
  failed: number;
  tokens: number;
  errors: string[];
}

export interface PipelineResult {
  sources: PipelineSourceStats[];
  issue: CloseResult | null;
  briefs: BriefResult[];
  /** Việc viết Ý chính cho thẻ còn thiếu ở bước (c2). */
  keyPoints: {
    cards: number;
    written: number;
    empty: number;
    failed: number;
    skipped: number;
  };
  errors: string[];
}

export class PipelineLockedError extends Error {
  readonly lockedBy: string | null;
  constructor(lockedBy: string | null) {
    super(`pipeline: worker đang giữ khoá${lockedBy ? ` (${lockedBy})` : ''}, không chạy chồng`);
    this.name = 'PipelineLockedError';
    this.lockedBy = lockedBy;
  }
}

interface SourceRow {
  id: string;
  config_json: string;
}

interface RunRow {
  id: string;
  source_id: string;
  started_at: string;
  finished_at: string | null;
}

function feedOff(row: SourceRow): boolean {
  try {
    const parsed = JSON.parse(row.config_json) as { feed?: unknown };
    return parsed.feed === false;
  } catch {
    return true;
  }
}

function emptyStats(sourceId: string): PipelineSourceStats {
  return {
    sourceId,
    runs: 0,
    selected: 0,
    published: 0,
    deduped: 0,
    deferred: {},
    failed: 0,
    tokens: 0,
    errors: [],
  };
}

function bump(map: Record<string, number>, key: string): void {
  map[key] = (map[key] ?? 0) + 1;
}

/** Mốc của lần chạy nguồn: lúc kết thúc, chưa có thì lúc bắt đầu. */
function runAsOf(db: Db, runId: string): Date | null {
  const row = db
    .prepare('SELECT finished_at, started_at FROM source_run WHERE id = ?')
    .get(runId) as { finished_at: string | null; started_at: string | null } | undefined;
  const iso = row?.finished_at ?? row?.started_at;
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Các lần chạy còn bản ghi hiện hành nhưng chưa có lô chọn `ok`. */
function unselectedRuns(db: Db, sourceId: string): RunRow[] {
  return db
    .prepare(
      `SELECT r.id, r.source_id, r.started_at, r.finished_at
         FROM source_run r
        WHERE r.source_id = ?
          AND EXISTS (
            SELECT 1 FROM source_record sr
             WHERE sr.run_id = r.id AND sr.is_latest = 1
          )
          AND NOT EXISTS (
            SELECT 1 FROM select_batch b WHERE b.run_id = r.id AND b.status = 'ok'
          )
        ORDER BY r.started_at ASC, r.id ASC`,
    )
    .all(sourceId) as RunRow[];
}

function touch(db: Db, workerId: string, ownerToken: string): void {
  if (!beat(db, workerId, new Date(), ownerToken)) {
    throw new Error('pipeline: mất khoá worker giữa lượt chạy, dừng để không chạy chồng');
  }
}

export async function runPipeline(db: Db, deps: PipelineDeps): Promise<PipelineResult> {
  const now = deps.now ?? new Date();
  const limit = deps.limit ?? 20;
  const log = deps.log ?? (() => undefined);
  const workerId = deps.workerId ?? process.env.RIGHTLY_WORKER_ID ?? 'worker-main';
  const ownerToken = deps.ownerToken ?? newOwnerToken();
  const result: PipelineResult = {
    sources: [],
    issue: null,
    briefs: [],
    keyPoints: { cards: 0, written: 0, empty: 0, failed: 0, skipped: 0 },
    errors: [],
  };

  if (!deps.skipLock) {
    const lock = acquireWorkerLock(db, workerId, now, { ownerToken });
    if (!lock.ok) throw new PipelineLockedError(lock.lockedBy ?? null);
  }

  try {
    const sources = db
      .prepare(
        `SELECT id, config_json FROM source
          WHERE archived_at IS NULL AND config_rejected_at IS NULL
          ORDER BY id`,
      )
      .all() as SourceRow[];
    const wanted =
      deps.sourceId === undefined || deps.sourceId === null
        ? sources
        : sources.filter((source) => source.id === deps.sourceId);
    if (deps.sourceId && wanted.length === 0) {
      throw new Error(`pipeline: không có nguồn "${deps.sourceId}" đang hoạt động`);
    }

    const statsBySource = new Map<string, PipelineSourceStats>();
    for (const source of wanted) statsBySource.set(source.id, emptyStats(source.id));
    const heartbeat = (): void => {
      if (!deps.skipLock) touch(db, workerId, ownerToken);
    };

    // (b) chọn tin cho từng lần chạy chưa chọn; lỗi một nguồn không dừng cả lượt.
    for (const source of wanted) {
      heartbeat();
      const stats = statsBySource.get(source.id) as PipelineSourceStats;
      if (feedOff(source)) {
        log(`[pipeline] ${source.id}: khai "feed": false, bỏ qua bước chọn`);
        continue;
      }
      const runs = unselectedRuns(db, source.id);
      for (const run of runs) {
        try {
          const records = loadRunRecords(db, source.id, run.id, { latestOnly: true });
          if (records.length === 0) continue;
          const selected = await selectRecords(
            db,
            { sourceId: source.id, runId: run.id, records },
            {
              llm: deps.selectLlm,
              select: deps.cfg.select,
              compose: deps.cfg.compose,
              packId: 'tu-van-ai',
              now,
              log,
            },
          );
          stats.runs += 1;
          stats.selected += selected.selected.length;
          if (deps.afterSelect) await deps.afterSelect(run.id);
          stats.tokens += selected.tokensIn + selected.tokensOut;
          if (selected.stoppedReason === 'llm_error') {
            stats.errors.push(`chọn ${run.id}: LLM lỗi, dừng các lần chạy sau của nguồn`);
            stats.failed += 1;
            break;
          }
          if (selected.stoppedReason === 'max_tokens_per_day') {
            log(`[pipeline] ${source.id}: hết trần token trong ngày, giữ các lần chạy sau cho lượt kế`);
            break;
          }
        } catch (error) {
          stats.errors.push(
            `chọn ${run.id}: ${error instanceof Error ? error.message : String(error)}`,
          );
          stats.failed += 1;
          break;
        }
      }
    }

    // (c) đăng đề xuất `proposed` rồi thử lại MỘT lần đề xuất hoãn sửa được.
    const asOfCache = new Map<string, Date | null>();
    const asOfOf = (proposal: ComposeProposal): Date | null => {
      if (!asOfCache.has(proposal.runId)) asOfCache.set(proposal.runId, runAsOf(db, proposal.runId));
      return asOfCache.get(proposal.runId) ?? null;
    };
    const publishNow = (extra: Partial<PublishDeps> = {}): PublishDeps => ({
      ...deps.publish,
      now,
      ...(deps.replay
        ? {
            replay: true,
            eventAgeAsOf: asOfOf,
            publishedAtOf: (proposal: ComposeProposal) => asOfOf(proposal)?.toISOString() ?? null,
          }
        : {}),
      ...extra,
    });

    for (const source of wanted) {
      heartbeat();
      const stats = statsBySource.get(source.id) as PipelineSourceStats;
      try {
        // Chụp danh sách thử lại TRƯỚC khi đăng: đề xuất vừa hoãn trong chính lượt
        // này để lượt sau thử, đúng "thử lại một lần ở lần chạy kế". Trần `limit`
        // là trần CẢ HAI việc của nguồn trong lượt này.
        const proposals = listPublishCandidates(db, { sourceId: source.id, limit });
        // Hoãn vì hết ngân sách: viết lại như đề xuất mới, không tốn lượt thử lại.
        const budgetRetries = listBudgetDeferrals(db, {
          sourceId: source.id,
          limit: Math.max(0, limit - proposals.length),
        });
        proposals.push(...budgetRetries);
        if (budgetRetries.length > 0) {
          log(`[pipeline] ${source.id}: viết lại ${budgetRetries.length} đề xuất hoãn vì hết ngân sách`);
        }
        const retries = listRepairableDeferrals(db, {
          sourceId: source.id,
          limit: Math.max(0, limit - proposals.length),
        });

        if (proposals.length > 0) {
          const summary = await publishProposals(db, proposals, publishNow());
          for (const item of summary.results) {
            if (item.status === 'published') stats.published += 1;
            else if (item.status === 'deduped') stats.deduped += 1;
            else if (item.status === 'compose_deferred') {
              bump(stats.deferred, item.reason ?? 'không rõ');
            } else {
              stats.failed += 1;
              stats.errors.push(
                `đăng đề xuất #${item.proposalId ?? '?'}: ${item.reason ?? 'không rõ'}`,
              );
            }
          }
          stats.tokens += summary.tokensIn + summary.tokensOut;
        }

        if (retries.length > 0) {          const claimed = retries.filter((proposal) =>
            proposal.id === null ? false : markPipelineRetry(db, proposal.id),
          );
          if (claimed.length > 0) {
            log(`[pipeline] ${source.id}: thử lại ${claimed.length} đề xuất hoãn sửa được`);
            const summary = await publishProposals(db, claimed, publishNow({ firstTemperature: 0.6 }));
            for (const item of summary.results) {
              if (item.status === 'published') stats.published += 1;
              else if (item.status === 'deduped') stats.deduped += 1;
              else if (item.status === 'compose_deferred') {
                bump(stats.deferred, item.reason ?? 'không rõ');
              } else {
                stats.failed += 1;
                stats.errors.push(
                  `thử lại đề xuất #${item.proposalId ?? '?'}: ${item.reason ?? 'không rõ'}`,
                );
              }
            }
            stats.tokens += summary.tokensIn + summary.tokensOut;
          }
        }
      } catch (error) {
        stats.errors.push(
          `đăng: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // (c2) viết Ý chính cho thẻ còn thiếu (thẻ vừa đăng và thẻ cũ chưa có khối này).
    heartbeat();
    try {
      const cards = listCardsMissingKeyPoints(db, { limit });
      for (const card of cards) {
        heartbeat();
        result.keyPoints.cards += 1;
        try {
          const records = loadCardKeyPointRecords(db, card);
          const written = await writeCardKeyPoints(db, card, records, {
            llm: deps.publish.llm,
            auditorLlm: deps.publish.auditorLlm,
            auditorModel: deps.publish.auditorModel,
            modelVersion: deps.publish.modelVersion,
            now,
            compose: deps.publish.compose ?? deps.cfg.compose,
            config: deps.publish.config,
            contentRoot: deps.publish.contentRoot,
            log,
          });
          if (written.status === 'ok') {
            storeCardKeyPoints(db, card.id, written.keyPoints, {
              modelVersion: written.modelVersion,
              now,
            });
            if (written.keyPoints.length > 0) {
              result.keyPoints.written += 1;
            } else {
              result.keyPoints.empty += 1;
            }
          } else if (written.status === 'skipped') {
            result.keyPoints.skipped += 1;
            // Hết ngân sách: các thẻ sau cũng vậy, dừng lượt này.
            if (written.reason === 'budget') break;
          } else {
            result.keyPoints.failed += 1;
            markKeyPointsAttempt(db, card.id);
            log(`[pipeline] thẻ ${card.id}: chưa viết được Ý chính (${written.status}: ${written.reason ?? '—'})`);
          }
        } catch (error) {
          result.keyPoints.failed += 1;
          try {
            markKeyPointsAttempt(db, card.id);
          } catch {
            // thẻ bị gỡ giữa lượt: bỏ qua
          }
          const message = error instanceof Error ? error.message : String(error);
          log(`[pipeline] thẻ ${card.id}: lỗi viết Ý chính: ${message}`);
        }
      }
      if (result.keyPoints.cards > 0) {
        log(
          `[pipeline] Ý chính: ${result.keyPoints.written} thẻ có ý · ` +
            `${result.keyPoints.empty} rỗng · ${result.keyPoints.failed} lỗi · ` +
            `${result.keyPoints.skipped} bỏ qua`,
        );
      }
    } catch (error) {
      result.errors.push(
        `viết Ý chính: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    // (d) chốt số nếu tới giờ hoặc được yêu cầu.
    heartbeat();
    try {
      result.issue = closeIssue(db, deps.cfg, now, {
        force: deps.closeIssueNow === true,
        actor: 'pipeline',
      });
      if (result.issue.status === 'closed') {
        log(`[pipeline] chốt số #${result.issue.issueNo} (${result.issue.cardIds.length} tin)`);
      }
    } catch (error) {
      result.errors.push(
        `chốt số: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    // (e) viết bản tin cho số đã chốt còn thiếu.
    heartbeat();
    try {
      result.briefs = await writeMissingBriefs(db, { ...deps.brief, now });
      for (const brief of result.briefs) {
        if (brief.status === 'written') {
          log(`[pipeline] số #${brief.issueNo}: đã viết tiêu đề + phần mở`);
        } else if (brief.status === 'failed') {
          result.errors.push(`viết bản tin số #${brief.issueNo}: ${brief.issues.join('; ')}`);
        }
      }
    } catch (error) {
      result.errors.push(
        `viết bản tin: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    result.sources = wanted.map((source) => statsBySource.get(source.id) as PipelineSourceStats);
    return result;
  } finally {
    if (!deps.skipLock) release(db, workerId, ownerToken);
  }
}
