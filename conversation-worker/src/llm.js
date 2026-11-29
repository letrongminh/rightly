// Gọi LLM theo chuẩn OpenAI (mặc định FPT AI + DeepSeek-V4.1-Flash).
import { http, sleep } from "./util.js";

export function makeLLM(cfg, log = () => {}) {
  const key = process.env[cfg.apiKeyEnv || "FPT_API_KEY"];
  let json = cfg.jsonMode !== false; const usage = { in: 0, out: 0, calls: 0 };
  async function call(system, user, maxTokens = 6000) {
    if (!key) throw new Error(`Thiếu biến môi trường ${cfg.apiKeyEnv || "FPT_API_KEY"} (API key LLM)`);
    const body = { model: cfg.model, max_tokens: maxTokens, temperature: 0.2, messages: [{ role: "system", content: system }, { role: "user", content: user }] };
    if (json) body.response_format = { type: "json_object" };
    try {
      const d = await http(cfg.endpoint, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body), log });
      usage.in += d.usage?.prompt_tokens || 0; usage.out += d.usage?.completion_tokens || 0; usage.calls++;
      return String(d.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/g, "");
    } catch (e) {
      if (json && e.status === 400 && /response_format|json/i.test(e.body || "")) { json = false; log("  endpoint không nhận response_format, chuyển chế độ thường"); return call(system, user, maxTokens); }
      throw e;
    }
  }
  async function callJSON(system, user, maxTokens) {
    for (let a = 0; a < 2; a++) {
      const t = await call(system, user, maxTokens);
      try { return parseJSON(t); } catch (e) { if (a) throw e; log("  LLM trả JSON lỗi, thử lại"); await sleep(500); }
    }
  }
  return { call, callJSON, usage };
}
export function parseJSON(t) {
  const s = String(t).replace(/```json|```/g, "");
  const a = Math.min(...["{", "["].map(ch => { const i = s.indexOf(ch); return i < 0 ? 1e9 : i; }));
  const b = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (a === 1e9 || b < a) throw new Error("LLM không trả JSON: " + s.slice(0, 120));
  return JSON.parse(s.slice(a, b + 1));
}
