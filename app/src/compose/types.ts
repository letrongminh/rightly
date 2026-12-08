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
  /** Sản phẩm gốc khi tin đã gộp về công ty mẹ (NULL với công ty thường). */
  productEntityId?: string | null;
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

export type TemplateSection = 'lead' | 'item' | 'issue_intro' | 'issue_brief' | 'noi_ca_nhan' | 'verifier';
/** Năm vai nội dung gắn với template; `select` là vai kỹ thuật, không thuộc template. */
export type ContentRoleName = 'writer' | 'editor' | 'auditor' | 'publisher' | 'manager';

export interface TemplateOutputField {
  max_chars?: number;
  max_items?: number;
  /** Số mục tối thiểu (Ý chính: 3). Thiếu = không ràng buộc. */
  min_items?: number;
  /** Yêu cầu riêng của section gắn vào đúng trường này (giữ luật cũ của mô_so/nội cá nhân). */
  rules?: string[];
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
  /**
   * Băm nội dung template ĐÃ GỘP facet (id, rules, output, hedge). Đi vào
   * `prompt_version` dạng `id@version#hash` (07 §0.5 mục 6, 8).
   */
  resolvedHash?: string;
  resolvedId?: string;
  /** Luật kiểm chéo riêng, không bao giờ lọt vào prompt của vai Viết. */
  verifierRules?: string[];
  /** Nhóm nguồn dùng cho `when.source_family` (jobs, procurement, community…). */
  sourceFamilies?: Record<string, string>;
  examples: {
    /** Khoá lựa chọn cho tập tune/holdout (`source|entity|ids`). */
    selection_key?: string;
    input_ref: string;
    tags?: string[];
    source?: { url?: string; quote?: string };
    good?: unknown;
    bad?: unknown;
    why_bad?: string;
  }[];
}

/** Khoá lọc facet: chỉ thuộc tính chung, không mã nguồn hay mã tin (F2). */
export interface FacetWhen {
  event_type?: string[];
  lane?: string[];
  source_family?: string[];
  evidence?: string[];
  source_language?: string[];
  output_language?: string[];
  market?: string[];
  unless?: Omit<FacetWhen, 'unless'>;
}

export interface TemplateFacet {
  id: string;
  priority: number;
  when: FacetWhen;
  replace_rules?: boolean;
  rules?: string[];
  output?: Partial<Record<TemplateSection, Record<string, TemplateOutputField>>>;
  hedge_phrases?: string[];
}

export interface TemplateFile {
  id: string;
  version: number;
  base: {
    frame: string;
    voice: string;
    rules: string[];
    verifier_rules?: string[];
    hedge_phrases?: string[];
    source_families?: Record<string, string>;
    generic_names?: string[];
  };
  outputs: Partial<Record<TemplateSection, Record<string, TemplateOutputField>>>;
  /** Section do từng vai nội dung phụ trách (writer/editor/auditor/…). */
  roles?: Partial<Record<ContentRoleName, TemplateSection[]>>;
  facets: TemplateFacet[];
  limits?: { max_examples?: number; max_example_chars?: number };
  examples: ContentTemplate['examples'];
}

/** Ngữ cảnh chọn facet + ví dụ của một tin. */
export interface TemplateContext {
  eventType?: string | null;
  lane?: string | null;
  sourceId?: string | null;
  eventTypes?: string[];
  sourceFamily?: string | null;
  evidence?: string | null;
  sourceLanguage?: string | null;
  outputLanguage?: string | null;
  market?: string | null;
  /** Bộ đo đang chạy: `holdout` thì bỏ ví dụ thuộc tập giữ. */
  benchSet?: 'tune' | 'holdout' | 'all';
}

export interface TemplatePointer {
  section: TemplateSection;
  eventType: string;
  templateId: string;
  templateVersion: number;
}

export interface ContentConfigFiles {
  /** Bản template đang chạy (đọc từ bản chụp bất biến trong versions/). */
  templateFile: TemplateFile;
  /** Băm nội dung của bản chụp đang chạy. */
  activeHash: string;
  /** Một ContentTemplate đã gộp cho mỗi section (chưa áp facet theo tin). */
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
  /** Ý chính: 3–6 gạch đầu dòng, mỗi dòng một sự thật cụ thể. Thiếu = thẻ cũ. */
  yChinh?: Sentence[];
}

/** Một đoạn chứng nguyên văn của một ý chính (đã định vị trong đúng trường nguồn). */
export interface KeyPointSpan {
  recordId: string;
  field: string;
  start: number;
  end: number;
  evidence: string;
}

/** Một ý chính đã đạt kiểm máy và kiểm chéo, kèm đoạn nguồn để bấm mở. */
export interface KeyPoint {
  text: string;
  spans: KeyPointSpan[];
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
  | 'audit_infra'
  | 'template_missing'
  | 'template_conflict'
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
  /** Ý chính đã đạt kiểm; rỗng = không hiện khối (cần ≥ 3 ý). */
  keyPoints: KeyPoint[];
  checks: ComposeCheckResult[];
  batchId: number;
  promptHash: string;
  templateId: string;
  templateVersion: number;
  /** Vai + model đã kiểm chéo, dạng `auditor:Qwen3.8-27B`; bắt buộc để đăng. */
  auditedBy: string;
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
  /**
   * `--replay`: đo tuổi tin theo mốc này (lúc lần chạy nguồn kết thúc) thay vì
   * `now`. Mọi mốc ghi DB/ngân sách vẫn theo `now`.
   */
  eventAgeAsOf?: Date | null;
  /** Nhiệt độ lượt viết đầu tiên; mặc định 0. Lượt thử lại giữa các lần chạy dùng khác 0. */
  firstTemperature?: number;
  /** Bản ghi đã nạp sẵn (bench); mặc định đọc theo `proposal.recordIds`. */
  records?: ComposeRecord[];
  /** Bổ sung bộ kiểm của B1d2. */
  extraChecks?: ComposeCheck[];
  /**
   * LLM của vai Auditor. Bắt buộc ở chế độ `llm`: không có thì hoãn
   * `audit_infra`, KHÔNG bao giờ tự kiểm bằng chính vai Viết (07 §0.5 mục 4).
   */
  auditorLlm?: Llm;
  /** Tên cũ của `auditorLlm`; giữ để test/CLI cũ chuyển dần. */
  verifierLlm?: Llm;
  /** Resolver theo vai (writer/editor/auditor…) cho CLI thật. */
  roleLlm?: (role: import('../select/llm.ts').ContentRole) => Llm;
  /** Model của Auditor để ghi dòng chi phí đúng model (Qwen). */
  auditorModel?: string;
  /** Bộ đo đang chạy, để bỏ ví dụ thuộc tập giữ khi bench holdout. */
  benchSet?: 'tune' | 'holdout' | 'all';
  /** Chế độ nội dung; hiện chỉ hỗ trợ `llm` (auditor là phụ thuộc bắt buộc). */
  contentMode?: 'llm' | 'template';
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
  /** Mốc đo tuổi tin khi `--replay`; thiếu thì dùng `now`. */
  eventAgeAsOf?: Date | null;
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
