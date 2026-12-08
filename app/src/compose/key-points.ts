import type { Db } from '../db/connect.ts';
import { vnDay } from '../db/repo.ts';
import { countedWords, knownNames, loadVoiceLint, splitSentences } from './checks.ts';
import {
  composeTokensSpentToday,
  resolveComposeConfig,
  worstCaseTokens,
} from './budget.ts';
import { evidenceClassOf } from './event-types.ts';
import {
  attributionIssues,
  hedgeIssues,
  nameIssues,
  negationIssues,
  numberIssues,
  quoteIssues,
  timeIssues,
} from './grounding.ts';
import {
  insertAgentAction,
  insertComposeBatch,
  insertComposeChecks,
  insertComposeCost,
} from './logging.ts';
import { extractComposeJson, readKeyPoints } from './parse.ts';
import { buildComposePrompt } from './prompt.ts';
import { loadProposalRecords } from './proposal.ts';
import { loadContentConfig, selectTemplate } from './templates.ts';
import { buildVerifierPrompt, parseVerdicts } from './verifier.ts';
import type {
  ComposeCheckContext,
  ComposeCheckResult,
  ComposeIssue,
  ComposeOutput,
  ComposeProposal,
  ComposeRecord,
  ContentConfigFiles,
  KeyPoint,
  KeyPointSpan,
  Sentence,
} from './types.ts';
import type { ComposeConfig } from '../worker/config.ts';
import type { Llm } from '../select/select.ts';

/** Số ý chính tối thiểu để khối có nghĩa (dưới ngưỡng này thì không hiện). */
export const KEY_POINTS_MIN = 3;
export const KEY_POINTS_MAX = 6;
const KEY_POINTS_MAX_CHARS = 140;

/**
 * Kiểm máy cho từng gạch đầu dòng Ý chính. Ý hỏng bị BỎ và ghi warning, không
 * chặn cả thẻ: một gạch sai không làm mất tin.
 */
export function keyPointLocalIssues(
  bullet: Sentence,
  context: ComposeCheckContext,
): ComposeIssue[] {
  const issues: ComposeIssue[] = [
    ...numberIssues(bullet, context.records),
    ...nameIssues(bullet, context.records, context.proposal.entityName, context.genericNames),
    ...negationIssues(bullet, context.records),
    ...attributionIssues(bullet, context.records),
    ...timeIssues(bullet, context.records),
    ...quoteIssues(bullet, context.records),
    ...hedgeIssues(context, bullet),
  ];
  const maxChars = context.template.output.y_chinh?.max_chars ?? KEY_POINTS_MAX_CHARS;
  if (bullet.text.length > maxChars) {
    issues.push({
      check: 'length',
      message: `y_chinh dài ${bullet.text.length} ký tự, tối đa ${maxChars}`,
      offendingText: bullet.text.slice(0, 200),
    });
  }
  const voice = loadVoiceLint();
  const low = bullet.text.toLowerCase();
  for (const phrase of voice.banned_phrases ?? []) {
    if (low.includes(phrase.toLowerCase())) {
      issues.push({ check: 'voice', message: `cụm bị cấm "${phrase}"`, offendingText: phrase });
    }
  }
  for (const pattern of voice.banned_patterns ?? []) {
    const found = new RegExp(pattern.pattern, 'iu').exec(bullet.text);
    if (found) {
      issues.push({
        check: 'voice',
        message: `mẫu bị cấm "${pattern.label ?? pattern.id}"`,
        offendingText: found[0],
      });
    }
  }
  if (bullet.text.includes('!')) {
    issues.push({ check: 'voice', message: 'dấu "!" ngoài câu trích gốc', offendingText: '!' });
  }
  const maxWords = voice.max_words_per_sentence ?? 50;
  const names = knownNames(context);
  for (const sentence of splitSentences(bullet.text)) {
    const words = countedWords(sentence, names);
    if (words > maxWords) {
      issues.push({
        check: 'voice',
        message: `câu dài ${words} từ không kể tên riêng (tối đa ${maxWords})`,
        offendingText: sentence,
      });
    }
  }
  const link = /(?:https?:\/\/|www\.)\S+/iu.exec(bullet.text);
  if (link) {
    issues.push({ check: 'link', message: 'chữ có URL; link nguồn do code gắn', offendingText: link[0] });
  }
  return issues;
}

