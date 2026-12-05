import type { Db } from '../db/connect.ts';
import { vnDay } from '../db/repo.ts';
import { sha256Hex } from '../worker/common.ts';
import { blockingIssues, runChecks, warningIssues } from './checks.ts';
import {
  composeTokensSpentToday,
  estimateTokens,
  resolveComposeConfig,
  worstCaseTokens,
} from './budget.ts';
import {
  insertAgentAction,
  insertComposeBatch,
  insertComposeChecks,
  insertComposeCost,
} from './logging.ts';
import { allSentences, extractComposeJson, joinSentences, normalizeOutput } from './parse.ts';
import { buildComposePrompt, buildRepairPrompt } from './prompt.ts';
import {
  loadProposal,
  loadProposalRecords,
  markComposeDeferred,
} from './proposal.ts';
import { findTemplate, loadContentConfig, selectTemplate } from './templates.ts';
import { buildVerifierPrompt, parseVerdicts } from './verifier.ts';
import type {
  ComposeCheck,
  ComposeCheckContext,
  ComposeCheckResult,
  ComposeDeferred,
  ComposeDeps,
  ComposeIssue,
  ComposeOutput,
  ComposeProposal,
  ComposeReady,
  ComposeResult,
  DeferReason,
} from './types.ts';

const MAX_ATTEMPTS = 3; // 1 lượt viết + 2 lượt sửa
const NON_REPAIRABLE = new Set(['event_age']);

function reasonOf(issues: ComposeIssue[]): DeferReason {
  const names = new Set(issues.map((issue) => issue.check));
  for (const reason of [
    'budget',
    'llm_error',
    'shape',
    'length',
    'voice',
    'link',
    'event_age',
    'number',
    'name',
    'negation',
    'attribution',
    'time',
    'hedge',
    'quote',
    'verifier',
  ] as const) {
    if (names.has(reason)) return reason;
  }
  return 'shape';
}

function textOf(output: ComposeOutput) {
  return {
    tieuDe: output.tieuDe.text,
    tomTat: joinSentences(output.tomTat),
    nhanDinh: joinSentences(output.nhanDinh),
  };
}

function evidenceOf(output: ComposeOutput | null, shortIds: Map<string, string>): unknown {
  if (!output) return {};
  return {
    sentences: allSentences(output).map((sentence) => ({
      text: sentence.text,
      value_refs: sentence.valueRefs.map((ref) => ({
        record_id: shortIds.get(ref.recordId) ?? ref.recordId,
        field: ref.field,
      })),
      entity_refs: sentence.entityRefs,
      negated: sentence.negated,
    })),
  };
}

function checkSummary(results: ComposeCheckResult[]) {
  return results.map((result) => ({
    name: result.name,
    blocking: result.blocking,
    passed: result.passed,
    issues: result.issues.length,
  }));
}

function defer(
  db: Db,
  proposal: ComposeProposal,
  input: {
    reason: DeferReason;
    issues: ComposeIssue[];
    checks?: ComposeCheckResult[];
    /** Dòng compose_batch của lượt gọi cuối (chỉ để đối chiếu, không tạo thêm). */
    failedBatchId?: number | null;
    promptHash: string;
    templateId: string | null;
    templateVersion: number | null;
    tokensIn: number;
    tokensOut: number;
    now: Date;
    nowIso: string;
    modelVersion: string;
    cardId?: number | null;
  },
): ComposeDeferred {
  if (proposal.id !== null) {
    markComposeDeferred(db, proposal.id, input.reason, input.issues, input.now);
  }
  const error = JSON.stringify({ reason: input.reason, issues: input.issues }).slice(0, 20_000);
  // Đúng MỘT dòng `deferred` cho mỗi quyết định hoãn (kể cả khi lượt gọi cuối
  // đã có dòng `ok`/`error` riêng).
  const batchId = insertComposeBatch(db, {
    cardId: input.cardId ?? null,
    proposalId: proposal.id,
    templateId: input.templateId,
    templateVersion: input.templateVersion,
    modelVersion: input.modelVersion,
    promptHash: input.promptHash,
    tokensIn: 0,
    tokensOut: 0,
    status: 'deferred',
    error,
    now: input.nowIso,
  });
  if (input.issues.length > 0) {
    insertComposeChecks(db, batchId, input.issues, input.nowIso);
  }
  insertAgentAction(db, {
    role: 'writer',
    action: 'compose_deferred',
    objectType: 'selection_proposal',
    objectId: proposal.id === null ? null : String(proposal.id),
    proposalId: proposal.id,
    cardId: input.cardId ?? null,
    attempt: MAX_ATTEMPTS - 1,
    decision: { reason: input.reason, issues: input.issues, checks: input.checks ?? [] },
    evidence: { reason: input.reason },
    modelVersion: input.modelVersion,
    promptHash: input.promptHash,
    templateId: input.templateId,
    templateVersion: input.templateVersion,
    tokensIn: input.tokensIn,
    tokensOut: input.tokensOut,
    reversible: true,
    outcome: 'deferred',
    now: input.nowIso,
  });
  return {
    status: 'deferred',
    reason: input.reason,
    issues: input.issues,
    checks: input.checks ?? [],
    batchId,
    promptHash: input.promptHash,
    templateId: input.templateId,
    templateVersion: input.templateVersion,
    tokensIn: input.tokensIn,
    tokensOut: input.tokensOut,
  };
}

