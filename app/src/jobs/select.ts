import type { Db } from '../db/connect.ts';
import { insertAudit } from '../db/repo.ts';
import { loadRunRecords } from '../select/records.ts';
import type { Llm, SelectConfigFiles, SelectNotifyEvent, SelectResult } from '../select/select.ts';
import { selectRecords } from '../select/select.ts';
import type { SelectConfig } from '../worker/config.ts';

export interface SelectRunnerInput {
  sourceId: string;
  runId: string | null;
}

export interface SelectRunnerResult {
  runId: string;
  records: number;
  selected: number;
  quarantined: number;
  tokensIn: number;
  tokensOut: number;
  promptVersion: string;
  stoppedReason: SelectResult['stoppedReason'];
}

export interface SelectRunnerOptions {
  llm: Llm;
  select: SelectConfig;
  packId?: string;
  modelVersion?: string;
  now?: () => Date;
  log?: (message: string) => void;
  notify?: (event: SelectNotifyEvent) => void;
  config?: SelectConfigFiles;
}

/**
 * Runner của việc `select`: đọc bản ghi của lần chạy từ DB rồi chọn. Không gọi
 * nhà cung cấp, không có khoản giữ chỗ Apify; phanh là số bản ghi và token.
 * LLM lỗi → ném lỗi để hàng việc thử lại (đề xuất đã ghi vẫn giữ nguyên, khoá
 * chống trùng của `selection_proposal` chặn nhân đôi).
 */
export function createSelectRunner(
  options: SelectRunnerOptions,
): (db: Db, input: SelectRunnerInput) => Promise<SelectRunnerResult> {
  const now = options.now ?? (() => new Date());
  const log = options.log ?? (() => undefined);

  return async (db, input) => {
    if (!input.runId) {
      throw new Error(`Nguồn ${input.sourceId}: việc select thiếu mã lần chạy`);
    }
    const records = loadRunRecords(db, input.sourceId, input.runId);
    if (records.length === 0) {
      log(`[select] ${input.sourceId}/${input.runId}: không có bản ghi nào để chọn`);
      return {
        runId: input.runId,
        records: 0,
        selected: 0,
        quarantined: 0,
        tokensIn: 0,
        tokensOut: 0,
        promptVersion: '',
        stoppedReason: null,
      };
    }

    const at = now();
    const result = await selectRecords(
      db,
      { sourceId: input.sourceId, runId: input.runId, records },
      {
        llm: options.llm,
        packId: options.packId ?? 'tu-van-ai',
        now: at,
        select: options.select,
        modelVersion: options.modelVersion,
        notify: options.notify,
        log,
        config: options.config,
      },
    );

    insertAudit(db, {
      ts: at.toISOString(),
      actor: 'system',
      action: 'select_run',
      objectType: 'source_run',
      objectId: input.runId,
      detail: {
        sourceId: input.sourceId,
        records: records.length,
        selected: result.selected.length,
        quarantined: result.quarantined.length,
        promptVersion: result.promptVersion,
        modelVersion: result.modelVersion,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        stoppedReason: result.stoppedReason,
      },
    });

    if (result.stoppedReason === 'llm_error') {
      throw new Error(
        `select ${input.sourceId}/${input.runId}: LLM lỗi; không có đề xuất cho lô hỏng, hàng việc sẽ thử lại`,
      );
    }

    return {
      runId: input.runId,
      records: records.length,
      selected: result.selected.length,
      quarantined: result.quarantined.length,
      tokensIn: result.tokensIn,
      tokensOut: result.tokensOut,
      promptVersion: result.promptVersion,
      stoppedReason: result.stoppedReason,
    };
  };
}