export interface KeyPointCheckOutput {
  /** Các ý đạt kiểm máy, đã cắt theo `max_items`. */
  passing: Sentence[];
  issues: ComposeIssue[];
  result: ComposeCheckResult;
}

/** Chạy kiểm máy cho cả mảng `y_chinh`; gom lỗi thành một kết quả không chặn. */
export function checkKeyPoints(
  context: ComposeCheckContext,
  bullets: Sentence[],
): KeyPointCheckOutput {
  const issues: ComposeIssue[] = [];
  const passing: Sentence[] = [];
  bullets.forEach((bullet, index) => {
    const local = keyPointLocalIssues(bullet, context);
    if (local.length === 0) {
      passing.push(bullet);
      return;
    }
    for (const item of local) {
      issues.push({ ...item, warning: true, message: `y_chinh[${index}]: ${item.message}` });
    }
  });
  const minItems = context.template.output.y_chinh?.min_items ?? KEY_POINTS_MIN;
  const maxItems = context.template.output.y_chinh?.max_items ?? KEY_POINTS_MAX;
  if (passing.length < minItems) {
    issues.push({
      check: 'y_chinh',
      message: `y_chinh chỉ có ${passing.length} ý đạt kiểm, cần ${minItems}`,
      warning: true,
    });
  }
  const capped = passing.slice(0, maxItems);
  if (passing.length > maxItems) {
    issues.push({
      check: 'y_chinh',
      message: `y_chinh có ${passing.length} ý đạt, bỏ ${passing.length - maxItems} ý vượt tối đa ${maxItems}`,
      warning: true,
    });
  }
  return {
    passing: capped,
    issues,
    result: {
      name: 'y_chinh',
      blocking: false,
      passed: issues.filter((item) => item.warning !== true).length === 0,
      issues,
    },
  };
}

/** Đảo mã ngắn (r1…) về record_id thật để lưu và tra bản ghi. */
export function fullRecordIds(shortIds: Map<string, string>): Map<string, string> {
  const reverse = new Map<string, string>();
  for (const [recordId, shortId] of shortIds) reverse.set(shortId, recordId);
  return reverse;
}

/** Ghép kết quả kiểm chéo thành `KeyPoint` lưu vào `card.key_points_json`. */
export function keyPointsFromVerdicts(
  bullets: Sentence[],
  verdicts: { index: number; spans: KeyPointSpan[] }[],
  bodyOffset: number,
  reverseIds: Map<string, string>,
): KeyPoint[] {
  const out: KeyPoint[] = [];
  for (const verdict of verdicts) {
    const bullet = bullets[verdict.index - bodyOffset];
    if (!bullet || verdict.spans.length === 0) continue;
    out.push({
      text: bullet.text,
      spans: verdict.spans.map((span) => ({
        recordId: reverseIds.get(span.recordId) ?? span.recordId,
        field: span.field,
        start: span.start,
        end: span.end,
        evidence: span.evidence,
      })),
    });
  }
  return out;
}

export interface KeyPointCardInput {
  id: number;
  entityId: string;
  entityName: string;
  recordIds: string[];
  lane: string | null;
  tags: string[];
  headline: string | null;
}

interface KeyPointCardRow {
  id: number;
  entity_id: string;
  entity_name: string;
  record_ids_json: string;
  lane: string | null;
  tags_json: string;
  headline_vi: string | null;
}

