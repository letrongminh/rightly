import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Db } from '../db/connect.ts';
import { foldVi } from '../db/search.ts';
import { insertCostEvent } from '../db/repo.ts';
import { countedWords, loadVoiceLint, splitSentences } from '../compose/checks.ts';
import { estimateTokens, vnDayRange } from '../compose/budget.ts';
import { namesNeedingEvidence, numberMentions } from '../compose/grounding.ts';
import { insertAgentAction } from '../compose/logging.ts';
import { createRoleLlm, roleSpec } from '../select/llm.ts';
import type { Llm } from '../select/select.ts';
import { DEFAULT_PERSONAL_CONFIG, loadWorkerConfig } from '../worker/config.ts';
import type { PersonalConfig } from '../worker/config.ts';
import { vnDay } from '../worker/time.ts';
import type { ReaderProfileData } from './profile.ts';

/**
 * Câu nối cá nhân (planning/tin-noi-ve-minh.md việc 3, CPO 07/12/2026).
 *
 * Một mệnh đề nối ở cuối Nhận định, nói tin chạm MẢNG nào của người đọc. Đây là
 * chỗ DUY NHẤT được xưng "bạn". Câu chỉ dựa trên tin thật và hồ sơ người đọc;
 * qua bộ kiểm giọng hiện có (không "!", không URL, câu ≤ 50 từ không kể tên
 * riêng, cụm cấm) cộng luật riêng: không gọi ai là đối thủ / khách hàng, và
 * mọi tên riêng hay con số phải có trong tin hoặc hồ sơ.
 *
 * Dùng chung theo `profile_hash` (product + segments đã gập chữ, sắp xếp): hai
 * người khai giống nhau dùng chung một dòng, chỉ một lần gọi LLM. LLM trả
 * `{"relevant": false}` khi tin không chạm mảng của người đọc; khi đó lưu dòng
 * `not_relevant` để không hỏi lại, và không hiện gì.
 */

export type PersonalClauseStatus = 'ok' | 'not_relevant' | 'rejected';

export interface PersonalClauseRow {
  card_id: number;
  profile_hash: string;
  clause: string | null;
  relevant: boolean;
  status: PersonalClauseStatus;
  model: string | null;
  written_at: string;
}

export interface PersonalClauseView {
  clause: string | null;
  /** Chưa có dòng trong DB: chèn chỗ trống để client gọi API viết nền. */
  pending: boolean;
}

export interface ClauseRecord {
  title: string | null;
  text: string | null;
  quote: string | null;
  orgName: string | null;
}

export interface ClauseCardMaterial {
  cardId: number;
  headline: string;
  body: string | null;
  consequence: string | null;
  quote: string | null;
  entityName: string | null;
  records: ClauseRecord[];
}

export interface PersonalClauseProfile {
  product: string | null;
  segments: string[];
}

export interface GenerateResult {
  clause: string | null;
  relevant: boolean;
  status: PersonalClauseStatus | 'no_budget' | 'error' | 'missing_card';
}

/** Hồ sơ đã chuẩn hoá để băm; công ty không tính (CPO: khoá là product + segments). */
export function normalizedProfileKey(profile: PersonalClauseProfile): string {
  const product = foldVi(profile.product ?? '');
  const segments = [...new Set(profile.segments.map((segment) => foldVi(segment)).filter(Boolean))].sort();
  return JSON.stringify({ product, segments });
}

export function profileHashOf(profile: PersonalClauseProfile): string {
  return createHash('sha256').update(normalizedProfileKey(profile)).digest('hex');
}

