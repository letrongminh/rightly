import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Llm, LlmResult } from './select.ts';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const AI_MODULE = pathToFileURL(join(REPO_ROOT, 'scripts', 'lib', 'ai.mjs')).href;

interface FptAi {
  usage: { tokens: number };
  chat(prompt: string, options: { max_tokens: number; temperature: number }): Promise<string>;
  stop(): Promise<void>;
}

/**
 * LLM mặc định: bọc `scripts/lib/ai.mjs` (`createAI({llm}).chat`, max_tokens
 * 1500, temperature 0). Key đọc từ biến môi trường / file ngoài repo bởi ai.mjs,
 * không bao giờ đi qua app.
 *
 * `ai.mjs` chỉ cộng một tổng token vào `.usage.tokens`, không tách vào/ra, nên
 * hiệu số trước–sau lần gọi được ghi vào `tokensOut`; phanh token cộng hai cột.
 */
export function createFptLlm(model: string): Llm {
  let aiPromise: Promise<FptAi> | null = null;
  const ai = async (): Promise<FptAi> => {
    aiPromise ??= (async () => {
      const mod = (await import(AI_MODULE)) as {
        createAI: (choice: Record<string, string>) => FptAi;
      };
      return mod.createAI({ llm: model });
    })();
    return aiPromise;
  };

  return async (prompt: string, options?: { temperature?: number }): Promise<LlmResult> => {
    const client = await ai();
    const before = client.usage.tokens;
    const text = await client.chat(prompt, { max_tokens: 1500, temperature: options?.temperature ?? 0 });
    const total = Math.max(0, client.usage.tokens - before);
    return { text, tokensIn: 0, tokensOut: total };
  };
}
