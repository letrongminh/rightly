import { readFileSync } from 'node:fs';

/** Phanh của bước chọn tin bằng LLM (kien-truc/05 §4.5). */
export interface SelectBenchConfig {
  minRecall: number;
  maxFalsePublish: number;
}

export interface SelectConfig {
  /** Tên model trong `config/ai-providers.json` (llm). */
  model: string;
  /** Số bản ghi mỗi lô gọi LLM. */
  batch: number;
  /** Trần bản ghi mỗi lượt chọn. */
  maxRecordsPerRun: number;
  /** Trần thẻ publish:true mỗi lô; thẻ dư (độ tin thấp hơn) bị cách ly `over_batch_cap`. */
  maxPublishPerBatch: number;
  /** Trần token (vào + ra) mỗi ngày VN, cộng từ `select_batch`. */
  maxTokensPerDay: number;
  bench: SelectBenchConfig;
}

/**
 * Bộ viết `compose` (kien-truc/07 §5, B1d1). B1a1 chỉ khai cấu hình; ngân sách
 * token chung đọc `reserveTokens` để `select` chừa phần cho compose.
 */
export interface ComposeConfig {
  /** Token/ngày chừa lại cho compose; select chỉ dùng tới trần trừ phần này. */
  reserveTokens: number;
  /** Model cho lượt kiểm chéo; bỏ trống thì dùng cùng model với compose. */
  verifierModel: string | null;
  /** Hạn cuối thử lại compose (giờ VN); quá hạn thì đăng bằng chữ mẫu. */
  fallbackDeadline: string;
  /** Tuổi tối đa của sự kiện (ngày); quá thì hoãn tin (07 §5). */
  maxEventAgeDays: number;
}

/** Khuôn bản tin (kien-truc/06 §7, §8): mặc định nếu CPO chưa chốt. */
export interface IssueConfig {
  /** Giờ tự chốt số (giờ VN). */
  closeAt: string;
  /** Giờ gửi số (giờ VN). */
  sendAt: string;
  /** Số thẻ tối đa mỗi số; thẻ dư sang số sau. */
  maxCards: number;
}

/** Cấu hình worker, đọc từ `config/worker.json` (S2). */
export interface WorkerConfig {
  timezone: string;
  dailyAt: string;
  systemCapDayUsd: number;
  systemCapMonthUsd: number;
  alertAtPct: number;
  /** Danh sách người thật được duyệt/bật/tắt nguồn (điều #8). */
  humans: string[];
  autoPause: {
    consecutiveErrors: number;
    consecutiveZero: number;
    dropVs7dPct: number;
  };
  notify: {
    mode: 'dry' | 'live';
    dedupeMinutes: number;
  };
  /** Vòng đời dữ liệu (kien-truc/05 §4.7): nguồn Xám quá `days` ngày. */
  purge: {
    days: number;
    /** Xoá tệp thô dưới data/ khi purge; mặc định tắt cho tới khi chạy trên máy chủ. */
    deleteFiles: boolean;
  };
  /** Phanh chọn tin bằng LLM (S5a). Thiếu khối thì dùng mặc định. */
  select: SelectConfig;
  /** Bộ viết `compose`. Thiếu khối thì dùng mặc định. */
  compose: ComposeConfig;
  /** Khuôn bản tin. Thiếu khối thì dùng mặc định. */
  issue: IssueConfig;
}

const TOP_KEYS = new Set([
  '_note',
  'timezone',
  'dailyAt',
  'systemCapDayUsd',
  'systemCapMonthUsd',
  'alertAtPct',
  'humans',
  'autoPause',
  'notify',
  'purge',
  'select',
  'compose',
  'issue',
]);

const AUTO_PAUSE_KEYS = new Set(['consecutiveErrors', 'consecutiveZero', 'dropVs7dPct']);
const NOTIFY_KEYS = new Set(['mode', 'dedupeMinutes']);
const PURGE_KEYS = new Set(['days', 'deleteFiles']);
const SELECT_KEYS = new Set(['model', 'batch', 'maxRecordsPerRun', 'maxPublishPerBatch', 'maxTokensPerDay', 'bench']);
const SELECT_BENCH_KEYS = new Set(['minRecall', 'maxFalsePublish']);
const COMPOSE_KEYS = new Set([
  'reserveTokens',
  'verifierModel',
  'fallbackDeadline',
  'maxEventAgeDays',
]);
const ISSUE_KEYS = new Set(['closeAt', 'sendAt', 'maxCards']);

export const DEFAULT_SELECT_CONFIG: SelectConfig = {
  model: 'fpt-gemma',
  batch: 20,
  maxRecordsPerRun: 200,
  maxPublishPerBatch: 3,
  maxTokensPerDay: 400_000,
  bench: { minRecall: 0.7, maxFalsePublish: 0.2 },
};