export function loadCardMaterial(db: Db, cardId: number): ClauseCardMaterial | null {
  const row = db
    .prepare(
      `SELECT c.id, c.headline_vi, c.body_vi, c.consequence_vi, c.record_ids_json,
              e.name AS entity_name
         FROM card c LEFT JOIN entity e ON e.id = c.entity_id
        WHERE c.id = ? AND c.status = 'published'`,
    )
    .get(cardId) as
    | {
        id: number;
        headline_vi: string | null;
        body_vi: string | null;
        consequence_vi: string | null;
        record_ids_json: string;
        entity_name: string | null;
      }
    | undefined;
  if (!row) return null;

  let ids: unknown;
  try {
    ids = JSON.parse(row.record_ids_json);
  } catch {
    ids = [];
  }
  const wanted = Array.isArray(ids)
    ? [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))]
    : [];
  const records: ClauseRecord[] = [];
  if (wanted.length > 0) {
    const found = db
      .prepare(
        `SELECT record_id, title, text, quote, org_name
           FROM source_record
          WHERE record_id IN (${wanted.map(() => '?').join(', ')})`,
      )
      .all(...wanted) as Array<{
      record_id: string;
      title: string | null;
      text: string | null;
      quote: string | null;
      org_name: string | null;
    }>;
    const byId = new Map(found.map((record) => [record.record_id, record]));
    for (const id of wanted) {
      const record = byId.get(id);
      if (!record) continue;
      records.push({
        title: record.title,
        text: record.text,
        quote: record.quote,
        orgName: record.org_name,
      });
    }
  }

  const primary = records[0];
  return {
    cardId: row.id,
    headline: row.headline_vi ?? '',
    body: row.body_vi,
    consequence: row.consequence_vi,
    quote: primary?.quote ?? null,
    entityName: row.entity_name,
    records,
  };
}

