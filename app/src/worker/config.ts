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
  /** Hạn cuối thử lại compose (giờ VN); quá hạn thì đăng bằng chữ mẫu. */
  fallbackDeadline: string;
  /** Tuổi tối đa của sự kiện (ngày); quá thì hoãn tin (07 §5). */
  maxEventAgeDays: number;
}

/**
 * Câu nối cá nhân (planning/tin-noi-ve-minh.md việc 3). Trần token/ngày riêng để
 * viết câu nối không ăn vào ngân sách select/compose.
 */
export interface PersonalConfig {
  /** Trần token (vào + ra) mỗi ngày VN cho các lần gọi viết câu nối. */
  maxTokensPerDay: number;
}

/**
 * Nhu cầu thị trường (planning/nhu-cau-thi-truong.md): phanh token của bước
 * gom tín hiệu bằng LLM và ngưỡng tính xu hướng.
 */
export interface DemandConfig {
  /** Số bản ghi mỗi lô gọi LLM. */
  batch: number;
  /** Trần bản ghi mỗi lượt `demand assign`. */
  maxRecordsPerRun: number;
  /** Trần token (vào + ra) mỗi ngày VN cho `demand assign` + `demand merge`. */
  maxTokensPerDay: number;
  /** Số tín hiệu tối thiểu trong 14 ngày gần nhất để coi là "đang tăng/giảm". */
  trendMinSignals: number;
  /** Tỷ lệ 14 ngày gần / 14 ngày trước để coi là tăng (và nghịch đảo để coi là giảm). */
  trendRatio: number;
}

/** Khuôn bản tin (kien-truc/06 §7, §8): mặc định nếu CPO chưa chốt. */
export interface IssueConfig {
  /** Giờ tự chốt số (giờ VN). */
  closeAt: string;
  /**
   * Hạn chót chốt số (giờ VN): trước giờ này, còn việc `running` thì chờ vòng sau;
   * từ giờ này chốt với những gì đã đăng (kien-truc/06 B1c).
   */
  closeDeadline: string;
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
  /** Câu nối cá nhân. Thiếu khối thì dùng mặc định. */
  personal: PersonalConfig;
  /** Khuôn bản tin. Thiếu khối thì dùng mặc định. */
  issue: IssueConfig;
  /** Nhu cầu thị trường. Thiếu khối thì dùng mặc định. */
  demand: DemandConfig;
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
  'personal',
  'issue',
  'demand',
]);

const AUTO_PAUSE_KEYS = new Set(['consecutiveErrors', 'consecutiveZero', 'dropVs7dPct']);
const NOTIFY_KEYS = new Set(['mode', 'dedupeMinutes']);
const PURGE_KEYS = new Set(['days', 'deleteFiles']);
const SELECT_KEYS = new Set(['model', 'batch', 'maxRecordsPerRun', 'maxPublishPerBatch', 'maxTokensPerDay', 'bench']);
const SELECT_BENCH_KEYS = new Set(['minRecall', 'maxFalsePublish']);
const COMPOSE_KEYS = new Set([
  'reserveTokens',
  'fallbackDeadline',
  'maxEventAgeDays',
]);
const PERSONAL_KEYS = new Set(['maxTokensPerDay']);
const ISSUE_KEYS = new Set(['closeAt', 'closeDeadline', 'sendAt', 'maxCards']);
const DEMAND_KEYS = new Set([
  'batch',
  'maxRecordsPerRun',
  'maxTokensPerDay',
  'trendMinSignals',
  'trendRatio',
]);

export const DEFAULT_SELECT_CONFIG: SelectConfig = {
  model: 'fpt-gemma',
  batch: 20,
  maxRecordsPerRun: 200,
  maxPublishPerBatch: 3,
  maxTokensPerDay: 700_000,
  bench: { minRecall: 0.7, maxFalsePublish: 0.2 },
};

export const DEFAULT_COMPOSE_CONFIG: ComposeConfig = {
  reserveTokens: 500_000,
  fallbackDeadline: '07:30',
  maxEventAgeDays: 14,
};

