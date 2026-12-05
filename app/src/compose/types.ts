import type { Db } from '../db/connect.ts';
import type { Llm } from '../select/select.ts';
import type { ComposeConfig } from '../worker/config.ts';

/** Một đề xuất đưa vào bộ viết (đọc từ `selection_proposal` hoặc dựng cho bộ đo). */
export interface ComposeProposal {
  /** NULL khi chạy bộ đo trên mục lựa chọn tay, không có dòng DB. */
  id: number | null;
  sourceId: string;
  runId: string;
  recordIds: string[];
  entityId: string | null;
  entityName: string;
  lane: string | null;
  tags: string[];
  reason: string | null;
}

/**
 * Bản ghi nguồn cho bộ viết. `metrics`/`attrs`/`dates` là các trường CÓ KIỂU:
 * chỉ chúng mới được làm nguồn cho số trong câu (07 §5 hàng Số). Mã định danh
 * (`externalId`, `attrs.notice_no`…) và chữ tự do không bao giờ là nguồn số.
 */
export interface ComposeRecord {
  recordId: string;
  sourceId: string;
  externalId?: string | null;
  title?: string | null;
  text?: string | null;
  quote?: string | null;
  orgName?: string | null;
  url?: string | null;
  publishedAt?: string | null;
  observedAt: string;
  eventTypes?: string[];
  /** Trường số có kiểu (`metrics.points`, `attrs.recruits`…). */
  metrics?: Record<string, unknown> | null;
  /** Trường có kiểu khác (địa điểm, kênh, chức danh…); không dùng làm nguồn số. */
  attrs?: Record<string, unknown> | null;
  /** Ngày có kiểu: published_at, observed_at, expires_at, starts_at, deadline_at… */
  dates?: Record<string, string | null> | null;
}

export interface TypedField {
  path: string;
  kind: 'number' | 'date';
  numeric?: number;
  iso?: string;
}

export type TemplateSection = 'lead' | 'item' | 'issue_intro' | 'noi_ca_nhan' | 'verifier';

export interface TemplateOutputField {
  max_chars?: number;
  max_items?: number;
}

export interface ContentTemplate {
  id: string;
  version: number;
  section: TemplateSection;
  applies_to: { event_types: string[]; lanes: string[] };
  inputs: string[];
  output: Record<string, TemplateOutputField>;
  rules: string[];
  voice: string;
  /** Cụm rào bắt buộc cho sự kiện `evidence_class: secondary` (07 §5). */
  hedge_phrases?: string[];
  examples: {
    input_ref: string;
    source?: { url?: string; quote?: string };
    good?: unknown;
    bad?: unknown;
    why_bad?: string;
  }[];
}

export interface TemplatePointer {
  section: TemplateSection;
  eventType: string;
  templateId: string;
  templateVersion: number;
}

export interface ContentConfigFiles {
  templates: ContentTemplate[];
  genericNames: string[];
  /** Con trỏ mặc định (config) khi DB `template_active` chưa có dòng. */
  templateActive: TemplatePointer[];
}

export interface ValueRef {
  /** Mã ngắn trong prompt (`r1`…) đã trỏ về `ComposeRecord.recordId`. */
  recordId: string;
  field: string;
}

export interface Sentence {
  text: string;
  valueRefs: ValueRef[];
  entityRefs: string[];
  negated: boolean;
}

export interface ComposeOutput {
  tieuDe: Sentence;
  tomTat: Sentence[];
  nhanDinh: Sentence[];
}

export interface ComposeText {
  tieuDe: string;
  tomTat: string;
  nhanDinh: string;
  templateId: string;
  templateVersion: number;
  promptHash: string;
  modelVersion: string;
}

export interface ComposeIssue {
  check: string;
  message: string;
  offendingText?: string;
  warning?: boolean;
}

export interface ComposeCheckResult {
  name: string;
  blocking: boolean;
  passed: boolean;
  issues: ComposeIssue[];
}

export type DeferReason =
  | 'budget'
  | 'llm_error'
  | 'shape'
  | 'length'
  | 'voice'
  | 'link'
  | 'event_age'
  | 'number'
  | 'name'
  | 'negation'
  | 'attribution'
  | 'time'
  | 'hedge'
  | 'quote'
  | 'verifier'
  | 'template_missing'
  | 'records_missing'
  | 'dry_run';

export interface ComposeDeferred {
  status: 'deferred';
  reason: DeferReason;
  issues: ComposeIssue[];
  checks: ComposeCheckResult[];
  batchId: number | null;
  promptHash: string;
  templateId: string | null;
  templateVersion: number | null;
  tokensIn: number;
  tokensOut: number;
  /** Chỉ có khi `dryRun`: prompt đầu tiên, không gọi LLM. */
  prompt?: string;
}

export interface ComposeReady {
  status: 'published-ready';
  text: ComposeText;
  checks: ComposeCheckResult[];
  batchId: number;
  promptHash: string;
  templateId: string;
  templateVersion: number;
  tokensIn: number;
  tokensOut: number;
}

export type ComposeResult = ComposeReady | ComposeDeferred;

export interface ComposeDeps {
  llm: Llm;
  now?: Date;
  /** Tên model ghi vào DB; mặc định `deps.compose.model` hoặc select.model. */
  modelVersion?: string;
  /** Ghi đè một phần cấu hình compose (test/CLI). */
  compose?: Partial<ComposeConfig>;
  /** Ghi đè template (CLI `--template`). */
  templateId?: string;
  /** Thẻ đã có (B1b); chỉ để gắn nhật ký, không tự ghi chữ vào thẻ. */
  cardId?: number | null;
  /** `lead` khi tin là tin chính; mặc định `item`. */
  section?: 'lead' | 'item';
  /** Thư mục gốc `config/content` (test). */
  contentRoot?: string;
  /** Nội dung template đã nạp (test/bench). */
  config?: ContentConfigFiles;
  /** Chỉ dựng prompt đầu tiên, không gọi LLM, không ghi DB. */
  dryRun?: boolean;
  /** Bản ghi đã nạp sẵn (bench); mặc định đọc theo `proposal.recordIds`. */
  records?: ComposeRecord[];
  /** Bổ sung bộ kiểm của B1d2. */
  extraChecks?: ComposeCheck[];
  /** LLM cho lượt kiểm chéo; mặc định dùng chính `llm`. */
  verifierLlm?: Llm;
  /** Tắt lượt kiểm chéo LLM (test máy thuần, verify-bench). */
  skipVerifier?: boolean;
  log?: (message: string) => void;
}

export interface ComposeCheckContext {
  raw: unknown;
  output: ComposeOutput | null;
  shapeIssues: ComposeIssue[];
  template: ContentTemplate;
  records: ComposeRecord[];
  proposal: ComposeProposal;
  /** Mã ngắn `r1`… đã có trong prompt. */
  shortIds: Map<string, string>;
  now: Date;
  genericNames: string[];
  maxEventAgeDays: number;
}

export interface ComposeCheck {
  name: string;
  blocking: boolean;
  run(context: ComposeCheckContext): ComposeIssue[];
}

export interface LoggedCall {
  id: number;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
}

export type ComposeDb = Db;
export type ComposeLlm = Llm;
