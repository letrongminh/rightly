import type { Llm, LlmResult } from './select.ts';

/**
 * LLM giả tất định cho test/CI và lệnh `select-bench --fake`: KHÔNG gọi mạng.
 * Chọn mỗi lô vài bản ghi theo vị trí, dùng org_name (hoặc đầu tiêu đề) làm
 * entity để luôn là đoạn có thật trong bản ghi. Đủ để chạy hết đường ống và in
 * bảng bộ đo, không phải để đo chất lượng thật.
 */
export const FAKE_MODEL_VERSION = 'fake-v1';

const DATA_START = '<<<DATA\n';
const DATA_END = '\nDATA>>>';

interface FakeRecord {
  id?: unknown;
  title?: unknown;
  org_name?: unknown;
}

function dataRecords(prompt: string): FakeRecord[] {
  const start = prompt.indexOf(DATA_START);
  const end = prompt.lastIndexOf(DATA_END);
  if (start === -1 || end === -1 || end <= start) return [];
  const raw = prompt.slice(start + DATA_START.length, end);
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as FakeRecord[]) : [];
  } catch {
    return [];
  }
}

function entityOf(record: FakeRecord): string | null {
  if (typeof record.org_name === 'string' && record.org_name.trim() !== '') {
    return record.org_name.trim();
  }
  if (typeof record.title === 'string' && record.title.trim() !== '') {
    return record.title.trim().slice(0, 40);
  }
  return null;
}

export function createFakeLlm(options: { perBatch?: number } = {}): Llm {
  const perBatch = options.perBatch ?? 3;
  return async (prompt: string): Promise<LlmResult> => {
    const records = dataRecords(prompt);
    const cards: unknown[] = [];
    let picked = 0;
    for (let index = 0; index < records.length && picked < perBatch; index += 4) {
      const record = records[index];
      if (!record || typeof record.id !== 'string') continue;
      const entity = entityOf(record);
      if (entity === null) continue;
      cards.push({
        ids: [record.id],
        entity,
        lane: 'event',
        tags: [],
        publish: true,
        reason: 'fake: chọn mẫu theo vị trí để chạy hết đường ống',
        confidence: 0.5,
      });
      picked += 1;
    }
    const text = JSON.stringify({ cards });
    return {
      text,
      tokensIn: Math.ceil(prompt.length / 4),
      tokensOut: Math.ceil(text.length / 4),
    };
  };
}
