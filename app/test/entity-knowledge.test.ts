import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decideByKnowledge, parseKnowledge, quoteAround } from '../src/company/knowledge.ts';
import type { KnowledgeDeps } from '../src/company/knowledge.ts';

/** Tầng hiểu biết (CPO 08/12/2026): LLM nói công ty mẹ, web tự kiểm, không hàng chờ duyệt. */

const page = (url: string, text: string) => ({
  pages: [{ url, final_url: url, fetched_at: '', title: '', text, kind: 'source', depth: 0 }],
  searches: [],
  blocked: 0,
  skipped: 0,
  durationMs: 1,
  stop: 'queueEmpty',
});

function deps(answer: object, search: string[] | 'blocked', pages: Record<string, string>): KnowledgeDeps {
  return {
    llm: async (prompt) => (prompt.includes('"same"') ? { text: '{"same":true}' } : { text: JSON.stringify(answer) }),
    limits: {} as never,
    search: async (query) =>
      search === 'blocked'
        ? { engine: 'duckduckgo-html', query, status: 'blocked', results: [] }
        : { engine: 'duckduckgo-html', query, status: 'ok', results: search },
    crawl: (async ({ seeds }: { seeds: { url: string }[] }) => {
      const url = seeds[0]!.url;
      const text = pages[url];
      if (text === undefined) return { pages: [], searches: [], blocked: 0, skipped: 0, durationMs: 1, stop: 'queueEmpty' };
      return page(url, text);
    }) as never,
  };
}

const chatgpt = { is_product: true, parent: 'OpenAI', parent_domain: 'openai.com' };
const R = [{ title: 'Tin', text: 'Một tin có nhắc tên' }];

test('hiểu biết + web xác nhận: gộp, luật knowledge+web, bằng chứng có link và đoạn chữ', async () => {
  const decision = await decideByKnowledge('ChatGPT', R,
    deps(chatgpt, ['https://en.wikipedia.org/wiki/ChatGPT', 'https://openai.com/chatgpt/'], {
      'https://openai.com/chatgpt/': 'Try ChatGPT for free. ChatGPT helps you get answers.',
    }),
  );
  assert.equal(decision.merge, true);
  if (decision.merge) {
    assert.equal(decision.rule, 'knowledge+web');
    assert.equal(decision.parentName, 'OpenAI');
    assert.match(decision.evidence, /openai\.com\/chatgpt/);
  }
});

test('web không tới được: vẫn gộp theo hiểu biết, luật knowledge (kiểm lại sau)', async () => {
  const decision = await decideByKnowledge('ChatGPT', R, deps(chatgpt, 'blocked', {}));
  assert.equal(decision.merge, true);
  if (decision.merge) assert.equal(decision.rule, 'knowledge');
});

test('web đọc được nhưng trang công ty mẹ không nhắc tên: không gộp', async () => {
  const decision = await decideByKnowledge('Golden State', R,
    deps({ is_product: true, parent: 'Google', parent_domain: 'google.com' }, ['https://google.com/'], {
      'https://google.com/': 'Search the world’s information.',
    }),
  );
  assert.equal(decision.merge, false);
});

test('trang ngoài miền công ty mẹ không tính là xác nhận', async () => {
  const decision = await decideByKnowledge('ChatGPT', R,
    deps(chatgpt, ['https://fan-site.example/chatgpt'], { 'https://fan-site.example/chatgpt': 'ChatGPT by OpenAI', 'https://openai.com': 'Research' }),
  );
  assert.equal(decision.merge, false);
});

test('LLM nói không phải sản phẩm, hay không có miền, hay trùng tên: không gộp', async () => {
  for (const answer of [
    { is_product: false, parent: null, parent_domain: null },
    { is_product: true, parent: 'OpenAI', parent_domain: null },
    { is_product: true, parent: 'ChatGPT', parent_domain: 'chatgpt.com' },
  ]) {
    const decision = await decideByKnowledge('ChatGPT', R, deps(answer, [], {}));
    assert.equal(decision.merge, false, JSON.stringify(answer));
  }
});

