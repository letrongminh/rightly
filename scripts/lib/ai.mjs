// ai.mjs — một cửa cho embed, rerank, LLM: tại chỗ (sidecar llama.cpp) hoặc online (API OpenAI-compatible, vd FPT AI).
// Cấu hình: config/ai-providers.json (kien-truc/01-nen-tang.md §8.2).
//
//   const ai = createAI({ embed: "fpt-e5" });                 // bỏ trống = mặc định; hoặc lấy từ CLI/env: createAI(aiChoice())
//   const V = await ai.embed(["…"], { prompt: "similarity" });  // prompt theo model: similarity | clustering | search_query | document
//   const p = await ai.rerank("câu hỏi", ["doc1", "doc2"]);    // luôn trả xác suất 0..1 (logit được đổi bằng sigmoid)
//   const t = await ai.chat("…");                               // LLM
//   ai.id.embed, ai.params                                     // dùng làm khoá cache và ngưỡng cosine của model embed đang chọn
//   await ai.stop();                                           // dừng sidecar nếu đã khởi động
//
// Sidecar chỉ khởi động khi lần đầu cần tới. Key online chỉ đọc từ biến môi trường hoặc file ngoài repo; không in ra.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { startSidecars } from "./sidecar.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
export const AI = JSON.parse(fs.readFileSync(path.join(ROOT, "config/ai-providers.json"), "utf8"));
const ROLES = ["embed", "rerank", "llm"];

// Chọn nhà cung cấp từ --embed=<id> --rerank=<id> --llm=<id> hoặc RIGHTLY_EMBED / RIGHTLY_RERANK / RIGHTLY_LLM
export function aiChoice(argv = process.argv) {
  const out = {};
  for (const r of ROLES) {
    const a = argv.find((x) => x.startsWith(`--${r}=`));
    out[r] = a ? a.split("=")[1] : process.env[`RIGHTLY_${r.toUpperCase()}`] || undefined;
  }
  return out;
}