export const DEFAULT_COMPOSE_CONFIG: ComposeConfig = {
  reserveTokens: 200_000,
  verifierModel: null,
  fallbackDeadline: '07:30',
  maxEventAgeDays: 14,
};

export const DEFAULT_ISSUE_CONFIG: IssueConfig = {
  closeAt: '07:45',
  sendAt: '08:00',
  maxCards: 10,
};

function assertPlainObject(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`worker.json: ${path} phải là object`);
  }
  return value as Record<string, unknown>;
}

function assertNoUnknownKeys(object: Record<string, unknown>, allowed: Set<string>, path: string): void {
  for (const key of Object.keys(object)) {
    if (!allowed.has(key)) throw new Error(`worker.json: khoá lạ ${path}.${key}`);
  }
}

function assertNumber(value: unknown, path: string, options: { min?: number; max?: number; integer?: boolean } = {}): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`worker.json: ${path} phải là số`);
  }
  if (options.integer && !Number.isInteger(value)) {
    throw new Error(`worker.json: ${path} phải là số nguyên`);
  }
  if (options.min !== undefined && value < options.min) {
    throw new Error(`worker.json: ${path} phải >= ${String(options.min)}`);
  }
  if (options.max !== undefined && value > options.max) {
    throw new Error(`worker.json: ${path} phải <= ${String(options.max)}`);
  }
  return value;
}

function validateTimeZone(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error('worker.json: timezone phải là chuỗi IANA');
  }
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: value }).format(new Date());
  } catch {
    throw new Error(`worker.json: timezone không hợp lệ: ${value}`);
  }
  return value;
}

function validateHumans(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('worker.json: humans phải là mảng không rỗng tên người (ví dụ ["CPO", "Lev"])');
  }
  const humans: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || item.trim().length === 0) {
      throw new Error('worker.json: humans phải là mảng chuỗi khác rỗng');
    }
    humans.push(item.trim());
  }
  return humans;
}

function validateClock(value: unknown, path: string): string {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new Error(`worker.json: ${path} phải dạng HH:MM (00:00–23:59)`);
  }
  return value;
}

function validateDailyAt(value: unknown): string {
  return validateClock(value, 'dailyAt');
}

function validateComposeConfig(value: unknown): ComposeConfig {
  if (value === undefined) return DEFAULT_COMPOSE_CONFIG;
  const raw = assertPlainObject(value, 'compose');
  assertNoUnknownKeys(raw, COMPOSE_KEYS, 'compose');
  let verifierModel: string | null = DEFAULT_COMPOSE_CONFIG.verifierModel;
  if (raw.verifierModel === null) {
    verifierModel = null;
  } else if (raw.verifierModel !== undefined) {
    if (typeof raw.verifierModel !== 'string' || raw.verifierModel.trim().length === 0) {
      throw new Error('worker.json: compose.verifierModel phải là chuỗi tên model (null nếu không dùng)');
    }
    verifierModel = raw.verifierModel.trim();
  }
  return {
    reserveTokens: assertNumber(
      raw.reserveTokens ?? DEFAULT_COMPOSE_CONFIG.reserveTokens,
      'compose.reserveTokens',
      { min: 0, integer: true },
    ),
    verifierModel,
    fallbackDeadline: validateClock(
      raw.fallbackDeadline ?? DEFAULT_COMPOSE_CONFIG.fallbackDeadline,
      'compose.fallbackDeadline',
    ),
    maxEventAgeDays: assertNumber(
      raw.maxEventAgeDays ?? DEFAULT_COMPOSE_CONFIG.maxEventAgeDays,
      'compose.maxEventAgeDays',
      { min: 1, integer: true },
    ),
  };
}

function validateIssueConfig(value: unknown): IssueConfig {
  if (value === undefined) return DEFAULT_ISSUE_CONFIG;
  const raw = assertPlainObject(value, 'issue');
  assertNoUnknownKeys(raw, ISSUE_KEYS, 'issue');
  return {
    closeAt: validateClock(raw.closeAt ?? DEFAULT_ISSUE_CONFIG.closeAt, 'issue.closeAt'),
    sendAt: validateClock(raw.sendAt ?? DEFAULT_ISSUE_CONFIG.sendAt, 'issue.sendAt'),
    maxCards: assertNumber(raw.maxCards ?? DEFAULT_ISSUE_CONFIG.maxCards, 'issue.maxCards', {
      min: 1,
      integer: true,
    }),
  };
}