function shapeOnlyIssues(issues: ComposeIssue[]): ComposeCheckResult[] {
  return [
    {
      name: 'shape',
      blocking: true,
      passed: issues.length === 0,
      issues,
    },
  ];
}

/**
 * Cửa công khai duy nhất của vai Viết: chọn template, dựng prompt, gọi LLM,
 * đọc khuôn có tham chiếu, chạy bộ kiểm, sửa tối đa 2 vòng, rồi hoãn nếu vẫn
 * trượt. KHÔNG có nhánh chữ mẫu (kien-truc/07 §0.3).
 */
export async function composeCard(
  db: Db,
  proposal: ComposeProposal,
  deps: ComposeDeps,
): Promise<ComposeResult> {
  const now = deps.now ?? new Date();
  const nowIso = now.toISOString();
  const today = vnDay(nowIso);
  const config = resolveComposeConfig(deps.compose);
  const files = deps.config ?? loadContentConfig(deps.contentRoot);
  const modelVersion = deps.modelVersion ?? 'fpt-gemma';
  const records = deps.records ?? loadProposalRecords(db, proposal);
  const section = deps.section ?? 'item';
  const eventType = records.flatMap((record) => record.eventTypes ?? [])[0] ?? null;

  if (records.length === 0) {
    return defer(db, proposal, {
      reason: 'records_missing',
      issues: [{ check: 'shape', message: 'không tìm thấy bản ghi nguồn của đề xuất' }],
      failedBatchId: null,
      promptHash: '',
      templateId: null,
      templateVersion: null,
      tokensIn: 0,
      tokensOut: 0,
      now,
      nowIso,
      modelVersion,
      cardId: deps.cardId ?? null,
    });
  }

  const template = selectTemplate(db, files, {
    section,
    eventType,
    lane: proposal.lane,
    templateId: deps.templateId,
  });
  if (!template) {
    return defer(db, proposal, {
      reason: 'template_missing',
      issues: [{ check: 'shape', message: `không có template cho section ${section}` }],
      failedBatchId: null,
      promptHash: '',
      templateId: null,
      templateVersion: null,
      tokensIn: 0,
      tokensOut: 0,
      now,
      nowIso,
      modelVersion,
      cardId: deps.cardId ?? null,
    });
  }

  const verifierTemplate = deps.skipVerifier ? null : findTemplate(files, 'kiem_cheo');
  const verifierLlm = deps.verifierLlm ?? deps.llm;

  const base = buildComposePrompt({
    template,
    proposal,
    records,
    genericNames: files.genericNames,
  });

  if (deps.dryRun) {
    return {
      status: 'deferred',
      reason: 'dry_run',
      issues: [],
      checks: [],
      batchId: null,
      promptHash: base.promptHash,
      templateId: template.id,
      templateVersion: template.version,
      tokensIn: 0,
      tokensOut: 0,
      prompt: base.prompt,
    };
  }

  // Giữ chỗ chi phí xấu nhất TRƯỚC khi viết (07 §0.4 mục 2).
  const spentBefore = composeTokensSpentToday(db, today);
  const worst = worstCaseTokens(base.prompt);
  if (spentBefore + worst > config.reserveTokens) {
    return defer(db, proposal, {
      reason: 'budget',
      issues: [
        {
          check: 'budget',
          message:
            `không đủ phần token giữ cho compose: đã dùng ${spentBefore}, ` +
            `cần chỗ xấu nhất ${worst}, trần giữ ${config.reserveTokens}`,
        },
      ],
      failedBatchId: null,
      promptHash: base.promptHash,
      templateId: template.id,
      templateVersion: template.version,
      tokensIn: 0,
      tokensOut: 0,
      now,
      nowIso,
      modelVersion,
      cardId: deps.cardId ?? null,
    });
  }

  let prompt = base.prompt;
  let shortIds = base.shortIds;
  let promptHash = base.promptHash;
  let previousOutput = '';
  let lastIssues: ComposeIssue[] = [];
  let lastChecks: ComposeCheckResult[] = [];
  let tokensIn = 0;
  let tokensOut = 0;
  let parentActionId: number | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    if (attempt > 0) {
      const repair = buildRepairPrompt({
        template,
        proposal,
        records,
        genericNames: files.genericNames,
        previousOutput,
        errors: lastIssues.map((issue) => ({ check: issue.check, message: issue.message })),
      });
      prompt = repair.prompt;
      shortIds = repair.shortIds;
      promptHash = repair.promptHash;
    }

    let llmResult;
    const startedAt = Date.now();
    try {
      // Vòng sửa: temperature > 0, vì ở 0 model trả y nguyên lần trước (bench 05/12/2026).
      llmResult = await deps.llm(prompt, { temperature: attempt === 0 ? 0 : 0.4 });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const batchId = insertComposeBatch(db, {
        cardId: deps.cardId ?? null,
        proposalId: proposal.id,
        templateId: template.id,
        templateVersion: template.version,
        modelVersion,
        promptHash,
        tokensIn: 0,
        tokensOut: 0,
        status: 'error',
        error: message,
        now: nowIso,
      });
      insertAgentAction(db, {
        role: attempt === 0 ? 'writer' : 'repair',
        action: attempt === 0 ? 'compose' : 'repair',
        objectType: 'selection_proposal',
        objectId: proposal.id === null ? null : String(proposal.id),
        proposalId: proposal.id,
        cardId: deps.cardId ?? null,
        attempt,
        parentId: parentActionId,
        decision: { reason: 'llm_error', message },
        modelVersion,
        promptHash,
        templateId: template.id,
        templateVersion: template.version,
        latencyMs: Date.now() - startedAt,
        outcome: 'error',
        now: nowIso,
      });
      return defer(db, proposal, {
        reason: 'llm_error',
        issues: [{ check: 'llm_error', message }],
        failedBatchId: batchId,
        promptHash,
        templateId: template.id,
        templateVersion: template.version,
        tokensIn,
        tokensOut,
        now,
        nowIso,
        modelVersion,
        cardId: deps.cardId ?? null,
      });
    }

    const latencyMs = Date.now() - startedAt;
    const callIn = Number.isFinite(llmResult.tokensIn) ? Math.max(0, Math.trunc(llmResult.tokensIn)) : 0;
    const callOut = Number.isFinite(llmResult.tokensOut)
      ? Math.max(0, Math.trunc(llmResult.tokensOut))
      : 0;
    tokensIn += callIn;
    tokensOut += callOut;
    const batchId = insertComposeBatch(db, {
      cardId: deps.cardId ?? null,
      proposalId: proposal.id,
      templateId: template.id,
      templateVersion: template.version,
      modelVersion,
      promptHash,
      tokensIn: callIn,
      tokensOut: callOut,
      status: 'ok',
      error: null,
      now: nowIso,
    });
    insertComposeCost(db, {
      tokens: callIn + callOut,
      sourceId: proposal.sourceId,
      modelVersion,
      now: nowIso,
    });

    let raw: unknown = null;
    let output: ComposeOutput | null = null;
    let shapeIssues: ComposeIssue[] = [];
    try {
      raw = extractComposeJson(llmResult.text);
      const normalized = normalizeOutput(raw, shortIds);
      output = normalized.output;
      shapeIssues = normalized.issues;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'bad_json';
      shapeIssues = [{ check: 'shape', message: `JSON không đọc được: ${message}` }];
    }

    const context: ComposeCheckContext = {
      raw,
      output,
      shapeIssues,
      template,
      records,
      proposal,
      shortIds,
      now,
      genericNames: files.genericNames,
      maxEventAgeDays: config.maxEventAgeDays,
    };
    const checks = output ? runChecks(context, deps.extraChecks) : shapeOnlyIssues(shapeIssues);
    let blocking = blockingIssues(checks);
    const warnings = warningIssues(checks);
    const allIssues = [...checks.flatMap((result) => result.issues)];
    insertComposeChecks(db, batchId, allIssues, nowIso);

    parentActionId = insertAgentAction(db, {
      role: attempt === 0 ? 'writer' : 'repair',
      action: attempt === 0 ? 'compose' : 'repair',
      objectType: 'selection_proposal',
      objectId: proposal.id === null ? null : String(proposal.id),
      proposalId: proposal.id,
      cardId: deps.cardId ?? null,
      attempt,
      parentId: parentActionId,
      decision: {
        accepted: blocking.length === 0,
        reason: blocking.length === 0 ? null : reasonOf(blocking),
        checks: checkSummary(checks),
        warnings,
      },
      evidence: evidenceOf(output, shortIds),
      rawOutputText: llmResult.text,
      modelVersion,
      promptHash,
      templateId: template.id,
      templateVersion: template.version,
      tokensIn: callIn,
      tokensOut: callOut,
      latencyMs,
      reversible: true,
      outcome: blocking.length === 0 ? 'accepted' : 'rejected',
      now: nowIso,
    });

    // Kiểm chéo bằng LLM chỉ chạy khi bộ kiểm máy đã qua (07 §5.1).
    if (blocking.length === 0 && output && verifierTemplate) {
      const verifierInput = buildVerifierPrompt({
        template: verifierTemplate,
        records,
        output,
        shortIds,
      });
      let verifierText = '';
      try {
        const verifierStartedAt = Date.now();
        const verifierResult = await verifierLlm(verifierInput.prompt, { temperature: 0 });
        verifierText = verifierResult.text;
        const verifierIn = Number.isFinite(verifierResult.tokensIn)
          ? Math.max(0, Math.trunc(verifierResult.tokensIn))
          : 0;
        const verifierOut = Number.isFinite(verifierResult.tokensOut)
          ? Math.max(0, Math.trunc(verifierResult.tokensOut))
          : 0;
        tokensIn += verifierIn;
        tokensOut += verifierOut;
        // Token kiểm chéo vào cùng ngân sách ngày (một dòng compose_batch riêng).
        const verifierBatchId = insertComposeBatch(db, {
          cardId: deps.cardId ?? null,
          proposalId: proposal.id,
          templateId: verifierTemplate.id,
          templateVersion: verifierTemplate.version,
          modelVersion,
          promptHash: verifierInput.promptHash,
          tokensIn: verifierIn,
          tokensOut: verifierOut,
          status: 'ok',
          error: null,
          now: nowIso,
        });
        insertComposeCost(db, {
          tokens: verifierIn + verifierOut,
          sourceId: proposal.sourceId,
          modelVersion,
          now: nowIso,
        });
        const parsed = parseVerdicts(
          verifierResult.text,
          verifierInput,
          files.genericNames,
          proposal.entityName,
        );
        const verifierCheck: ComposeCheckResult = {
          name: 'verifier',
          blocking: true,
          passed: parsed.issues.length === 0,
          issues: parsed.issues,
        };
        checks.push(verifierCheck);
        insertComposeChecks(db, verifierBatchId, parsed.issues, nowIso);
        insertAgentAction(db, {
          role: 'verifier',
          action: 'cross_check',
          objectType: 'selection_proposal',
          objectId: proposal.id === null ? null : String(proposal.id),
          proposalId: proposal.id,
          cardId: deps.cardId ?? null,
          attempt,
          parentId: parentActionId,
          decision: {
            accepted: parsed.issues.length === 0,
            issues: parsed.issues,
            verdicts: parsed.verdicts.length,
          },
          evidence: { verdicts: parsed.verdicts },
          rawOutputText: verifierText,
          modelVersion,
          promptHash: verifierInput.promptHash,
          templateId: verifierTemplate.id,
          templateVersion: verifierTemplate.version,
          tokensIn: verifierIn,
          tokensOut: verifierOut,
          latencyMs: Date.now() - verifierStartedAt,
          reversible: true,
          outcome: parsed.issues.length === 0 ? 'accepted' : 'rejected',
          now: nowIso,
        });
        if (parsed.issues.length > 0) blocking = [...blocking, ...parsed.issues];
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const verifierIssue: ComposeIssue = {
          check: 'verifier',
          message: `LLM kiểm chéo lỗi: ${message}`,
        };
        checks.push({ name: 'verifier', blocking: true, passed: false, issues: [verifierIssue] });
        blocking = [...blocking, verifierIssue];
        insertAgentAction(db, {
          role: 'verifier',
          action: 'cross_check',
          objectType: 'selection_proposal',
          objectId: proposal.id === null ? null : String(proposal.id),
          proposalId: proposal.id,
          cardId: deps.cardId ?? null,
          attempt,
          parentId: parentActionId,
          decision: { accepted: false, reason: 'llm_error', message },
          modelVersion,
          promptHash: verifierInput.promptHash,
          templateId: verifierTemplate.id,
          templateVersion: verifierTemplate.version,
          outcome: 'error',
          now: nowIso,
        });
      }
    }

    if (blocking.length === 0) {
      const text = textOf(output as ComposeOutput);
      const ready: ComposeReady = {
        status: 'published-ready',
        text: {
          ...text,
          templateId: template.id,
          templateVersion: template.version,
          promptHash,
          modelVersion,
        },
        checks,
        batchId,
        promptHash,
        templateId: template.id,
        templateVersion: template.version,
        tokensIn,
        tokensOut,
      };
      return ready;
    }

    lastIssues = blocking;
    lastChecks = checks;
    previousOutput = llmResult.text;

    // Lỗi dữ liệu (tin quá cũ) không sửa được bằng cách viết lại: hoãn ngay.
    if (blocking.some((issue) => NON_REPAIRABLE.has(issue.check))) break;
  }

  return defer(db, proposal, {
    reason: reasonOf(lastIssues),
    issues: lastIssues,
    checks: lastChecks,
    failedBatchId: null,
    promptHash,
    templateId: template.id,
    templateVersion: template.version,
    tokensIn,
    tokensOut,
    now,
    nowIso,
    modelVersion,
    cardId: deps.cardId ?? null,
  });
}