function readKey(acct) {
  if (process.env[acct.key_env]) return process.env[acct.key_env].trim();
  const f = acct.key_file?.replace(/^~/, os.homedir());
  if (f && fs.existsSync(f)) {
    const m = fs.readFileSync(f, "utf8").match(new RegExp(`^\\s*${acct.key_env}\\s*=\\s*(.+)\\s*$`, "m"));
    if (m) return m[1].trim().replace(/^['"]|['"]$/g, "");
  }
  return null;
}

// Client OpenAI-compatible cho một tài khoản online; thử lại khi lỗi mạng hay 429/5xx.
// `timeoutMs` theo từng lời gọi (vai Auditor cần hạn riêng); mặc định 120 giây như cũ.
function onlineClient(name) {
  const acct = AI.accounts[name];
  if (!acct) throw new Error(`Không có tài khoản "${name}" trong config/ai-providers.json`);
  let key;
  return async (endpoint, body, usage, { timeoutMs = 120_000 } = {}) => {
    key ??= readKey(acct);
    if (!key) throw new Error(`Thiếu key cho ${name}: đặt ${acct.key_env} hoặc tạo ${acct.key_file} (chmod 600). Không dán key vào chat.`);
    for (let attempt = 1; attempt <= 4; attempt++) {
      let r;
      try {
        r = await fetch(`${acct.base_url}/${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(Math.max(1, Number(timeoutMs) || 120_000)) });
      } catch (e) { if (attempt === 4) throw new Error(`${name} ${endpoint}: ${e.message}`); await new Promise((res) => setTimeout(res, 1500 * attempt)); continue; }
      usage.calls++;
      if (r.ok) { const j = await r.json(); usage.tokens += j.usage?.total_tokens || j.usage?.prompt_tokens || 0; return j; }
      const t = (await r.text()).slice(0, 200);
      if (r.status === 401 || r.status === 403) throw new Error(`${name} ${endpoint}: ${r.status} (key không hợp lệ hoặc không có quyền)`);
      if (!(r.status === 429 || r.status >= 500) || attempt === 4) throw new Error(`${name} ${endpoint}: ${r.status} ${t}`);
      await new Promise((res) => setTimeout(res, 1500 * attempt));
    }
  };
}

// Dấu vân tay của một nhà cung cấp; cache của dấu vân tay không còn trong bản kê là cache vô dụng
const LM = JSON.parse(fs.readFileSync(path.join(ROOT, "config/local-models.json"), "utf8"));
// Gồm cả thứ làm đổi kết quả: prompt và max_chars (embed), thang điểm (rerank). Đổi cấu hình là đổi không gian tên.
export function fingerprint(role, pid) {
  const c = AI[role]?.[pid]; if (!c) return null;
  const base = c.kind === "local" ? `${pid}@${LM.models[c.role]?.file}@llama.cpp-${LM.llama.build}` : `${pid}@${c.account}:${c.model}`;
  const extra = role === "embed" ? JSON.stringify([c.prompt, c.max_chars ?? null]) : role === "rerank" ? String(c.score) : "";
  return extra ? `${base}#${crypto.createHash("sha256").update(extra).digest("hex").slice(0, 8)}` : base;
}
export function liveNamespaces(role) { return new Set(Object.keys(AI[role] || {}).map((pid) => fingerprint(role, pid))); }

const fill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "none");
const sigmoid = (x) => 1 / (1 + Math.exp(-x));

export function createAI(choice = {}) {
  const id = {}, cfg = {};
  for (const r of ROLES) {
    id[r] = choice[r] || AI.default[r];
    cfg[r] = AI[r][id[r]];
    if (!cfg[r]) throw new Error(`Không có ${r} "${id[r]}" trong config/ai-providers.json (có: ${Object.keys(AI[r]).join(", ")})`);
    if (cfg[r].kind === "local" && !LM.models[cfg[r].role]) throw new Error(`${r} "${id[r]}": kind local cần "role" là một model trong config/local-models.json (${Object.keys(LM.models).join(", ")})`);
    if (cfg[r].kind === "openai" && (!AI.accounts[cfg[r].account] || !cfg[r].model)) throw new Error(`${r} "${id[r]}": kind openai cần "account" có trong accounts và "model"`);
    if (!["local", "openai"].includes(cfg[r].kind)) throw new Error(`${r} "${id[r]}": kind phải là local hoặc openai`);
  }
  const usage = { calls: 0, tokens: 0, by: {} };
  const count = (k) => { usage.by[k] = (usage.by[k] || 0) + 1; };
  // Sidecar dùng chung cho các vai trò local, khởi động một lần khi cần
  let sc = null, scP = null;
  const localRoles = ROLES.filter((r) => cfg[r].kind === "local").map((r) => cfg[r].role);
  // Khởi động lỗi thì quên promise, để lời gọi sau thử lại (sidecar.mjs đã tự dọn phần dở)
  const sidecars = () => (scP ??= startSidecars(localRoles).then((x) => (sc = x), (e) => { scP = null; throw e; }));
  const online = {};
  const client = (c) => (online[c.account] ??= onlineClient(c.account));

  const fmt = (prompt) => {
    const tpl = cfg.embed.prompt?.[prompt];
    if (!tpl) throw new Error(`embed "${id.embed}" không có prompt "${prompt}"`);
    return (t) => {
      const s = fill(tpl, typeof t === "string" ? { text: t } : t);
      return cfg.embed.max_chars ? s.slice(0, cfg.embed.max_chars) : s;
    };
  };

  // Không gian tên cache: id nhà cung cấp + dấu vân tay model (đổi file GGUF, bản llama.cpp hay tên model là đổi không gian tên)
  const ns = Object.fromEntries(ROLES.map((r) => [r, fingerprint(r, id[r])]));
  return {
    id, ns, label: Object.fromEntries(ROLES.map((r) => [r, cfg[r].label || id[r]])),
    // Ngưỡng cosine của model embed đang chọn (vector khác model không dùng chung ngưỡng)
    params: Object.fromEntries(Object.entries(cfg.embed.params || {}).filter(([k]) => !k.startsWith("_"))),
    usage,
    async embed(texts, { prompt = "similarity" } = {}) {
      const inputs = texts.map(fmt(prompt));
      if (cfg.embed.kind === "local") { count("embed_local"); return (await sidecars()).embed(inputs); }
      const call = client(cfg.embed), out = [], batch = cfg.embed.batch || 16;
      for (let i = 0; i < inputs.length; i += batch) {
        const part = inputs.slice(i, i + batch);
        const j = await call("embeddings", { model: cfg.embed.model, input: part }, usage); count("embed_online");
        const rows = [...j.data].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
        if (new Set(rows.map((d) => d.index)).size !== rows.length) throw new Error("embed: chỉ số vector trùng");
        if (rows.length !== part.length) throw new Error(`embed: nhận ${rows.length} vector cho ${part.length} đầu vào`);
        rows.forEach((d) => out.push(d.embedding));
      }
      return out;
    },
    async rerank(query, docs) {
      let raw;
      if (cfg.rerank.kind === "local") { count("rerank_local"); raw = await (await sidecars()).rerank(query, docs); }
      else {
        const j = await client(cfg.rerank)("rerank", { model: cfg.rerank.model, query, documents: docs, top_n: docs.length }, usage); count("rerank_online");
        raw = new Array(docs.length).fill(NaN);
        for (const r of j.results || j.data || []) raw[r.index] = r.relevance_score ?? r.score;
        if (raw.some((x) => typeof x !== "number" || Number.isNaN(x))) throw new Error(`rerank ${id.rerank}: thiếu điểm cho một số tài liệu`);
      }
      return cfg.rerank.score === "logit" ? raw.map(sigmoid) : raw;
    },
    async chat(prompt, { max_tokens = 300, temperature = 0, model, chat_template_kwargs, timeout_ms, timeoutMs } = {}) {
      if (cfg.llm.kind !== "openai") throw new Error(`llm "${id.llm}": chỉ hỗ trợ kind openai`);
      const body = {
        model: model || cfg.llm.model,
        temperature,
        max_tokens,
        messages: [{ role: "user", content: prompt }],
        ...(chat_template_kwargs ? { chat_template_kwargs } : {}),
      };
      const j = await client(cfg.llm)(
        "chat/completions",
        body,
        usage,
        { timeoutMs: timeout_ms ?? timeoutMs },
      );
      count("chat_online");
      return j.choices?.[0]?.message?.content || "";
    },
    async stop() { if (scP) { await scP.catch(() => {}); await sc?.stop(); } },
    _sidecars: () => (localRoles.length ? sidecars() : null),   // cho ai-check --watchdog
  };
}