function validateSelectConfig(value: unknown): SelectConfig {
  if (value === undefined) return DEFAULT_SELECT_CONFIG;
  const raw = assertPlainObject(value, 'select');
  assertNoUnknownKeys(raw, SELECT_KEYS, 'select');
  const benchRaw = raw.bench === undefined ? {} : assertPlainObject(raw.bench, 'select.bench');
  assertNoUnknownKeys(benchRaw, SELECT_BENCH_KEYS, 'select.bench');
  if (typeof raw.model !== 'string' || raw.model.trim().length === 0) {
    throw new Error('worker.json: select.model phải là chuỗi tên model');
  }
  return {
    model: raw.model.trim(),
    batch: assertNumber(raw.batch, 'select.batch', { min: 1, integer: true }),
    maxRecordsPerRun: assertNumber(raw.maxRecordsPerRun, 'select.maxRecordsPerRun', {
      min: 1,
      integer: true,
    }),
    maxPublishPerBatch: assertNumber(
      raw.maxPublishPerBatch ?? DEFAULT_SELECT_CONFIG.maxPublishPerBatch,
      'select.maxPublishPerBatch',
      { min: 1, integer: true },
    ),
    maxTokensPerDay: assertNumber(raw.maxTokensPerDay, 'select.maxTokensPerDay', {
      min: 1,
      integer: true,
    }),
    bench: {
      minRecall: assertNumber(
        benchRaw.minRecall ?? DEFAULT_SELECT_CONFIG.bench.minRecall,
        'select.bench.minRecall',
        { min: 0, max: 1 },
      ),
      maxFalsePublish: assertNumber(
        benchRaw.maxFalsePublish ?? DEFAULT_SELECT_CONFIG.bench.maxFalsePublish,
        'select.bench.maxFalsePublish',
        { min: 0, max: 1 },
      ),
    },
  };
}

/** Kiểm cấu hình; khoá lạ hay giá trị sai đều throw (không đoán). */
export function validateWorkerConfig(raw: unknown): WorkerConfig {
  const object = assertPlainObject(raw, 'gốc');
  assertNoUnknownKeys(object, TOP_KEYS, 'gốc');

  const autoPauseRaw = assertPlainObject(object.autoPause, 'autoPause');
  assertNoUnknownKeys(autoPauseRaw, AUTO_PAUSE_KEYS, 'autoPause');
  const notifyRaw = assertPlainObject(object.notify, 'notify');
  assertNoUnknownKeys(notifyRaw, NOTIFY_KEYS, 'notify');
  const purgeRaw = assertPlainObject(object.purge, 'purge');
  assertNoUnknownKeys(purgeRaw, PURGE_KEYS, 'purge');
  if (typeof purgeRaw.deleteFiles !== 'boolean') {
    throw new Error('worker.json: purge.deleteFiles phải là true hoặc false');
  }

  if (notifyRaw.mode !== 'dry' && notifyRaw.mode !== 'live') {
    throw new Error('worker.json: notify.mode phải là dry hoặc live');
  }
  if (notifyRaw.mode === 'live') {
    throw new Error(
      "worker.json: notify.mode 'live' chưa hỗ trợ ở S2 (Telegram live thuộc S4); đặt 'dry'",
    );
  }

  return {
    timezone: validateTimeZone(object.timezone),
    dailyAt: validateDailyAt(object.dailyAt),
    systemCapDayUsd: assertNumber(object.systemCapDayUsd, 'systemCapDayUsd', { min: 0 }),
    systemCapMonthUsd: assertNumber(object.systemCapMonthUsd, 'systemCapMonthUsd', { min: 0 }),
    alertAtPct: assertNumber(object.alertAtPct, 'alertAtPct', { min: 0, max: 100 }),
    humans: validateHumans(object.humans),
    autoPause: {
      consecutiveErrors: assertNumber(autoPauseRaw.consecutiveErrors, 'autoPause.consecutiveErrors', {
        min: 1,
        integer: true,
      }),
      consecutiveZero: assertNumber(autoPauseRaw.consecutiveZero, 'autoPause.consecutiveZero', {
        min: 1,
        integer: true,
      }),
      dropVs7dPct: assertNumber(autoPauseRaw.dropVs7dPct, 'autoPause.dropVs7dPct', {
        min: 0,
        max: 100,
      }),
    },
    notify: {
      mode: notifyRaw.mode,
      dedupeMinutes: assertNumber(notifyRaw.dedupeMinutes, 'notify.dedupeMinutes', {
        min: 0,
        integer: true,
      }),
    },
    purge: {
      days: assertNumber(purgeRaw.days, 'purge.days', { min: 0, integer: true }),
      deleteFiles: purgeRaw.deleteFiles,
    },
    select: validateSelectConfig(object.select),
    compose: validateComposeConfig(object.compose),
    issue: validateIssueConfig(object.issue),
  };
}

export function loadWorkerConfig(path: string): WorkerConfig {
  return validateWorkerConfig(JSON.parse(readFileSync(path, 'utf8')) as unknown);
}