test('parseKnowledge chuẩn hoá miền, bỏ miền hỏng', () => {
  assert.deepEqual(parseKnowledge('xx {"is_product":true,"parent":"Google","parent_domain":"https://www.Google.com/about"} yy'), {
    isProduct: true,
    parent: 'Google',
    parentDomain: 'google.com',
  });
  assert.equal(parseKnowledge('{"is_product":true,"parent":"X","parent_domain":"not a domain"}')?.parentDomain, null);
  assert.equal(parseKnowledge('không có json'), null);
  assert.equal(quoteAround('abc ChatGPT def', 'chatgpt', 4), 'c ChatGPT d');
});

test('trùng tên: Coral (startup trên Show HN) không gộp vào Coral của Google dù trang Google có chữ Coral', async () => {
  const base = deps({ is_product: true, parent: 'Google', parent_domain: 'google.com' }, ['https://developers.google.com/coral'], {
    'https://developers.google.com/coral': 'Coral is a hardware and software platform for local AI with the Edge TPU.',
  });
  const llm: KnowledgeDeps['llm'] = async (prompt) =>
    prompt.includes('"same"')
      ? { text: '{"same":false}' }
      : { text: '{"is_product":true,"parent":"Google","parent_domain":"google.com"}' };
  const records = [{ title: 'Show HN: Coral – Open-source gateway where agents write their own tools', text: "Hi HN, I'm James, one of the co-founders of Coral." }];
  const decision = await decideByKnowledge('Coral', records, { ...base, llm });
  assert.equal(decision.merge, false);
  if (!decision.merge) assert.match(decision.reason, /trùng tên/);
});

test('cùng một thứ thì gộp khi có tin; trang diễn đàn của người dùng không phải bằng chứng', async () => {
  const llmSame: KnowledgeDeps['llm'] = async (prompt) =>
    prompt.includes('"same"') ? { text: '{"same":true}' } : { text: JSON.stringify(chatgpt) };
  const records = [{ title: 'ChatGPT for Sales', text: 'OpenAI introduces ChatGPT for Sales' }];
  const ok = await decideByKnowledge('ChatGPT for Sales', records, {
    ...deps(chatgpt, ['https://openai.com/index/introducing-chatgpt-for-sales/'], {
      'https://openai.com/index/introducing-chatgpt-for-sales/': 'Introducing ChatGPT for Sales',
    }),
    llm: llmSame,
  });
  assert.equal(ok.merge, true);
  const forum = await decideByKnowledge('HeyDot', R, deps(chatgpt, ['https://community.openai.com/t/hey-dot/1'], {
    'https://community.openai.com/t/hey-dot/1': 'Call your HeyDot hands free',
    'https://openai.com': 'Research and products',
  }));
  assert.equal(forum.merge, false);
});

test('"GitBook LLC" là chính GitBook (bỏ hậu tố pháp lý)', async () => {
  const { bareCompanyName } = await import('../src/company/knowledge.ts');
  assert.equal(bareCompanyName('GitBook LLC'), 'gitbook');
  assert.equal(bareCompanyName('CÔNG TY TNHH FPT DIGITAL'), 'fpt digital');
  assert.equal(bareCompanyName('Apollo.io'), 'apollo');
  const decision = await decideByKnowledge('GitBook', R, deps({ is_product: true, parent: 'GitBook LLC', parent_domain: 'gitbook.com' }, [], {}));
  assert.equal(decision.merge, false);
});

test('không có tin để đối chiếu: không gộp (tránh trùng tên)', async () => {
  const decision = await decideByKnowledge('ChatGPT', [], deps(chatgpt, ['https://openai.com/chatgpt/'], { 'https://openai.com/chatgpt/': 'ChatGPT' }));
  assert.equal(decision.merge, false);
});
