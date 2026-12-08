import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Llm, LlmResult } from './select.ts';

/**
 * Gốc repo để tìm `config/ai-providers.json` và `scripts/lib/ai.mjs`. Tính theo
 * `import.meta.url` cho worker (chạy node thẳng), rồi lùi về `process.cwd()` cho
 * máy chủ Next đã đóng gói (bundle nằm trong `.next/`, đường dẫn nguồn không còn).
 */
function resolveRepoRoot(): string {
  const here = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const candidates = [here, join(process.cwd(), '..'), process.cwd()];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, 'config', 'ai-providers.json'))) return candidate;
  }
  return here;
}

const REPO_ROOT = resolveRepoRoot();
const AI_MODULE = pathToFileURL(join(REPO_ROOT, 'scripts', 'lib', 'ai.mjs')).href;
export const AI_PROVIDERS_PATH = join(REPO_ROOT, 'config', 'ai-providers.json');

/** Năm vai nội dung (kien-truc/07 §0.5) cộng vai kỹ thuật `select`. */
export type ContentRole = 'writer' | 'editor' | 'auditor' | 'publisher' | 'manager' | 'select';
export const CONTENT_ROLES: ContentRole[] = [
  'writer',
  'editor',
  'auditor',
  'publisher',
  'manager',
  'select',
];

export interface RoleParams {
  temperature?: number;
  max_tokens?: number;
  timeout_ms?: number;
  chat_template_kwargs?: Record<string, unknown>;
}

export interface RoleSpec {
  provider: string;
  model: string;
  params: RoleParams;
}

interface FptAi {
  usage: { tokens: number };
  chat(
    prompt: string,
    options: {
      max_tokens: number;
      temperature: number;
      model?: string;
      chat_template_kwargs?: Record<string, unknown>;
      timeout_ms?: number;
    },
  ): Promise<string>;
  stop(): Promise<void>;
}

interface AiProviders {
  llm?: Record<string, { kind?: string; model?: string }>;
  roles?: Record<string, RoleSpec | string>;
}

let rolesCache: Record<string, RoleSpec> | null = null;

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Đọc khối `roles` của `config/ai-providers.json`. Mỗi vai ghim provider, model
 * và params (temperature, max_tokens, timeout_ms, chat_template_kwargs). Thiếu
 * vai hay provider là lỗi cấu hình, không đoán.
 */
export function loadAiRoles(path: string = AI_PROVIDERS_PATH): Record<string, RoleSpec> {
  if (rolesCache && path === AI_PROVIDERS_PATH) return rolesCache;
  const raw = JSON.parse(readFileSync(path, 'utf8')) as AiProviders;
  if (!isObject(raw.roles)) throw new Error('ai-providers.json: thiếu khối roles');
  const out: Record<string, RoleSpec> = {};
  for (const role of CONTENT_ROLES) {
    const spec = raw.roles[role];
    if (!isObject(spec)) throw new Error(`ai-providers.json: thiếu roles.${role}`);
    if (typeof spec.provider !== 'string' || spec.provider.length === 0) {
      throw new Error(`ai-providers.json: roles.${role}.provider phải là chuỗi`);
    }
    if (typeof spec.model !== 'string' || spec.model.length === 0) {
      throw new Error(`ai-providers.json: roles.${role}.model phải là chuỗi`);
    }
    const provider = raw.llm?.[spec.provider];
    if (!provider) {
      throw new Error(`ai-providers.json: roles.${role}.provider "${spec.provider}" không có trong llm`);
    }
    const params = isObject(spec.params) ? (spec.params as RoleParams) : {};
    out[role] = { provider: spec.provider, model: spec.model, params };
  }
  if (path === AI_PROVIDERS_PATH) rolesCache = out;
  return out;
}

export function roleSpec(role: ContentRole, path?: string): RoleSpec {
  const roles = loadAiRoles(path);
  const spec = roles[role];
  if (!spec) throw new Error(`ai-providers.json: không có vai ${role}`);
  return spec;
}

/**
 * LLM của một vai: model + params riêng. `createAI({llm: provider})` lo key,
 * base_url, thử lại và đếm token; ở đây chỉ chuyển model/params của vai vào
 * từng lời gọi.
 */
export function createRoleLlm(role: ContentRole): Llm {
  const spec = roleSpec(role);
  let aiPromise: Promise<FptAi> | null = null;
  const ai = async (): Promise<FptAi> => {
    aiPromise ??= (async () => {
      const mod = (await import(/* turbopackIgnore: true */ AI_MODULE)) as {
        createAI: (choice: Record<string, string>) => FptAi;
      };
      return mod.createAI({ llm: spec.provider });
    })();
    return aiPromise;
  };

  return async (prompt: string, options = {}): Promise<LlmResult> => {
    const client = await ai();
    const before = client.usage.tokens;
    const text = await client.chat(prompt, {
      model: spec.model,
      max_tokens: options.maxTokens ?? spec.params.max_tokens ?? 1500,
      temperature: options.temperature ?? spec.params.temperature ?? 0,
      timeout_ms: options.timeoutMs ?? spec.params.timeout_ms,
      chat_template_kwargs: options.chatTemplateKwargs ?? spec.params.chat_template_kwargs,
    });
    const total = Math.max(0, client.usage.tokens - before);
    return { text, tokensIn: 0, tokensOut: total };
  };
}

/** Gọi thử một vai; trả rỗng là lỗi hạ tầng (07 §0.5 mục 4). */
export async function pingRole(role: ContentRole): Promise<{ model: string; text: string }> {
  const spec = roleSpec(role);
  const llm = createRoleLlm(role);
  const result = await llm('Trả lời đúng một từ: OK', { maxTokens: 8, temperature: 0 });
  const text = result.text.trim();
  if (text.length === 0) {
    throw new Error(`vai ${role} (${spec.model}) trả rỗng: lỗi hạ tầng`);
  }
  return { model: spec.model, text };
}

/**
 * LLM mặc định theo tên provider trong `llm` (giữ tương thích `createFptLlm`
 * cũ). Vai nội dung mới nên dùng `createRoleLlm`.
 */
export function createFptLlm(model: string): Llm {
  let aiPromise: Promise<FptAi> | null = null;
  const ai = async (): Promise<FptAi> => {
    aiPromise ??= (async () => {
      const mod = (await import(/* turbopackIgnore: true */ AI_MODULE)) as {
        createAI: (choice: Record<string, string>) => FptAi;
      };
      return mod.createAI({ llm: model });
    })();
    return aiPromise;
  };

  return async (prompt: string, options = {}): Promise<LlmResult> => {
    const client = await ai();
    const before = client.usage.tokens;
    const text = await client.chat(prompt, {
      max_tokens: options.maxTokens ?? 1500,
      temperature: options.temperature ?? 0,
      timeout_ms: options.timeoutMs,
      chat_template_kwargs: options.chatTemplateKwargs,
    });
    const total = Math.max(0, client.usage.tokens - before);
    return { text, tokensIn: 0, tokensOut: total };
  };
}