function cardInputFromRow(row: KeyPointCardRow): KeyPointCardInput {
  let recordIds: string[] = [];
  try {
    const parsed = JSON.parse(row.record_ids_json) as unknown;
    recordIds = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    recordIds = [];
  }
  let tags: string[] = [];
  try {
    const parsed = JSON.parse(row.tags_json) as unknown;
    tags = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    tags = [];
  }
  return {
    id: row.id,
    entityId: row.entity_id,
    entityName: row.entity_name,
    recordIds,
    lane: row.lane,
    tags,
    headline: row.headline_vi,
  };
}

/** Đọc bản ghi nguồn của thẻ để viết / kiểm Ý chính. */
export function loadCardKeyPointRecords(db: Db, card: KeyPointCardInput): ComposeRecord[] {
  if (card.recordIds.length === 0) return [];
  return loadProposalRecords(db, proposalOfCard(card, []));
}

function proposalOfCard(card: KeyPointCardInput, records: ComposeRecord[]): ComposeProposal {
  return {
    id: null,
    sourceId: records[0]?.sourceId ?? '',
    runId: '',
    recordIds: card.recordIds,
    entityId: card.entityId,
    entityName: card.entityName,
    lane: card.lane,
    tags: card.tags,
    reason: null,
  };
}

export function loadCardKeyPointInput(db: Db, cardId: number): KeyPointCardInput | null {
  const row = db
    .prepare(
      `SELECT c.id, c.entity_id, e.name AS entity_name, c.record_ids_json,
              c.lane, c.tags_json, c.headline_vi
         FROM card c
         JOIN entity e ON e.id = c.entity_id
        WHERE c.id = ? AND c.status = 'published'`,
    )
    .get(cardId) as KeyPointCardRow | undefined;
  return row ? cardInputFromRow(row) : null;
}

/**
 * Thẻ đã đăng còn thiếu Ý chính: `key_points_json IS NULL` (chưa viết lần nào)
 * và chưa vượt trần thử. Thẻ đã ghi `[]` được coi là đã thử, không viết lại.
 */
export function listCardsMissingKeyPoints(
  db: Db,
  options: { limit?: number; maxAttempts?: number } = {},
): KeyPointCardInput[] {
  const limit = options.limit ?? 50;
  const maxAttempts = options.maxAttempts ?? 3;
  const rows = db
    .prepare(
      `SELECT c.id, c.entity_id, e.name AS entity_name, c.record_ids_json,
              c.lane, c.tags_json, c.headline_vi
         FROM card c
         JOIN entity e ON e.id = c.entity_id
        WHERE c.status = 'published'
          AND c.key_points_json IS NULL
          AND c.key_points_attempts < ?
          AND c.record_ids_json <> '[]'
        ORDER BY c.published_at DESC, c.id DESC
        LIMIT ?`,
    )
    .all(maxAttempts, limit) as KeyPointCardRow[];
  return rows.map(cardInputFromRow);
}


export interface KeyPointWriteDeps {
  llm: Llm;
  auditorLlm: Llm;
  auditorModel?: string;
  modelVersion?: string;
  now?: Date;
  compose?: Partial<ComposeConfig>;
  contentRoot?: string;
  config?: ContentConfigFiles;
  log?: (message: string) => void;
}

export interface KeyPointWriteResult {
  status: 'ok' | 'skipped' | 'llm_error' | 'audit_infra';
  reason: string | null;
  keyPoints: KeyPoint[];
  bullets: number;
  passing: number;
  tokensIn: number;
  tokensOut: number;
  modelVersion: string;
  auditedBy: string;
}

function emptyOutput(title: string, bullets: Sentence[] = []): ComposeOutput {
  return {
    tieuDe: { text: title, valueRefs: [], entityRefs: [], negated: false },
    tomTat: [],
    nhanDinh: [],
    yChinh: bullets,
  };
}

/**
 * Viết Ý chính cho MỘT thẻ đã đăng: chỉ gọi vai Viết cho `y_chinh`, kiểm máy
 * từng dòng, rồi nhờ vai Auditor kiểm chéo; không viết lại thân thẻ.
 */
