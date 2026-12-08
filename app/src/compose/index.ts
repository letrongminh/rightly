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
  checkKeyPoints,
  fullRecordIds,
  keyPointsFromVerdicts,
  serializeKeyPoints,
} from './key-points.ts';
import {
  loadProposal,
  loadProposalRecords,
  markComposeDeferred,
} from './proposal.ts';
import { loadContentConfig, selectTemplate } from './templates.ts';
import { buildVerifierPrompt, parseVerdicts, titleIssues } from './verifier.ts';
import { evidenceClassOf } from './event-types.ts';
import type { VerdictResult } from './verifier.ts';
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
  KeyPoint,
} from './types.ts';

const MAX_ATTEMPTS = 3; // 1 lượt viết + 2 lượt sửa
const NON_REPAIRABLE = new Set(['event_age', 'audit_infra']);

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
    'audit_infra',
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

  const templateContext: import('./types.ts').TemplateContext = {
    eventType,
    lane: proposal.lane,
    sourceId: proposal.sourceId,
    eventTypes: records.flatMap((record) => record.eventTypes ?? []),
    sourceFamily: files.templateFile.base.source_families?.[proposal.sourceId] ?? null,
    evidence: evidenceClassOf(eventType),
    outputLanguage: 'vi',
    benchSet: deps.benchSet ?? 'all',
  };
  const template = selectTemplate(db, files, {
    section,
    eventType,
    lane: proposal.lane,
    templateId: deps.templateId,
    context: templateContext,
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

  // Vai Auditor là bắt buộc ở chế độ `llm`; không bao giờ tự kiểm bằng chính
  // vai Viết (07 §0.5 mục 4). Thiếu cấu hình thì hoãn `audit_infra`, không đăng.
  const verifierTemplate = selectTemplate(db, files, {
    section: 'verifier',
    eventType,
    lane: proposal.lane,
    context: templateContext,
  });
  if (!verifierTemplate) {
    return defer(db, proposal, {
      reason: 'template_missing',
      issues: [{ check: 'shape', message: 'không có template cho section verifier' }],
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
  const auditorLlm =
    deps.auditorLlm ??
    deps.verifierLlm ??
    (deps.roleLlm ? deps.roleLlm('auditor') : null);
  // Không gán nhãn model của vai Viết cho bản kiểm chéo: thiếu tên thì ghi rõ là chưa rõ.
  const auditorModel = deps.auditorModel ?? 'auditor-model-unknown';
  const auditedBy = `auditor:${auditorModel}`;
  const contentMode = deps.contentMode ?? 'llm';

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
  // Giữ chỗ cho CẢ vai Viết (1+2 vòng) và vai Auditor (1+1 vòng thử lại) trước khi gọi.
  const auditorPreview = buildVerifierPrompt({
    template: verifierTemplate,
    records,
    output: { tieuDe: { text: '', valueRefs: [], entityRefs: [], negated: false }, tomTat: [], nhanDinh: [] },
    shortIds: base.shortIds,
  });
  const worst = worstCaseTokens(base.prompt) + worstCaseTokens(auditorPreview.prompt, 1200, 2);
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
  let readyKeyPoints: KeyPoint[] = [];

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    if (attempt > 0) {
      const repair = buildRepairPrompt({
        template,
        proposal,
        records,
        genericNames: files.genericNames,
        previousOutput,
        errors: lastIssues.map((issue) => ({
          check: issue.check,
          message: issue.message,
          offendingText: issue.offendingText,
        })),
      });
      prompt = repair.prompt;
      shortIds = repair.shortIds;
      promptHash = repair.promptHash;
    }

    let llmResult;
    const startedAt = Date.now();
    try {
      // Vòng sửa: temperature > 0, vì ở 0 model trả y nguyên lần trước (bench 05/12/2026).
      // Lượt thử lại giữa các lần chạy (`--pipeline` thử lại đề xuất hoãn) cũng đổi
      // nhiệt độ ngay từ lượt đầu để không lặp lại y bản cũ.
      llmResult = await deps.llm(prompt, {
        temperature: attempt === 0 ? (deps.firstTemperature ?? 0) : 0.4,
      });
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
        promptVersion: template.resolvedId ?? `${template.id}@${template.version}`,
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
      eventAgeAsOf: deps.eventAgeAsOf ?? null,
      genericNames: files.genericNames,
      maxEventAgeDays: config.maxEventAgeDays,
    };
    const checks = output ? runChecks(context, deps.extraChecks) : shapeOnlyIssues(shapeIssues);
    // Ý chính kiểm riêng từng dòng: dòng hỏng bị bỏ, chỉ ghi warning, không chặn thẻ.
    let keyPointBullets = output?.yChinh ?? [];
    if (output && keyPointBullets.length > 0) {
      const keyPointCheck = checkKeyPoints(context, keyPointBullets);
      keyPointBullets = keyPointCheck.passing;
      checks.push(keyPointCheck.result);
    }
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
      promptVersion: template.resolvedId ?? `${template.id}@${template.version}`,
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

    // Kiểm chéo bằng LLM (vai Auditor) chỉ chạy khi bộ kiểm máy đã qua (07 §5.1).
    // Tiêu đề do bộ kiểm máy giữ, KHÔNG gửi Auditor (F1).
    if (blocking.length === 0 && output) {
      if (contentMode !== 'llm' || !auditorLlm) {
        const missing: ComposeIssue = {
          check: 'audit_infra',
          message:
            contentMode !== 'llm'
              ? `chế độ nội dung "${contentMode}" chưa hỗ trợ kiểm chéo; hoãn`
              : 'thiếu vai Auditor (auditorLlm/roleLlm); không bao giờ tự kiểm bằng vai Viết',
        };
        checks.push({ name: 'verifier', blocking: true, passed: false, issues: [missing] });
        blocking = [...blocking, missing];
      } else {
        const auditor = auditorLlm;
        // Chỉ gửi Auditor các ý chính đã đạt kiểm máy và còn lại sau khi bỏ dòng hỏng.
        const auditOutput: ComposeOutput = { ...output, yChinh: keyPointBullets };
        let parsed: VerdictResult | null = null;
        let infraMessage: string | null = null;
        // 0 phán quyết / sai khuôn / lỗi gọi = lỗi hạ tầng: thử lại MỘT lần.
        for (let auditAttempt = 0; auditAttempt < 2; auditAttempt += 1) {
          const verifierInput = buildVerifierPrompt({
            template: verifierTemplate,
            records,
            output: auditOutput,
            shortIds,
          });
          const auditorStartedAt = Date.now();
          try {
            // Lần thử lại đổi nhiệt độ: ở 0 model trả y hệt lần đầu (kể cả khi lặp vô tận tới trần token).
            const verifierResult = await auditor(verifierInput.prompt, { temperature: auditAttempt === 0 ? 0 : 0.3 });
            const verifierIn = Number.isFinite(verifierResult.tokensIn)
              ? Math.max(0, Math.trunc(verifierResult.tokensIn))
              : 0;
            const verifierOut = Number.isFinite(verifierResult.tokensOut)
              ? Math.max(0, Math.trunc(verifierResult.tokensOut))
              : 0;
            tokensIn += verifierIn;
            tokensOut += verifierOut;
            const verifierBatchId = insertComposeBatch(db, {
              cardId: deps.cardId ?? null,
              proposalId: proposal.id,
              templateId: verifierTemplate.id,
              templateVersion: verifierTemplate.version,
              modelVersion: auditorModel,
              promptHash: verifierInput.promptHash,
              tokensIn: verifierIn,
              tokensOut: verifierOut,
              status: 'ok',
              error: null,
              now: nowIso,
            });
            // Dòng chi phí mang model của Auditor (Qwen), không phải model vai Viết.
            insertComposeCost(db, {
              tokens: verifierIn + verifierOut,
              sourceId: proposal.sourceId,
              modelVersion: auditorModel,
              now: nowIso,
            });
            const result = parseVerdicts(
              verifierResult.text,
              verifierInput,
              files.genericNames,
              proposal.entityName,
            );
            parsed = result;
            infraMessage = result.infra
              ? (result.issues[0]?.message ?? 'Auditor trả rỗng hoặc sai khuôn')
              : null;
            insertComposeChecks(db, verifierBatchId, result.issues, nowIso);
            const accepted =
              !result.infra && result.issues.filter((item) => item.warning !== true).length === 0;
            insertAgentAction(db, {
              role: 'auditor',
              action: 'cross_check',
              objectType: 'selection_proposal',
              objectId: proposal.id === null ? null : String(proposal.id),
              proposalId: proposal.id,
              cardId: deps.cardId ?? null,
              attempt,
              parentId: parentActionId,
              decision: {
                accepted,
                issues: result.issues,
                verdicts: result.verdicts.length,
                audited_by: auditedBy,
                audit_attempt: auditAttempt,
              },
              evidence: { verdicts: result.verdicts, audited_by: auditedBy },
              // Giữ chữ thô cả khi đọc lỗi: lỗi hạ tầng cần xem được (giữ 90 ngày, rồi chỉ còn hash).
              rawOutputText: verifierResult.text,
              modelVersion: auditorModel,
              promptVersion: verifierTemplate.resolvedId ?? `${verifierTemplate.id}@${verifierTemplate.version}`,
              promptHash: verifierInput.promptHash,
              templateId: verifierTemplate.id,
              templateVersion: verifierTemplate.version,
              tokensIn: verifierIn,
              tokensOut: verifierOut,
              latencyMs: Date.now() - auditorStartedAt,
              reversible: true,
              outcome: result.infra ? 'error' : accepted ? 'accepted' : 'rejected',
              now: nowIso,
            });
            if (!result.infra) break;
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            infraMessage = message;
            parsed = null;
            insertAgentAction(db, {
              role: 'auditor',
              action: 'cross_check',
              objectType: 'selection_proposal',
              objectId: proposal.id === null ? null : String(proposal.id),
              proposalId: proposal.id,
              cardId: deps.cardId ?? null,
              attempt,
              parentId: parentActionId,
              decision: {
                accepted: false,
                reason: 'audit_infra',
                message,
                audited_by: auditedBy,
                audit_attempt: auditAttempt,
              },
              modelVersion: auditorModel,
              promptHash: verifierInput.promptHash,
              templateId: verifierTemplate.id,
              templateVersion: verifierTemplate.version,
              outcome: 'error',
              now: nowIso,
            });
          }
        }

        if (!parsed || parsed.infra) {
          const infraIssue: ComposeIssue = {
            check: 'audit_infra',
            message: `kiểm chéo lỗi hạ tầng: ${infraMessage ?? 'không có phán quyết'}`,
          };
          checks.push({ name: 'verifier', blocking: true, passed: false, issues: [infraIssue] });
          blocking = [...blocking, infraIssue];
        } else {
          const blockingAudit = parsed.issues.filter((item) => item.warning !== true);
          checks.push({
            name: 'verifier',
            blocking: true,
            passed: blockingAudit.length === 0,
            issues: parsed.issues,
          });
          if (blockingAudit.length > 0) {
            blocking = [...blocking, ...blockingAudit];
          } else {
            // Tiêu đề: số phải có ở một câu tóm tắt đã đạt; tên phải là thực thể
            // hoặc nguyên văn nguồn. Không gửi Auditor (F1).
            const titleProblem = titleIssues({
              title: output.tieuDe,
              records,
              genericNames: files.genericNames,
              entityName: proposal.entityName,
              passingSentences: output.tomTat.map((item) => item.text),
            });
            if (titleProblem.length > 0) {
              checks.push({ name: 'title', blocking: true, passed: false, issues: titleProblem });
              blocking = [...blocking, ...titleProblem];
            } else {
              const bodyOffset = auditOutput.tomTat.length + auditOutput.nhanDinh.length;
              readyKeyPoints = keyPointsFromVerdicts(
                keyPointBullets,
                parsed.keyPointVerdicts,
                bodyOffset,
                fullRecordIds(shortIds),
              );
            }
          }
        }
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
        keyPoints: readyKeyPoints,
        checks,
        batchId,
        promptHash,
        templateId: template.id,
        templateVersion: template.version,
        auditedBy,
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
              prompt_hash = ?, model_version = ?, card_version = ?, updated_at = ?,
              key_points_json = ?, key_points_model_version = ?, key_points_written_at = ?,
              key_points_attempts = key_points_attempts + 1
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
      serializeKeyPoints(ready.keyPoints ?? []),
      text.modelVersion,
      nowIso,
      cardId,
    );
  if (result.changes === 0) throw new Error(`Không có thẻ id ${cardId}`);
}

export { loadContentConfig, loadProposal, loadProposalRecords, markComposeDeferred };
export { estimateTokens };
export type { ComposeProposal, ComposeResult, ComposeReady, ComposeDeferred, ComposeCheck };