export const DEFAULT_PERSONAL_CONFIG: PersonalConfig = {
  maxTokensPerDay: 200_000,
};

export const DEFAULT_ISSUE_CONFIG: IssueConfig = {
  closeAt: '07:45',
  closeDeadline: '08:30',
  sendAt: '08:00',
  maxCards: 10,
};

export const DEFAULT_DEMAND_CONFIG: DemandConfig = {
  batch: 10,
  maxRecordsPerRun: 300,
  maxTokensPerDay: 300_000,
  trendMinSignals: 3,
  trendRatio: 1.5,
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
  return {
    reserveTokens: assertNumber(
      raw.reserveTokens ?? DEFAULT_COMPOSE_CONFIG.reserveTokens,
      'compose.reserveTokens',
      { min: 0, integer: true },
    ),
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

function validatePersonalConfig(value: unknown): PersonalConfig {
  if (value === undefined) return DEFAULT_PERSONAL_CONFIG;
  const raw = assertPlainObject(value, 'personal');
  assertNoUnknownKeys(raw, PERSONAL_KEYS, 'personal');
  return {
    maxTokensPerDay: assertNumber(
      raw.maxTokensPerDay ?? DEFAULT_PERSONAL_CONFIG.maxTokensPerDay,
      'personal.maxTokensPerDay',
      { min: 0, integer: true },
    ),
  };
}

function validateIssueConfig(value: unknown): IssueConfig {
  if (value === undefined) return DEFAULT_ISSUE_CONFIG;
  const raw = assertPlainObject(value, 'issue');
  assertNoUnknownKeys(raw, ISSUE_KEYS, 'issue');
  return {
    closeAt: validateClock(raw.closeAt ?? DEFAULT_ISSUE_CONFIG.closeAt, 'issue.closeAt'),
    closeDeadline: validateClock(
      raw.closeDeadline ?? DEFAULT_ISSUE_CONFIG.closeDeadline,
      'issue.closeDeadline',
    ),
    sendAt: validateClock(raw.sendAt ?? DEFAULT_ISSUE_CONFIG.sendAt, 'issue.sendAt'),
    maxCards: assertNumber(raw.maxCards ?? DEFAULT_ISSUE_CONFIG.maxCards, 'issue.maxCards', {
      min: 1,
      integer: true,
    }),
  };
}

function validateDemandConfig(value: unknown): DemandConfig {
  if (value === undefined) return DEFAULT_DEMAND_CONFIG;
  const raw = assertPlainObject(value, 'demand');
  assertNoUnknownKeys(raw, DEMAND_KEYS, 'demand');
  return {
    batch: assertNumber(raw.batch ?? DEFAULT_DEMAND_CONFIG.batch, 'demand.batch', {
      min: 1,
      integer: true,
    }),
    maxRecordsPerRun: assertNumber(
      raw.maxRecordsPerRun ?? DEFAULT_DEMAND_CONFIG.maxRecordsPerRun,
      'demand.maxRecordsPerRun',
      { min: 1, integer: true },
    ),
    maxTokensPerDay: assertNumber(
      raw.maxTokensPerDay ?? DEFAULT_DEMAND_CONFIG.maxTokensPerDay,
      'demand.maxTokensPerDay',
      { min: 1, integer: true },
    ),
    trendMinSignals: assertNumber(
      raw.trendMinSignals ?? DEFAULT_DEMAND_CONFIG.trendMinSignals,
      'demand.trendMinSignals',
      { min: 1, integer: true },
    ),
    trendRatio: assertNumber(
      raw.trendRatio ?? DEFAULT_DEMAND_CONFIG.trendRatio,
      'demand.trendRatio',
      { min: 1 },
    ),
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
    personal: validatePersonalConfig(object.personal),
    issue: validateIssueConfig(object.issue),
    demand: validateDemandConfig(object.demand),
  };
}

export function loadWorkerConfig(path: string): WorkerConfig {
  return validateWorkerConfig(JSON.parse(readFileSync(path, 'utf8')) as unknown);
}
