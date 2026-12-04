import type { Db } from '../db/connect.ts';
import { enqueue } from '../db/queue.ts';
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
    let daily = false;
    try {
      daily = isDaily(parseSourceConfig(source));
    } catch {
      daily = false;
    }
    // web_research và nguồn không có nhịp hằng ngày không bao giờ vào lịch.
    if (!daily) continue;

    // Việc của ngày đã có (kể cả đã xong) → không kiểm cổng lại, không ghi quyết định.
    const existingJob = db
      .prepare("SELECT 1 AS found FROM job WHERE idem_key = ? AND owner_key = '' LIMIT 1")
      .get(`fetch:${source.id}:${day}`) as { found: number } | undefined;
    if (existingJob) continue;

    const gate = checkGates(db, source.id, cfg, now, 'schedule', { record: 'if-changed' });
    if (!gate.allowed) {
      result.blocked.push({ source: source.id, reasons: gate.reasons });
      continue;
    }

    const job = enqueue(
      db,
      {
        kind: 'fetch',
        sourceId: source.id,
        idemKey: `fetch:${source.id}:${day}`,
        runAfter: target,
        payload: {},
      },
      now,
    );
    result.scheduled.push({ source: source.id, jobId: job.id, created: job.created });
  }

  return result;
}