export async function writeCardKeyPoints(
  db: Db,
  card: KeyPointCardInput,
  records: ComposeRecord[],
  deps: KeyPointWriteDeps,
): Promise<KeyPointWriteResult> {
  const now = deps.now ?? new Date();
  const nowIso = now.toISOString();
  const today = vnDay(nowIso);
  const config = resolveComposeConfig(deps.compose);
  const files = deps.config ?? loadContentConfig(deps.contentRoot);
  const modelVersion = deps.modelVersion ?? 'fpt-gemma';
  const auditorModel = deps.auditorModel ?? 'auditor-model-unknown';
  const auditedBy = `auditor:${auditorModel}`;
  const base = {
    tokensIn: 0,
    tokensOut: 0,
    modelVersion,
    auditedBy,
  };

  if (records.length === 0) {
    return { ...base, status: 'skipped', reason: 'records_missing', keyPoints: [], bullets: 0, passing: 0 };
  }

  const eventType = records.flatMap((record) => record.eventTypes ?? [])[0] ?? null;
  const proposal = proposalOfCard(card, records);
  const templateContext = {
    eventType,
    lane: card.lane,
    sourceId: proposal.sourceId,
    eventTypes: records.flatMap((record) => record.eventTypes ?? []),
    sourceFamily: files.templateFile.base.source_families?.[proposal.sourceId] ?? null,
    evidence: evidenceClassOf(eventType),
    outputLanguage: 'vi',
    benchSet: 'all' as const,
  };
  const template = selectTemplate(db, files, {
    section: 'item',
    eventType,
    lane: card.lane,
    context: templateContext,
  });
  const verifierTemplate = selectTemplate(db, files, {
    section: 'verifier',
    eventType,
    lane: card.lane,
    context: templateContext,
  });
  if (!template || !verifierTemplate) {
    return {
      ...base,
      status: 'skipped',
      reason: template ? 'verifier_template_missing' : 'template_missing',
      keyPoints: [],
      bullets: 0,
      passing: 0,
    };
  }

  const prompt = buildComposePrompt({
    template,
    proposal,
    records,
    genericNames: files.genericNames,
    mode: 'key_points',
  });
  const auditorPreview = buildVerifierPrompt({
    template: verifierTemplate,
    records,
    output: emptyOutput(card.headline ?? '', []),
    shortIds: prompt.shortIds,
  });
  const spentBefore = composeTokensSpentToday(db, today);
  const worst = worstCaseTokens(prompt.prompt) + worstCaseTokens(auditorPreview.prompt, 1200, 2);
  if (spentBefore + worst > config.reserveTokens) {
    return { ...base, status: 'skipped', reason: 'budget', keyPoints: [], bullets: 0, passing: 0 };
  }

  const startedAt = Date.now();
  let llmResult;
  try {
    llmResult = await deps.llm(prompt.prompt, { temperature: 0 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    insertComposeBatch(db, {
      cardId: card.id,
      proposalId: null,
      templateId: template.id,
      templateVersion: template.version,
      modelVersion,
      promptHash: prompt.promptHash,
      tokensIn: 0,
      tokensOut: 0,
      status: 'error',
      error: message,
      now: nowIso,
    });
    return { ...base, status: 'llm_error', reason: message, keyPoints: [], bullets: 0, passing: 0 };
  }

  const tokensIn = Number.isFinite(llmResult.tokensIn) ? Math.max(0, Math.trunc(llmResult.tokensIn)) : 0;
  const tokensOut = Number.isFinite(llmResult.tokensOut) ? Math.max(0, Math.trunc(llmResult.tokensOut)) : 0;
  const resultBase = { ...base, tokensIn, tokensOut };
  const writerBatchId = insertComposeBatch(db, {
    cardId: card.id,
    proposalId: null,
    templateId: template.id,
    templateVersion: template.version,
    modelVersion,
    promptHash: prompt.promptHash,
    tokensIn,
    tokensOut,
    status: 'ok',
    error: null,
    now: nowIso,
  });
  insertComposeCost(db, { tokens: tokensIn + tokensOut, sourceId: proposal.sourceId, modelVersion, now: nowIso });
  insertAgentAction(db, {
    role: 'writer',
    action: 'compose_key_points',
    objectType: 'card',
    objectId: String(card.id),
    cardId: card.id,
    decision: { mode: 'key_points' },
    rawOutputText: llmResult.text,
    modelVersion,
    promptVersion: template.resolvedId ?? `${template.id}@${template.version}`,
    promptHash: prompt.promptHash,
    templateId: template.id,
    templateVersion: template.version,
    tokensIn,
    tokensOut,
    latencyMs: Date.now() - startedAt,
    reversible: true,
    outcome: 'accepted',
    now: nowIso,
  });

  let bullets: Sentence[] = [];
  const parseIssues: ComposeIssue[] = [];
  try {
    const raw = extractComposeJson(llmResult.text) as Record<string, unknown> | null;
    bullets = readKeyPoints(raw?.y_chinh, prompt.shortIds, parseIssues);
  } catch (error) {
    parseIssues.push({
      check: 'y_chinh',
      message: `JSON không đọc được: ${error instanceof Error ? error.message : 'bad_json'}`,
      warning: true,
    });
    bullets = [];
  }

  const output = emptyOutput(card.headline ?? '', bullets);
  const context: ComposeCheckContext = {
    raw: null,
    output,
    shapeIssues: [],
    template,
    records,
    proposal,
    shortIds: prompt.shortIds,
    now,
    eventAgeAsOf: null,
    genericNames: files.genericNames,
    maxEventAgeDays: config.maxEventAgeDays,
  };
  const checked = checkKeyPoints(context, bullets);
  insertComposeChecks(db, writerBatchId, [...parseIssues, ...checked.issues], nowIso);

  if (checked.passing.length === 0) {
    return {
      ...resultBase,
      status: 'ok',
      reason: null,
      keyPoints: [],
      bullets: bullets.length,
      passing: 0,
    };
  }

  const auditOutput = emptyOutput(card.headline ?? '', checked.passing);
  const verifierInput = buildVerifierPrompt({
    template: verifierTemplate,
    records,
    output: auditOutput,
    shortIds: prompt.shortIds,
  });
  const auditorStartedAt = Date.now();
  let auditorResult;
  try {
    auditorResult = await deps.auditorLlm(verifierInput.prompt, { temperature: 0 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    insertComposeBatch(db, {
      cardId: card.id,
      proposalId: null,
      templateId: verifierTemplate.id,
      templateVersion: verifierTemplate.version,
      modelVersion: auditorModel,
      promptHash: verifierInput.promptHash,
      tokensIn: 0,
      tokensOut: 0,
      status: 'error',
      error: message,
      now: nowIso,
    });
    return {
      ...resultBase,
      status: 'audit_infra',
      reason: message,
      keyPoints: [],
      bullets: bullets.length,
      passing: checked.passing.length,
    };
  }

  const auditorIn = Number.isFinite(auditorResult.tokensIn)
    ? Math.max(0, Math.trunc(auditorResult.tokensIn))
    : 0;
  const auditorOut = Number.isFinite(auditorResult.tokensOut)
    ? Math.max(0, Math.trunc(auditorResult.tokensOut))
    : 0;
  const verifierBatchId = insertComposeBatch(db, {
    cardId: card.id,
    proposalId: null,
    templateId: verifierTemplate.id,
    templateVersion: verifierTemplate.version,
    modelVersion: auditorModel,
    promptHash: verifierInput.promptHash,
    tokensIn: auditorIn,
    tokensOut: auditorOut,
    status: 'ok',
    error: null,
    now: nowIso,
  });
  insertComposeCost(db, {
    tokens: auditorIn + auditorOut,
    sourceId: proposal.sourceId,
    modelVersion: auditorModel,
    now: nowIso,
  });
  const parsed = parseVerdicts(
    auditorResult.text,
    verifierInput,
    files.genericNames,
    proposal.entityName,
  );
  insertComposeChecks(db, verifierBatchId, parsed.issues, nowIso);
  const blockingAudit = parsed.issues.filter((item) => item.warning !== true);
  insertAgentAction(db, {
    role: 'auditor',
    action: 'cross_check_key_points',
    objectType: 'card',
    objectId: String(card.id),
    cardId: card.id,
    decision: {
      accepted: !parsed.infra && blockingAudit.length === 0,
      issues: parsed.issues,
      verdicts: parsed.verdicts.length,
      audited_by: auditedBy,
    },
    evidence: { verdicts: parsed.verdicts, audited_by: auditedBy },
    rawOutputText: auditorResult.text,
    modelVersion: auditorModel,
    promptVersion:
      verifierTemplate.resolvedId ?? `${verifierTemplate.id}@${verifierTemplate.version}`,
    promptHash: verifierInput.promptHash,
    templateId: verifierTemplate.id,
    templateVersion: verifierTemplate.version,
    tokensIn: auditorIn,
    tokensOut: auditorOut,
    latencyMs: Date.now() - auditorStartedAt,
    reversible: true,
    outcome: parsed.infra ? 'error' : blockingAudit.length === 0 ? 'accepted' : 'rejected',
    now: nowIso,
  });

  const totalTokens = {
    tokensIn: tokensIn + auditorIn,
    tokensOut: tokensOut + auditorOut,
  };
  if (parsed.infra) {
    return {
      ...resultBase,
      ...totalTokens,
      status: 'audit_infra',
      reason: parsed.issues[0]?.message ?? 'Auditor trả rỗng hoặc sai khuôn',
      keyPoints: [],
      bullets: bullets.length,
      passing: checked.passing.length,
    };
  }

  const keyPoints = keyPointsFromVerdicts(
    checked.passing,
    parsed.keyPointVerdicts,
    0,
    fullRecordIds(prompt.shortIds),
  );
  return {
    ...resultBase,
    ...totalTokens,
    status: 'ok',
    reason: null,
    keyPoints,
    bullets: bullets.length,
    passing: checked.passing.length,
  };
}

/**
 * Khuôn lưu `key_points_json` (016): `record_id` viết kiểu cột DB, không phải
 * `recordId` của mã TypeScript, để người đọc SQL thấy đúng tên trường nguồn.
 */
export function serializeKeyPoints(keyPoints: KeyPoint[]): string {
  return JSON.stringify(
    keyPoints.map((point) => ({
      text: point.text,
      spans: point.spans.map((span) => ({
        record_id: span.recordId,
        field: span.field,
        start: span.start,
        end: span.end,
        evidence: span.evidence,
      })),
    })),
  );
}

/** Ghi Ý chính đã đạt kiểm vào thẻ; rỗng vẫn ghi `[]` để lần sau không viết lại. */
export function storeCardKeyPoints(
  db: Db,
  cardId: number,
  keyPoints: KeyPoint[],
  options: { modelVersion: string; now?: Date },
): void {
  const nowIso = (options.now ?? new Date()).toISOString();
  const info = db
    .prepare(
      `UPDATE card
          SET key_points_json = ?, key_points_model_version = ?, key_points_written_at = ?,
              key_points_attempts = key_points_attempts + 1, updated_at = ?
        WHERE id = ?`,
    )
    .run(serializeKeyPoints(keyPoints), options.modelVersion, nowIso, nowIso, cardId);
  if (info.changes === 0) throw new Error(`Không có thẻ id ${cardId}`);
}

/** Đánh dấu một lượt thử viết Ý chính bị lỗi (không có kết quả) để có trần thử. */
export function markKeyPointsAttempt(db: Db, cardId: number): void {
  db.prepare('UPDATE card SET key_points_attempts = key_points_attempts + 1 WHERE id = ?').run(cardId);
}
