import type { Db } from '../db/connect.ts';
import { enqueue } from '../db/queue.ts';
import { sourceCadenceOf } from './admin.ts';
import type { WorkerConfig } from './config.ts';
import { legalBlockOf, nonEmptyString, parseSourceConfig } from './common.ts';
import { checkGates } from './gates.ts';
import { atVnTime, vnDay } from './time.ts';

export interface ScheduledJob {
  source: string;
  jobId: number;
  created: boolean;
}

export interface BlockedSource {
  source: string;
  reasons: string[];
}

export interface ScheduleResult {
  day: string;
  targetIso: string;
  beforeDaily: boolean;
  scheduled: ScheduledJob[];
  blocked: BlockedSource[];
}

function isDaily(config: ReturnType<typeof parseSourceConfig>): boolean {
  const legal = legalBlockOf(config);
  return legal !== null && nonEmptyString(legal.cadence) === 'Hằng ngày';
}

/** Thứ trong tuần theo lịch VN: 0 = Chủ nhật, 1 = thứ Hai. */
function vnWeekday(day: string): number {
  return new Date(Date.parse(`${day}T00:00:00Z`)).getUTCDay();
}

/**
 * Đặt `fetch` cho mọi nguồn nhịp "Hằng ngày" đã qua cổng, khoá
 * `fetch:<nguồn>:<ngày VN>`. Trước giờ chạy trong ngày thì không làm gì.
 */
export function scheduleDay(db: Db, cfg: WorkerConfig, now: Date): ScheduleResult {
  const day = vnDay(now, cfg.timezone);
  const target = atVnTime(day, cfg.dailyAt, cfg.timezone);
  const result: ScheduleResult = {
    day,
    targetIso: target.toISOString(),
    beforeDaily: now.getTime() < target.getTime(),
    scheduled: [],
    blocked: [],
  };
  if (result.beforeDaily) return result;

  const sources = db
    .prepare('SELECT id, config_json, archived_at FROM source ORDER BY id')
    .all() as { id: string; config_json: string; archived_at: string | null }[];

  for (const source of sources) {
    // Nguồn đã lưu trữ (bản khai bị xoá khỏi config) không vào lịch, không ghi quyết định.
    if (source.archived_at !== null) continue;
    // web_research chỉ chạy theo yêu cầu của trang Công ty, không bao giờ vào lịch.
    if (source.id === 'web_research') continue;
    let legacyDaily = false;
    try {
      legacyDaily = isDaily(parseSourceConfig(source));
    } catch {
      legacyDaily = false;
    }
    // Có dòng `source_cadence` thì nó quyết định; không có thì giữ hành vi cũ
    // (nhịp "Hằng ngày" trong bản khai). Weekly chỉ chạy thứ Hai giờ VN.
    const cadence = sourceCadenceOf(db, source.id);
    const runsToday = cadence
      ? cadence.cadence === 'daily' ||
        (cadence.cadence === 'weekly' && vnWeekday(day) === 1)
      : legacyDaily;
    if (!runsToday) continue;

    const baseKey = `fetch:${source.id}:${day}`;
    // Việc của ngày: tối đa 3 lần (việc gốc + r2 + r3). Còn việc SỐNG (queued,
    // running, done) → không đặt thêm. Chỉ khi mọi lần trước đều `dead` mới đặt
    // lại, khoá `fetch:<nguồn>:<ngày>:r<n>`.
    const dayJobs = db
      .prepare(
        `SELECT idem_key, status FROM job
          WHERE owner_key = ''
            AND (idem_key = ? OR idem_key LIKE ?)
          ORDER BY id ASC`,
      )
      .all(baseKey, `${baseKey}:r%`) as { idem_key: string; status: string }[];
    if (dayJobs.length >= 3) continue;
    if (dayJobs.some((job) => job.status !== 'dead')) continue;

    const gate = checkGates(db, source.id, cfg, now, 'schedule', { record: 'if-changed' });
    if (!gate.allowed) {
      result.blocked.push({ source: source.id, reasons: gate.reasons });
      continue;
    }

    let idemKey = baseKey;
    if (dayJobs.length > 0) {
      const maxN = dayJobs.reduce((max, job) => {
        const match = /:r(\d+)$/.exec(job.idem_key);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 1);
      idemKey = `${baseKey}:r${maxN + 1}`;
    }

    const job = enqueue(
      db,
      {
        kind: 'fetch',
        sourceId: source.id,
        idemKey,
        runAfter: target,
        payload: {},
      },
      now,
    );
    result.scheduled.push({ source: source.id, jobId: job.id, created: job.created });
  }

  return result;
}
