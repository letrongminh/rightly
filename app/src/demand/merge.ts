import type { Db } from '../db/connect.ts';
import { insertAudit, insertCostEvent } from '../db/repo.ts';
import type { Llm } from '../select/select.ts';
import { vnDay } from '../worker/time.ts';
import { recordDemandBatch, resolveDemandConfig, demandTokensSpentToday } from './assign.ts';
import type { DemandConfig } from '../worker/config.ts';
import { buildMergePrompt, extractJson, MAX_CLUSTERS_PER_KIND } from './prompt.ts';
import type { ClusterOption } from './prompt.ts';
import type { DemandClusterRow, DemandKind } from './types.ts';

/**
 * Việc 2 (phần gộp): LLM đề xuất các cặp cụm cùng loại trùng nghĩa; máy kiểm
 * lại (cùng kind, cả hai còn sống, khác nhau) rồi mới gộp. Gộp = chuyển tín
 * hiệu sang cụm giữ lại, đánh dấu `merged_into`, ghi `audit_log` qua
 * `insertAudit` (không INSERT tay: bảng có chuỗi băm).
 */

export interface DemandMergeOptions {
  llm: Llm;
  now?: Date;
  config?: Partial<DemandConfig>;
  /** `true` mới gộp thật; mặc định chỉ xem trước. */
  apply?: boolean;
  model?: string;
  actor?: string;
  log?: (message: string) => void;
}

export interface MergeProposal {
  kind: DemandKind;
  keepId: string;
  mergeId: string;
  keepLabel: string;
  mergeLabel: string;
  reason: string;
}

export interface DemandMergeResult {
  proposals: MergeProposal[];
  applied: MergeProposal[];
  signalsMoved: number;
  tokensIn: number;
  tokensOut: number;
  stoppedReason: 'max_tokens_per_day' | 'llm_error' | null;
}

interface ClusterRow extends DemandClusterRow {}

function readLive(db: Db, kind: DemandKind): ClusterRow[] {
  return db
    .prepare(
      `SELECT id, kind, label, slug, created_at, updated_at, merged_into
         FROM demand_cluster
        WHERE merged_into IS NULL AND kind = ?
        ORDER BY label, id`,
    )
    .all(kind) as ClusterRow[];
}

function readCluster(db: Db, id: string): ClusterRow | null {
  const row = db
    .prepare(
      `SELECT id, kind, label, slug, created_at, updated_at, merged_into
         FROM demand_cluster WHERE id = ?`,
    )
    .get(id) as ClusterRow | undefined;
  return row ?? null;
}

interface RawMerge {
  keep?: unknown;
  merge?: unknown;
  reason?: unknown;
}

/**
 * Gộp một cụm vào cụm khác. Tín hiệu của cụm bị gộp được đánh dấu
 * `merged_from` để `splitCluster` trả về đúng chỗ (một tầng: lần gộp sau ghi
 * đè cụm gốc gần nhất).
 */
export function mergeClusterInto(
  db: Db,
  input: { keepId: string; mergeId: string; reason?: string | null; actor?: string; now?: Date },
): { kind: DemandKind; signalsMoved: number } {
  const now = input.now ?? new Date();
  if (Number.isNaN(now.getTime())) throw new Error('demand merge: mốc now không hợp lệ');
  const nowIso = now.toISOString();
  const keep = readCluster(db, input.keepId);
  const merge = readCluster(db, input.mergeId);
  if (!keep) throw new Error(`Không có cụm giữ lại ${input.keepId}`);
  if (!merge) throw new Error(`Không có cụm bị gộp ${input.mergeId}`);
  if (keep.id === merge.id) throw new Error('Không gộp cụm với chính nó');
  if (keep.kind !== merge.kind) throw new Error(`Hai cụm khác loại (${keep.kind} ≠ ${merge.kind})`);
  if (keep.merged_into !== null || merge.merged_into !== null) {
    throw new Error('Cụm đã bị gộp trước đó; chạy `demand split` trước');
  }

  let signalsMoved = 0;
  db.transaction(() => {
    signalsMoved = db
      .prepare('UPDATE demand_signal SET cluster_id = ?, merged_from = ? WHERE cluster_id = ?')
      .run(keep.id, merge.id, merge.id).changes;
    db.prepare('UPDATE demand_cluster SET merged_into = ?, updated_at = ? WHERE id = ?').run(
      keep.id,
      nowIso,
      merge.id,
    );
    db.prepare('UPDATE demand_cluster SET updated_at = ? WHERE id = ?').run(nowIso, keep.id);
    insertAudit(db, {
      ts: nowIso,
      actor: input.actor ?? 'demand',
      action: 'demand_merge',
      objectType: 'demand_cluster',
      objectId: keep.id,
      detail: {
        keepId: keep.id,
        mergeId: merge.id,
        kind: keep.kind,
        signalsMoved,
        reason: input.reason ?? null,
      },
    });
  })();

  return { kind: keep.kind, signalsMoved };
}

