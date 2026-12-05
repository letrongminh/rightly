import type { Db } from '../db/connect.ts';
import { insertCostEvent } from '../db/repo.ts';
import { sha256Hex } from '../worker/common.ts';
import type { ComposeIssue } from './types.ts';

export interface ComposeBatchInput {
  cardId?: number | null;
  proposalId?: number | null;
  templateId?: string | null;
  templateVersion?: number | null;
  modelVersion?: string | null;
  promptHash?: string | null;
  tokensIn?: number;
  tokensOut?: number;
  status: 'ok' | 'error' | 'fallback' | 'deferred';
  error?: string | null;
  now: string;
}

export function insertComposeBatch(db: Db, input: ComposeBatchInput): number {
  const result = db
    .prepare(
      `INSERT INTO compose_batch
         (card_id, proposal_id, template_id, template_version, model_version, prompt_hash,
          tokens_in, tokens_out, status, error, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.cardId ?? null,
      input.proposalId ?? null,
      input.templateId ?? null,
      input.templateVersion ?? null,
      input.modelVersion ?? null,
      input.promptHash ?? null,
      Math.max(0, Math.trunc(input.tokensIn ?? 0)),
      Math.max(0, Math.trunc(input.tokensOut ?? 0)),
      input.status,
      input.error ? input.error.slice(0, 20_000) : null,
      input.now,
    );
  return Number(result.lastInsertRowid);
}

export function insertComposeChecks(
  db: Db,
  batchId: number,
  issues: ComposeIssue[],
  now: string,
): void {
  const statement = db.prepare(
    `INSERT INTO compose_check (compose_batch_id, check_name, offending_text, created_at)
     VALUES (?, ?, ?, ?)`,
  );
  for (const issue of issues) {
    statement.run(
      batchId,
      issue.check,
      issue.offendingText ? issue.offendingText.slice(0, 2_000) : null,
      now,
    );
  }
}

export interface AgentActionInput {
  role: 'writer' | 'repair' | 'auditor' | 'verifier' | 'editor' | 'publisher' | 'manager' | 'optimizer' | 'issue';
  action: string;
  objectType?: string | null;
  objectId?: string | null;
  proposalId?: number | null;
  cardId?: number | null;
  attempt?: number;
  parentId?: number | null;
  undoOf?: number | null;
  decision?: unknown;
  evidence?: unknown;
  rawOutputText?: string | null;
  modelFingerprint?: string | null;
  modelVersion?: string | null;
  promptVersion?: string | null;
  promptHash?: string | null;
  templateId?: string | null;
  templateVersion?: number | null;
  tokensIn?: number;
  tokensOut?: number;
  costMicroUsd?: number;
  latencyMs?: number;
  reversible?: boolean;
  outcome?: string | null;
  outcomeAt?: string | null;
  outcomeSignal?: string | null;
  now: string;
}

export function insertAgentAction(db: Db, input: AgentActionInput): number {
  const raw = input.rawOutputText ?? null;
  const result = db
    .prepare(
      `INSERT INTO agent_action
         (role, action, object_type, object_id, proposal_id, card_id, attempt, parent_id,
          undo_of, decision_json, evidence_json, raw_output_text, raw_output_hash,
          model_fingerprint, model_version, prompt_version, prompt_hash, template_id,
          template_version, tokens_in, tokens_out, cost_micro_usd, latency_ms, reversible,
          outcome, outcome_at, outcome_signal, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.role,
      input.action,
      input.objectType ?? null,
      input.objectId ?? null,
      input.proposalId ?? null,
      input.cardId ?? null,
      input.attempt ?? 0,
      input.parentId ?? null,
      input.undoOf ?? null,
      JSON.stringify(input.decision ?? {}),
      JSON.stringify(input.evidence ?? {}),
      raw,
      raw === null ? null : sha256Hex(raw),
      input.modelFingerprint ?? null,
      input.modelVersion ?? null,
      input.promptVersion ?? null,
      input.promptHash ?? null,
      input.templateId ?? null,
      input.templateVersion ?? null,
      Math.max(0, Math.trunc(input.tokensIn ?? 0)),
      Math.max(0, Math.trunc(input.tokensOut ?? 0)),
      Math.max(0, Math.trunc(input.costMicroUsd ?? 0)),
      Math.max(0, Math.trunc(input.latencyMs ?? 0)),
      input.reversible === false ? 0 : 1,
      input.outcome ?? null,
      input.outcomeAt ?? null,
      input.outcomeSignal ?? null,
      input.now,
    );
  return Number(result.lastInsertRowid);
}

/** Chi phí compose: `run_id` NULL, một dòng cho mỗi compose_batch có token. */
export function insertComposeCost(
  db: Db,
  input: { tokens: number; sourceId: string; modelVersion: string; now: string },
): void {
  if (input.tokens <= 0) return;
  insertCostEvent(db, {
    ts: input.now,
    runId: null,
    sourceId: input.sourceId,
    origin: 'compose',
    actorId: input.modelVersion,
    kind: 'llm',
    quantity: input.tokens,
    unit: 'token',
    unitPriceMicroUsd: 0,
    amountMicroUsd: 0,
  });
}
