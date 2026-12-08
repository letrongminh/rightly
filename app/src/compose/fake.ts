import type { Llm, LlmResult } from '../select/select.ts';

export const FAKE_COMPOSE_MODEL = 'compose-fake-v1';

const DATA_START = '<<<DATA\n';
const DATA_END = '\nDATA>>>';
const VERIFIER_MARKER = 'Bạn là Auditor của RIGHTLY';

export function isVerifierPrompt(prompt: string): boolean {
  return prompt.includes(VERIFIER_MARKER);
}

/**
 * Trả phán quyết GIẢ cho lượt kiểm chéo: mỗi câu lấy cả trường chữ của bản
 * ghi đầu tiên làm đoạn chứng, khai `supported`. Chỉ để chạy hết đường ống
 * (test, `compose-bench --fake`), không phải để đo chất lượng kiểm chéo.
 */
export function fakeVerifierText(prompt: string): string {
  const start = prompt.indexOf(DATA_START);
  const end = prompt.lastIndexOf(DATA_END);
  if (start === -1 || end === -1 || end <= start) return '{"verdicts":[]}';
  let data: unknown;
  try {
    data = JSON.parse(prompt.slice(start + DATA_START.length, end));
  } catch {
    return '{"verdicts":[]}';
  }
  const sources = (data as { sources?: unknown }).sources;
  const sentences = (data as { sentences?: unknown }).sentences;
  if (!Array.isArray(sources) || !Array.isArray(sentences)) return '{"verdicts":[]}';
  const fieldOrder = ['text', 'title', 'quote', 'org_name'];
  const sourceById = new Map<string, Record<string, string>>();
  for (const source of sources) {
    if (source === null || typeof source !== 'object') continue;
    const id = (source as { id?: unknown }).id;
    const fields = (source as { fields?: unknown }).fields;
    if (typeof id === 'string' && fields !== null && typeof fields === 'object') {
      sourceById.set(id, fields as Record<string, string>);
    }
  }
  const verdicts = sentences.map((raw, index) => {
    const sentence = raw as { index?: unknown; record_ids?: unknown };
    const sentenceIndex = Number.isInteger(sentence.index) ? (sentence.index as number) : index;
    const ids = Array.isArray(sentence.record_ids)
      ? (sentence.record_ids as string[])
      : [...sourceById.keys()];
    for (const recordId of ids) {
      const fields = sourceById.get(recordId);
      if (!fields) continue;
      for (const field of fieldOrder) {
        const evidence = fields[field];
        if (typeof evidence !== 'string' || evidence.length === 0) continue;
        return {
          index: sentenceIndex,
          record_id: recordId,
          field,
          start: 0,
          end: evidence.length,
          evidence,
          verdict: 'supported',
        };
      }
    }
    return null;
  });
  return JSON.stringify({ verdicts: verdicts.filter((item) => item !== null) });
}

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
    if (isVerifierPrompt(prompt)) {
      const text = fakeVerifierText(prompt);
      return {
        text,
        tokensIn: Math.ceil(prompt.length / 4),
        tokensOut: Math.ceil(text.length / 4),
      };
    }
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
      y_chinh: [
        {
          text: clip(`${entityName} xuất hiện trong nguồn với một tín hiệu mới.`, 140),
          value_refs: [{ record_id: recordId, field: 'title' }],
          entity_refs: ['e1'],
          negated: false,
        },
        {
          text: clip(`${entityName} có thông tin ở trường tiêu đề của nguồn.`, 140),
          value_refs: [{ record_id: recordId, field: 'title' }],
          entity_refs: [],
          negated: false,
        },
        {
          text: clip(`${entityName} thuộc nhóm tín hiệu đang được theo dõi.`, 140),
          value_refs: [{ record_id: recordId, field: 'title' }],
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