/** Tách cụm đã bị gộp: trả tín hiệu về cụm gốc và xoá `merged_into`. */
export function splitCluster(
  db: Db,
  clusterId: string,
  input: { actor?: string; now?: Date } = {},
): { clusterId: string; from: string; signalsRestored: number } {
  const now = input.now ?? new Date();
  const nowIso = now.toISOString();
  const row = readCluster(db, clusterId);
  if (!row) throw new Error(`Không có cụm ${clusterId}`);
  if (row.merged_into === null) throw new Error(`Cụm ${clusterId} không bị gộp, không cần tách`);
  const target = readCluster(db, row.merged_into);
  if (!target) throw new Error(`Cụm ${clusterId} trỏ tới cụm không tồn tại ${row.merged_into}`);
  const clash = db
    .prepare('SELECT id FROM demand_cluster WHERE kind = ? AND slug = ? AND merged_into IS NULL AND id <> ?')
    .get(row.kind, row.slug, row.id) as { id: string } | undefined;
  if (clash) {
    throw new Error(
      `Không tách được: đã có cụm còn sống ${clash.id} cùng nhãn "${row.label}"; đổi nhãn cụm đó trước`,
    );
  }

  let signalsRestored = 0;
  db.transaction(() => {
    signalsRestored = db
      .prepare('UPDATE demand_signal SET cluster_id = ?, merged_from = NULL WHERE cluster_id = ? AND merged_from = ?')
      .run(clusterId, target.id, clusterId).changes;
    db.prepare('UPDATE demand_cluster SET merged_into = NULL, updated_at = ? WHERE id = ?').run(
      nowIso,
      clusterId,
    );
    insertAudit(db, {
      ts: nowIso,
      actor: input.actor ?? 'demand',
      action: 'demand_split',
      objectType: 'demand_cluster',
      objectId: clusterId,
      detail: { clusterId, from: target.id, signalsRestored },
    });
  })();

  return { clusterId, from: target.id, signalsRestored };
}

