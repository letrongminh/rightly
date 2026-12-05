import type { Llm, LlmResult } from '../select/select.ts';

export const FAKE_COMPOSE_MODEL = 'compose-fake-v1';

const DATA_START = '<<<DATA\n';
const DATA_END = '\nDATA>>>';

interface FakeData {
  proposal?: { entity?: unknown };
  entities?: { id?: unknown; name?: unknown }[];
  records?: { id?: unknown; title?: unknown; org_name?: unknown }[];
}

function dataOf(prompt: string): FakeData | null {
  const start = prompt.indexOf(DATA_START);
  const end = prompt.lastIndexOf(DATA_END);
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(prompt.slice(start + DATA_START.length, end)) as FakeData;
  } catch {
    return null;
  }
}

function clip(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/**
 * LLM giả tất định cho test/CI và `compose-bench --fake`: KHÔNG gọi mạng.
 * Trả đúng khuôn có tham chiếu để chạy hết đường ống, không phải để đo chất lượng.
 */
export function createFakeComposeLlm(): Llm {
  return async (prompt: string): Promise<LlmResult> => {
    const data = dataOf(prompt);
    const record = data?.records?.[0];
    const recordId = typeof record?.id === 'string' ? record.id : 'r1';
    const entityName =
      typeof data?.entities?.[0]?.name === 'string'
        ? data.entities[0].name
        : typeof data?.proposal?.entity === 'string'
          ? data.proposal.entity
          : 'Thực thể trong nguồn';
    const text = JSON.stringify({
      tieu_de: {
        text: clip(`Tin mới về ${entityName}`, 90),
        value_refs: [{ record_id: recordId, field: 'title' }],
        entity_refs: ['e1'],
        negated: false,
      },
      tom_tat: [
        {
          text: clip(`${entityName} xuất hiện trong nguồn với một tín hiệu mới.`, 220),
          value_refs: [{ record_id: recordId, field: 'title' }],
          entity_refs: ['e1'],
          negated: false,
        },
      ],
      nhan_dinh: [
        {
          text: 'Đội làm sản phẩm AI nên xem lại tín hiệu này trong tuần.',
          value_refs: [],
          entity_refs: [],
          negated: false,
        },
      ],
    });
    return {
      text,
      tokensIn: Math.ceil(prompt.length / 4),
      tokensOut: Math.ceil(text.length / 4),
    };
  };
}

export { clip as clipFakeText };