export interface ApplyComposedOptions {
  now?: Date;
}

/**
 * Ghi chữ đã đạt kiểm vào thẻ có sẵn — dùng bởi publish (B1b). Giữ một chủ chữ
 * là bảng `card`, băm lại `card_version` để `card_eval` không bị mồ côi.
 */
export function applyComposedText(
  db: Db,
  cardId: number,
  ready: ComposeReady,
  options: ApplyComposedOptions = {},
): void {
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const text = ready.text;
  const cardVersion = sha256Hex(
    JSON.stringify({
      headline: text.tieuDe,
      body: text.tomTat,
      consequence: text.nhanDinh,
      template: `${text.templateId}@${text.templateVersion}`,
      at: nowIso,
    }),
  ).slice(0, 16);
  const result = db
    .prepare(
      `UPDATE card
          SET headline_vi = ?, body_vi = ?, consequence_vi = ?,
              text_origin = 'llm', template_id = ?, template_version = ?,
              prompt_hash = ?, model_version = ?, card_version = ?, updated_at = ?
        WHERE id = ?`,
    )
    .run(
      text.tieuDe,
      text.tomTat,
      text.nhanDinh,
      text.templateId,
      text.templateVersion,
      text.promptHash,
      text.modelVersion,
      cardVersion,
      nowIso,
      cardId,
    );
  if (result.changes === 0) throw new Error(`Không có thẻ id ${cardId}`);
}

export { loadContentConfig, loadProposal, loadProposalRecords, markComposeDeferred };
export { estimateTokens };
export type { ComposeProposal, ComposeResult, ComposeReady, ComposeDeferred, ComposeCheck };