/** Chạy LLM đề xuất gộp cho mọi loại có từ hai cụm còn sống trở lên. */
export async function demandMerge(db: Db, options: DemandMergeOptions): Promise<DemandMergeResult> {
  const config = resolveDemandConfig(options.config);
  const now = options.now ?? new Date();
  if (Number.isNaN(now.getTime())) throw new Error('demand merge: mốc now không hợp lệ');
  const day = vnDay(now);
  const model = options.model ?? 'demand';
  const actor = options.actor ?? 'demand';
  const apply = options.apply === true;

  const result: DemandMergeResult = {
    proposals: [],
    applied: [],
    signalsMoved: 0,
    tokensIn: 0,
    tokensOut: 0,
    stoppedReason: null,
  };

  let tokensToday = demandTokensSpentToday(db, day);
  const mergedAway = new Set<string>();

  for (const kind of ['ask', 'buy', 'hire'] as const) {
    if (tokensToday >= config.maxTokensPerDay) {
      result.stoppedReason = 'max_tokens_per_day';
      break;
    }
    const clusters = readLive(db, kind).filter((cluster) => !mergedAway.has(cluster.id));
    if (clusters.length < 2) continue;
    const optionsList: ClusterOption[] = clusters
      .slice(0, MAX_CLUSTERS_PER_KIND)
      .map((cluster) => ({ id: cluster.id, label: cluster.label }));
    const prompt = buildMergePrompt(kind, optionsList);

    let text: string;
    let tokensIn: number;
    let tokensOut: number;
    try {
      const llmResult = await options.llm(prompt);
      text = llmResult.text;
      tokensIn = Number.isFinite(llmResult.tokensIn) ? Math.max(0, Math.trunc(llmResult.tokensIn)) : 0;
      tokensOut = Number.isFinite(llmResult.tokensOut) ? Math.max(0, Math.trunc(llmResult.tokensOut)) : 0;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      recordDemandBatch(db, {
        operation: 'merge',
        model,
        nRecords: clusters.length,
        tokensIn: 0,
        tokensOut: 0,
        status: 'error',
        error: message,
        now,
      });
      options.log?.(`[demand merge] LLM lỗi — ${message}`);
      result.stoppedReason = 'llm_error';
      break;
    }
    result.tokensIn += tokensIn;
    result.tokensOut += tokensOut;
    tokensToday += tokensIn + tokensOut;
    recordDemandBatch(db, {
      operation: 'merge',
      model,
      nRecords: clusters.length,
      tokensIn,
      tokensOut,
      status: 'ok',
      now,
    });

    let parsed: unknown;
    try {
      parsed = extractJson(text);
    } catch {
      options.log?.(`[demand merge] ${kind}: JSON hỏng, bỏ qua lượt này`);
      continue;
    }
    if (parsed === null || typeof parsed !== 'object' || !Array.isArray((parsed as { merges?: unknown }).merges)) {
      options.log?.(`[demand merge] ${kind}: sai khuôn, bỏ qua lượt này`);
      continue;
    }

    const byId = new Map(clusters.map((cluster) => [cluster.id, cluster]));
    for (const item of (parsed as { merges: unknown[] }).merges) {
      if (item === null || typeof item !== 'object') continue;
      const raw = item as RawMerge;
      const keepId = typeof raw.keep === 'string' ? raw.keep.trim() : '';
      const mergeId = typeof raw.merge === 'string' ? raw.merge.trim() : '';
      const keep = byId.get(keepId);
      const merge = byId.get(mergeId);
      // Bộ kiểm: cùng loại, cả hai còn sống, khác nhau, mỗi cụm chỉ bị gộp một lần.
      if (!keep || !merge || keep.id === merge.id) continue;
      if (keep.kind !== kind || merge.kind !== kind) continue;
      if (mergedAway.has(merge.id)) continue;
      const proposal: MergeProposal = {
        kind,
        keepId: keep.id,
        mergeId: merge.id,
        keepLabel: keep.label,
        mergeLabel: merge.label,
        reason: typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 300) : '',
      };
      result.proposals.push(proposal);
      if (!apply) continue;
      try {
        const moved = mergeClusterInto(db, {
          keepId: keep.id,
          mergeId: merge.id,
          reason: proposal.reason,
          actor,
          now,
        });
        mergedAway.add(merge.id);
        result.applied.push(proposal);
        result.signalsMoved += moved.signalsMoved;
      } catch (error) {
        options.log?.(
          `[demand merge] bỏ cặp ${keep.id} ← ${merge.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  const totalTokens = result.tokensIn + result.tokensOut;
  if (totalTokens > 0) {
    insertCostEvent(db, {
      ts: now.toISOString(),
      origin: 'demand-merge',
      actorId: model,
      kind: 'llm',
      quantity: totalTokens,
      unit: 'token',
      unitPriceMicroUsd: 0,
      amountMicroUsd: 0,
    });
  }

  options.log?.(
    `[demand merge]${apply ? '' : ' (xem trước)'} ${result.proposals.length} cặp đề xuất, ` +
      `${result.applied.length} cặp đã gộp, ${result.signalsMoved} tín hiệu chuyển, ${totalTokens} token` +
      (result.stoppedReason ? `, dừng: ${result.stoppedReason}` : ''),
  );

  return result;
}
