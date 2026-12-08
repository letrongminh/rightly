import type { Llm, LlmResult } from '../select/select.ts';
import type { DemandKind } from './types.ts';

/**
 * LLM giả tất định cho `demand assign --fake` và test: KHÔNG gọi mạng. Đọc khối
 * DATA của prompt rồi trả mỗi bản ghi một tín hiệu thuộc cụm mẫu theo loại.
 * Chỉ để chạy hết đường ống, không phải để đo chất lượng.
 */
export const FAKE_DEMAND_MODEL = 'fake-demand-v1';

const DATA_START = '<<<DATA\n';
const DATA_END = '\nDATA>>>';

interface FakeRecord {
  id?: unknown;
  title?: unknown;
  text?: unknown;
  hint_kind?: unknown;
}

const LABEL_BY_KIND: Record<DemandKind, string> = {
  ask: 'Nhu cầu hỏi về công cụ tự động hoá',
  buy: 'Nhu cầu mua phần mềm cho doanh nghiệp',
  hire: 'Nhu cầu tuyển nhân sự công nghệ',
};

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

function usable(text: string): string | null {
  if (text.includes('[email]') || text.includes('[sđt]')) return null;
  const quote = text.replace(/\s+/g, ' ').trim();
  if (quote.length < 6) return null;
  return quote.length > 300 ? quote.slice(0, 300) : quote;
}

function kindOf(value: unknown): DemandKind | null {
  return value === 'ask' || value === 'buy' || value === 'hire' ? value : null;
}

export function createFakeDemandLlm(): Llm {
  return async (prompt: string): Promise<LlmResult> => {
    const signals: unknown[] = [];
    for (const record of dataRecords(prompt)) {
      if (typeof record.id !== 'string') continue;
      const kind = kindOf(record.hint_kind);
      if (kind === null) {
        signals.push({ id: record.id, is_demand: false });
        continue;
      }
      const title = typeof record.title === 'string' ? usable(record.title) : null;
      const text = typeof record.text === 'string' ? usable(record.text) : null;
      if (title !== null) {
        signals.push({
          id: record.id,
          is_demand: true,
          kind,
          cluster_id: null,
          new_label: LABEL_BY_KIND[kind],
          quote: title,
          quote_field: 'title',
        });
      } else if (text !== null) {
        signals.push({
          id: record.id,
          is_demand: true,
          kind,
          cluster_id: null,
          new_label: LABEL_BY_KIND[kind],
          quote: text,
          quote_field: 'text',
        });
      } else {
        signals.push({ id: record.id, is_demand: false });
      }
    }
    return { text: JSON.stringify({ signals }), tokensIn: 0, tokensOut: 0 };
  };
}

/** LLM giả cho `demand merge`: không đề xuất cặp nào (gộp do người dùng đo bằng LLM thật). */
export function createFakeMergeLlm(): Llm {
  return async (): Promise<LlmResult> => ({
    text: JSON.stringify({ merges: [] }),
    tokensIn: 0,
    tokensOut: 0,
  });
}