function clip(text: string | null | undefined, max: number): string {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/** Prompt vai writer; chỉ trả JSON để code kiểm và lưu. */
export function buildPersonalClausePrompt(
  profile: PersonalClauseProfile,
  card: ClauseCardMaterial,
): string {
  const product = clip(profile.product, 200) || '(chưa khai)';
  const segments = profile.segments.length > 0 ? profile.segments.map((s) => clip(s, 40)).join(', ') : '(chưa khai)';
  const lines = card.records
    .map((record, index) => {
      const title = clip(record.title, 160);
      const org = clip(record.orgName, 80);
      const quote = clip(record.quote, 200);
      const text = clip(record.text, 300);
      return [
        `  ${index + 1}. ${title || '(không tiêu đề)'}${org ? ` — ${org}` : ''}`,
        quote ? `     Trích: ${quote}` : '',
        text ? `     Nội dung: ${text}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return `Bạn là người viết của RIGHTLY. Viết MỘT mệnh đề nối ngắn cho người đọc dưới đây, nói tin này chạm mảng nào của họ.

HỒ SƠ NGƯỜI ĐỌC
- Sản phẩm đang làm: ${product}
- Nhóm khách / ngành: ${segments}

TIN
- Tiêu đề: ${clip(card.headline, 200) || '(không tiêu đề)'}
- Tóm tắt: ${clip(card.body, 500) || '(không có)'}
- Nhận định: ${clip(card.consequence, 500) || '(không có)'}
- Thực thể: ${clip(card.entityName, 120) || '(không rõ)'}
- Bản ghi nguồn:
${lines || '  (không có)'}

MẶC ĐỊNH LÀ KHÔNG CHẠM, trừ khi đối chiếu dưới đây cho kết quả có.
Đối chiếu từng mục trong hồ sơ (sản phẩm, từng nhóm khách / ngành) với chữ của TIN:
- CHẠM khi tin nói ra chữ chính mục đó hoặc một thứ thuộc mục đó. Mục rộng cũng tính: hồ sơ khai "AI" thì tin về model, agent, chip AI là chạm (match "AI"); hồ sơ khai "Bán lẻ" thì tin về chuỗi bán lẻ là chạm.
- KHÔNG CHẠM khi không mục nào xuất hiện trong tin và phải suy diễn mới nối được ("có thể dùng để…", "gợi mở hướng…", "hỗ trợ bạn…").
Ví dụ: hồ sơ "Phần mềm kế toán; Bán lẻ" + tin "NVIDIA đưa chip mới lên đám mây" → {"relevant": false}.
Ví dụ: hồ sơ "Nền tảng tuyển dụng; AI" + tin "NVIDIA đưa chip AI mới lên đám mây" → chạm, match "AI".

LUẬT
- Chỉ nói tin chạm MẢNG nào của người đọc (sản phẩm hoặc nhóm khách). Không khuyên mua bán, không chào hàng, không gợi ý người đọc nên làm gì.
- "match": chép NGUYÊN VĂN mục trong hồ sơ bị chạm (cả tên sản phẩm hoặc một nhóm khách).
- "evidence": chép NGUYÊN VĂN một cụm ngắn (3–15 từ) trong TIN cho thấy điều đó; không diễn đạt lại.
- Không gọi ai là đối thủ hay khách hàng; không dùng các cụm "đối thủ", "đối thủ cạnh tranh", "khách hàng tiềm năng", "khách tiềm năng".
- Được xưng "bạn" đúng một lần, tự nhiên. Không nhắc tên RIGHTLY.
- Mọi tên riêng và con số phải có trong tin hoặc hồ sơ; không bịa.
- Không dấu "!", không URL, tối đa 50 từ.
- Nếu tin KHÔNG chạm mảng của người đọc, trả đúng: {"relevant": false}
- Nếu có, trả đúng một đối tượng JSON: {"relevant": true, "match": "<mục hồ sơ>", "evidence": "<cụm nguyên văn trong tin>", "clause": "<mệnh đề>"}
- "clause" nêu điều cụ thể trong tin chạm mục nào, không viết câu chung chung kiểu "Tin này chạm mảng X".
Ví dụ câu đạt: "Chuỗi bán lẻ đổi phần mềm quản lý khách hàng, đúng mảng CRM cho bán lẻ bạn đang làm."
Chỉ trả JSON, không thêm chữ.`;
}

interface ParsedAnswer {
  relevant: boolean;
  clause: string | null;
  match: string | null;
  evidence: string | null;
}

export function parseClauseAnswer(text: string): ParsedAnswer | null {
  const raw = String(text ?? '')
    .replace(/^\s*```(?:json)?/i, '')
    .replace(/```\s*$/, '')
    .trim();
  if (raw.length === 0) return null;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const row = parsed as Record<string, unknown>;
  if (row.relevant === false) return { relevant: false, clause: null, match: null, evidence: null };
  const tidy = (value: unknown): string =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  const clause = tidy(row.clause);
  if (clause.length === 0) return null;
  const match = tidy(row.match);
  const evidence = tidy(row.evidence);
  return { relevant: true, clause, match: match || null, evidence: evidence || null };
}

/** Chữ của TIN (không gồm hồ sơ) để đối chiếu bằng chứng. */
function newsTextOf(card: ClauseCardMaterial): string {
  const records = card.records
    .map((record) => [record.title, record.text, record.quote].filter(Boolean).join(' '))
    .join(' ');
  return [card.headline, card.body, card.consequence, card.quote, records].filter(Boolean).join(' ');
}

/**
 * Lý do chạm phải kiểm được, không tin lời LLM: `match` là một mục có thật trong
 * hồ sơ, `evidence` là cụm chép nguyên văn từ tin (≥ 3 từ). Thiếu một trong hai
 * thì câu nối là suy diễn, không hiện (kiểm thật 08/12/2026: hồ sơ "phần mềm kế
 * toán" bị nối với mọi tin AI khi chỉ hỏi LLM có chạm hay không).
 */
export function checkClauseGrounds(
  answer: { match: string | null; evidence: string | null },
  profile: PersonalClauseProfile,
  card: ClauseCardMaterial,
): string[] {
  const issues: string[] = [];
  const match = foldVi(answer.match ?? '').trim();
  const items = [profile.product ?? '', ...profile.segments].map((item) => foldVi(item).trim()).filter(Boolean);
  if (match.length < 2) issues.push('thiếu mục hồ sơ bị chạm');
  else if (!items.some((item) => item.includes(match) || match.includes(item))) {
    issues.push(`mục "${answer.match}" không có trong hồ sơ`);
  }
  const evidence = foldVi(answer.evidence ?? '').replace(/[“”"'.…]/g, ' ').replace(/\s+/g, ' ').trim();
  const news = foldVi(newsTextOf(card)).replace(/[“”"'.…]/g, ' ').replace(/\s+/g, ' ');
  if (evidence.split(' ').filter(Boolean).length < 3) issues.push('thiếu cụm bằng chứng trong tin');
  else if (!news.includes(evidence)) issues.push('cụm bằng chứng không có nguyên văn trong tin');
  return issues;
}

/** Cụm cấm riêng của câu nối: không gọi ai là đối thủ hay khách (CPO 07/12/2026). */
const PERSONAL_BANNED = ['đối thủ', 'khách hàng tiềm năng', 'khách tiềm năng', 'đối thủ cạnh tranh'];

function corpusOf(profile: PersonalClauseProfile, card: ClauseCardMaterial): string {
  const records = card.records
    .map((record) => [record.title, record.text, record.quote, record.orgName].filter(Boolean).join(' '))
    .join(' ');
  return [card.headline, card.body, card.consequence, card.quote, card.entityName, records, profile.product, ...profile.segments]
    .filter(Boolean)
    .join(' ');
}

export interface ClauseCheckResult {
  ok: boolean;
  issues: string[];
}

/**
 * Kiểm câu nối: giọng (dùng `config/voice_lint.json`), cấm gọi ai là đối thủ hay
 * khách, và mọi tên riêng / con số phải có trong tin hoặc hồ sơ. Dùng chung bộ
 * nhận tên và số với bản tin (`compose/grounding.ts`) để không lọt tên bịa.
 */
export function checkPersonalClause(
  clause: string,
  profile: PersonalClauseProfile,
  card: ClauseCardMaterial,
): ClauseCheckResult {
  const issues: string[] = [];
  const text = String(clause ?? '').replace(/\s+/g, ' ').trim();
  if (text.length === 0) return { ok: false, issues: ['câu rỗng'] };

  const config = loadVoiceLint();
  const low = foldVi(text);
  if (text.includes('!')) issues.push('dấu "!"');
  if (/(?:https?:\/\/|www\.)\S+/iu.test(text)) issues.push('có URL');
  for (const phrase of config.banned_phrases ?? []) {
    if (low.includes(foldVi(phrase))) issues.push(`cụm bị cấm "${phrase}"`);
  }
  for (const pattern of config.banned_patterns ?? []) {
    if (new RegExp(pattern.pattern, 'iu').test(text)) issues.push(`mẫu bị cấm "${pattern.label ?? pattern.id}"`);
  }
  for (const phrase of PERSONAL_BANNED) {
    if (low.includes(foldVi(phrase))) issues.push(`cụm bị cấm "${phrase}"`);
  }

  const names = [
    card.entityName ?? '',
    ...card.records.map((record) => record.orgName ?? ''),
  ].filter((name) => name.trim().length > 0);
  const maxWords = config.max_words_per_sentence ?? 50;
  const corpus = corpusOf(profile, card);
  const corpusFold = foldVi(corpus);

  const sentences = splitSentences(text);
  for (const sentence of sentences.length > 0 ? sentences : [text]) {
    const words = countedWords(sentence, names);
    if (words > maxWords) issues.push(`câu dài ${words} từ không kể tên riêng (tối đa ${maxWords})`);
  }

  // Tên riêng: phải có nguyên văn (đã gập chữ) trong tin hoặc hồ sơ.
  for (const name of namesNeedingEvidence(text, [])) {
    if (!corpusFold.includes(foldVi(name))) issues.push(`tên "${name}" không có trong tin hoặc hồ sơ`);
  }
  // Con số: chỉ dùng số đã có trong tin hoặc hồ sơ.
  const allowedNumbers = numberMentions(corpus).map((mention) => mention.value);
  for (const mention of numberMentions(text)) {
    if (!allowedNumbers.some((value) => Math.abs(value - mention.value) < 1e-9)) {
      issues.push(`số "${mention.raw}" không có trong tin hoặc hồ sơ`);
    }
  }

  return { ok: issues.length === 0, issues };
}

export function readPersonalClause(
  db: Db,
  cardId: number,
  profileHash: string,
): PersonalClauseRow | null {
  const row = db
    .prepare(
      `SELECT card_id, profile_hash, clause, relevant, status, model, written_at
         FROM personal_clause
        WHERE card_id = ? AND profile_hash = ?`,
    )
    .get(cardId, profileHash) as
    | {
        card_id: number;
        profile_hash: string;
        clause: string | null;
        relevant: number;
        status: PersonalClauseStatus;
        model: string | null;
        written_at: string;
      }
    | undefined;
  if (!row) return null;
  return { ...row, relevant: row.relevant === 1 };
}

function insertPersonalClause(
  db: Db,
  input: {
    cardId: number;
    profileHash: string;
    clause: string | null;
    relevant: boolean;
    status: PersonalClauseStatus;
    model: string | null;
    now: string;
  },
): void {
  db.prepare(
    `INSERT INTO personal_clause (card_id, profile_hash, clause, relevant, status, model, written_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(card_id, profile_hash) DO NOTHING`,
  ).run(
    input.cardId,
    input.profileHash,
    input.clause,
    input.relevant ? 1 : 0,
    input.status,
    input.model,
    input.now,
  );
}

/** Token câu nối đã dùng trong ngày VN (đọc nhật ký agent_action). */
export function personalTokensSpentToday(db: Db, day: string): number {
  const range = vnDayRange(day);
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(tokens_in + tokens_out), 0) AS total
         FROM agent_action
        WHERE action IN ('personal_clause', 'personal_clause_audit')
          AND created_at >= ? AND created_at < ?`,
    )
    .get(range.start, range.end) as { total: number } | undefined;
  return Number(row?.total ?? 0);
}

let configCache: { path: string; personal: PersonalConfig } | null = null;

/** Trần ngày từ `config/worker.json` (`personal`); thiếu file thì dùng mặc định. */
export function resolvePersonalConfig(env: NodeJS.ProcessEnv = process.env): PersonalConfig {
  const configured = (env.RIGHTLY_WORKER_CONFIG ?? '').trim();
  const candidates = configured
    ? [configured]
    : [join(process.cwd(), '..', 'config', 'worker.json'), join(process.cwd(), 'config', 'worker.json')];
  const path = candidates.find((candidate) => existsSync(candidate));
  if (!path) return DEFAULT_PERSONAL_CONFIG;
  if (configCache && configCache.path === path) return configCache.personal;
  const personal = loadWorkerConfig(path).personal;
  configCache = { path, personal };
  return personal;
}

/** Prompt vai auditor: chỉ hỏi có/không, không viết lại câu. */
export function buildClauseAuditPrompt(input: { match: string; evidence: string; headline: string }): string {
  return `Bạn là người kiểm của RIGHTLY. Trả lời một câu hỏi có/không, khắt khe.

Mục trong hồ sơ người đọc: "${clip(input.match, 200)}"
Tiêu đề tin: "${clip(input.headline, 200)}"
Cụm chép từ tin: "${clip(input.evidence, 300)}"

Câu hỏi: cụm chép từ tin có nói về CHÍNH mục hồ sơ đó (cùng loại sản phẩm, hoặc đúng nhóm khách / ngành đó, hoặc một thứ thuộc mảng đó) không?
- Từ gần nghĩa nhưng khác mảng là KHÔNG: "kỹ thuật phần mềm" không phải "phần mềm kế toán"; "bán hàng" không phải "Bán lẻ"; "dữ liệu" không phải "kế toán".
- Mảng rộng vẫn tính nếu đúng mảng: mục "AI" + cụm "xây dựng agent" là CÓ.
Chỉ trả JSON: {"ok": true} hoặc {"ok": false}`;
}

export function parseAuditAnswer(text: string): boolean | null {
  const match = /"ok"\s*:\s*(true|false)/u.exec(String(text ?? ''));
  return match ? match[1] === 'true' : null;
}

/** Log một lượt gọi LLM của câu nối: agent_action + cost_event origin 'personal'. */
function logPersonalCall(
  db: Db,
  input: {
    role: 'writer' | 'auditor';
    action: string;
    cardId: number;
    hash: string;
    text: string;
    model: string;
    tokensIn: number;
    tokensOut: number;
    at: string;
  },
): void {
  const tokens = input.tokensIn + input.tokensOut;
  if (tokens <= 0) return;
  insertAgentAction(db, {
    role: input.role,
    action: input.action,
    objectType: 'card',
    objectId: String(input.cardId),
    cardId: input.cardId,
    decision: { profile_hash: input.hash },
    rawOutputText: input.text,
    modelVersion: input.model,
    tokensIn: input.tokensIn,
    tokensOut: input.tokensOut,
    outcome: 'ok',
    now: input.at,
  });
  insertCostEvent(db, {
    ts: input.at,
    runId: null,
    sourceId: null,
    origin: 'personal',
    actorId: input.model,
    kind: 'llm',
    quantity: tokens,
    unit: 'token',
    unitPriceMicroUsd: 0,
    amountMicroUsd: 0,
  });
}

async function auditClauseLink(
  db: Db,
  input: {
    cardId: number;
    hash: string;
    match: string;
    evidence: string;
    headline: string;
    auditor: Llm | undefined;
    at: string;
  },
): Promise<{ verdict: boolean | 'error' }> {
  let model: string;
  let auditor: Llm;
  try {
    model = roleSpec('auditor').model;
    auditor = input.auditor ?? createRoleLlm('auditor');
  } catch {
    return { verdict: 'error' };
  }
  try {
    const result = await auditor(buildClauseAuditPrompt(input), { maxTokens: 60, temperature: 0 });
    logPersonalCall(db, {
      role: 'auditor',
      action: 'personal_clause_audit',
      cardId: input.cardId,
      hash: input.hash,
      text: result.text,
      model,
      tokensIn: Math.max(0, Math.trunc(result.tokensIn ?? 0)),
      tokensOut: Math.max(0, Math.trunc(result.tokensOut ?? 0)),
      at: input.at,
    });
    const ok = parseAuditAnswer(result.text);
    // Trả lời không đọc được: coi như không xác nhận (không hiện câu).
    return { verdict: ok === true };
  } catch (error) {
    console.error(`[personal-clause] gọi auditor lỗi: ${error instanceof Error ? error.message : String(error)}`);
    return { verdict: 'error' };
  }
}

export interface PersonalClauseDeps {
  llm?: Llm;
  /** Model kiểm lượt hai; `null` = bỏ lượt kiểm (chỉ dùng trong test cũ). */
  auditor?: Llm | null;
  now?: Date;
  maxTokensPerDay?: number;
}

/**
 * Trả câu nối đã có, hoặc gọi LLM một lần rồi lưu. Không ném lỗi ra ngoài:
 * trang tin không được hỏng vì câu nối.
 */
export async function personalClauseForProfile(
  db: Db,
  input: { cardId: number; profile: PersonalClauseProfile },
  deps: PersonalClauseDeps = {},
): Promise<GenerateResult> {
  const now = deps.now ?? new Date();
  const at = now.toISOString();
  const hash = profileHashOf(input.profile);
  const card = loadCardMaterial(db, input.cardId);
  if (!card) return { clause: null, relevant: false, status: 'missing_card' };

  const existing = readPersonalClause(db, input.cardId, hash);
  if (existing) {
    return {
      clause: existing.relevant ? existing.clause : null,
      relevant: existing.relevant,
      status: existing.status,
    };
  }

  const prompt = buildPersonalClausePrompt(input.profile, card);
  const cap = deps.maxTokensPerDay ?? resolvePersonalConfig().maxTokensPerDay;
  const spent = personalTokensSpentToday(db, vnDay(now));
  // Ước lượng xấu nhất: prompt + phần sinh 300 token + lượt kiểm auditor ~300.
  const estimate = estimateTokens(prompt) + 300 + 300;
  if (spent + estimate > cap) {
    return { clause: null, relevant: false, status: 'no_budget' };
  }

  let model: string;
  let llm: Llm;
  try {
    model = roleSpec('writer').model;
    llm = deps.llm ?? createRoleLlm('writer');
  } catch {
    // Thiếu cấu hình vai: coi như lỗi hạ tầng, trang không hỏng, lần sau còn thử.
    return { clause: null, relevant: false, status: 'error' };
  }
  let answerText: string;
  let tokensIn = 0;
  let tokensOut = 0;
  try {
    const result = await llm(prompt, { maxTokens: 300, temperature: 0 });
    answerText = result.text;
    tokensIn = Math.max(0, Math.trunc(result.tokensIn ?? 0));
    tokensOut = Math.max(0, Math.trunc(result.tokensOut ?? 0));
  } catch (error) {
    // Lỗi hạ tầng: không lưu dòng, lần xem sau còn thử lại.
    console.error(`[personal-clause] gọi writer lỗi: ${error instanceof Error ? error.message : String(error)}`);
    return { clause: null, relevant: false, status: 'error' };
  }

  logPersonalCall(db, {
    role: 'writer',
    action: 'personal_clause',
    cardId: input.cardId,
    hash,
    text: answerText,
    model,
    tokensIn,
    tokensOut,
    at,
  });

  const parsed = parseClauseAnswer(answerText);
  if (!parsed) {
    insertPersonalClause(db, {
      cardId: input.cardId,
      profileHash: hash,
      clause: null,
      relevant: false,
      status: 'rejected',
      model,
      now: at,
    });
    return { clause: null, relevant: false, status: 'rejected' };
  }
  if (!parsed.relevant) {
    insertPersonalClause(db, {
      cardId: input.cardId,
      profileHash: hash,
      clause: null,
      relevant: false,
      status: 'not_relevant',
      model,
      now: at,
    });
    return { clause: null, relevant: false, status: 'not_relevant' };
  }

  const checked = checkPersonalClause(parsed.clause ?? '', input.profile, card);
  const groundIssues = checkClauseGrounds(parsed, input.profile, card);
  if (!checked.ok || groundIssues.length > 0) {
    insertPersonalClause(db, {
      cardId: input.cardId,
      profileHash: hash,
      clause: parsed.clause,
      relevant: false,
      status: 'rejected',
      model,
      now: at,
    });
    return { clause: null, relevant: false, status: 'rejected' };
  }

  // Lượt kiểm thứ hai bằng model khác (vai auditor): bằng chứng có thật sự cho
  // thấy tin nói về đúng mục hồ sơ không. Kiểm thật 08/12/2026: writer nối
  // "kỹ thuật phần mềm" với "phần mềm kế toán", "bán hàng" với "Bán lẻ".
  const audit = deps.auditor === null ? { verdict: true } : await auditClauseLink(db, {
    cardId: input.cardId,
    hash,
    match: parsed.match ?? '',
    evidence: parsed.evidence ?? '',
    headline: card.headline,
    auditor: deps.auditor,
    at,
  });
  if (audit.verdict === 'error') return { clause: null, relevant: false, status: 'error' };
  if (!audit.verdict) {
    insertPersonalClause(db, {
      cardId: input.cardId,
      profileHash: hash,
      clause: parsed.clause,
      relevant: false,
      status: 'not_relevant',
      model,
      now: at,
    });
    return { clause: null, relevant: false, status: 'not_relevant' };
  }

  insertPersonalClause(db, {
    cardId: input.cardId,
    profileHash: hash,
    clause: parsed.clause,
    relevant: true,
    status: 'ok',
    model,
    now: at,
  });
  return { clause: parsed.clause, relevant: true, status: 'ok' };
}

/** Câu nối để dựng trang, không gọi LLM: có dòng thì trả, chưa có thì `pending`. */
export function personalClauseViewForProfile(
  db: Db,
  profile: PersonalClauseProfile,
  cardId: number,
): PersonalClauseView | null {
  const row = readPersonalClause(db, cardId, profileHashOf(profile));
  if (!row) return { clause: null, pending: true };
  if (row.relevant && row.clause) return { clause: row.clause, pending: false };
  return null;
}

export function personalProfileOf(profile: ReaderProfileData): PersonalClauseProfile {
  return { product: profile.product, segments: profile.segments };
}
