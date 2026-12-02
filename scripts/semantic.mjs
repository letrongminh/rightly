#!/usr/bin/env node
// semantic.mjs — lớp ý nghĩa cho feed: "Đọc tiếp", chủ đề tự động, gom tin cùng chuyện khác nguồn.
//
//   node scripts/semantic.mjs --dry     # dựng kho văn bản, in số thẻ và độ dài, không gọi API
//   node scripts/semantic.mjs           # gọi API (có cache), ghi khối RIGHTLY_SEM vào prototype
//
// Nhà cung cấp: token-api.fpt.ai (CPO chốt 02/12/2026), key BYOK ở $FPT_API_KEY hoặc ~/.config/rightly/fpt.env.
// Key không bao giờ được in ra. Cache theo sha256(model + câu chữ) ở data/semantic/ (gitignore):
// chạy lại không tốn tiền và cho cùng kết quả. Đây là lớp ĐIỀU HƯỚNG (gợi ý đọc, chủ đề, gom chuyện):
// không sinh ra con số hay quan hệ khẳng định nào; mọi thẻ được gợi ý vẫn là thẻ có link và ngày.

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import vm from "node:vm";
import crypto from "node:crypto";
import { ROOT, loadConfigs, voiceLint } from "./lib/pipeline.mjs";

const DRY = process.argv.includes("--dry");
const API = "https://token-api.fpt.ai/v1";
const M = { embed: "multilingual-e5-large", rerank: "bge-reranker-v2-m3", llm: "gemma-4-31B-it" };
// Tham số là mặc định cấu hình được (prd/06), không phải giới hạn cứng
const P = {
  candidates: 20,        // số ứng viên kNN đưa vào rerank
  next_max: 5,           // tối đa số tin "Đọc tiếp"
  next_min_score: 0.05,  // điểm rerank tối thiểu để gợi ý đọc tiếp (đo 02/12: p90 0,12, p99 0,68)
  next_min_cos: 0.83,    // hoặc cosine đủ gần (e5 nén cosine: trung vị 0,795, top 1% 0,868)
  topic_cos: 0.84,       // cosine trung bình tối thiểu giữa các tin trong một chủ đề (gom liên kết trung bình)
  topic_min_size: 3,     // chủ đề cần ít nhất 3 tin
  same_cos: 0.93,        // cosine tối thiểu để coi hai tin khác nguồn là cùng chuyện
  same_rerank: 0.85,     // và điểm rerank tối thiểu
  max_chars: 1200,       // cắt văn bản cho vừa 512 token
};
const CACHE_DIR = path.join(ROOT, "data/semantic");
const CACHE = path.join(CACHE_DIR, "cache.json");
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 32);

function apiKey() {
  if (process.env.FPT_API_KEY) return process.env.FPT_API_KEY.trim();
  const f = path.join(os.homedir(), ".config/rightly/fpt.env");
  if (!fs.existsSync(f)) return null;
  const m = fs.readFileSync(f, "utf8").match(/^\s*FPT_API_KEY\s*=\s*(.+)\s*$/m);
  return m ? m[1].trim().replace(/^['"]|['"]$/g, "") : null;
}

// ---------- kho văn bản: thẻ feed cuối cùng như trình duyệt thấy (trước bước gom theo nghĩa) ----------
function corpus() {
  const html = fs.readFileSync(path.join(ROOT, "prototype/rightly.html"), "utf8");
  const dataScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0]?.[1] || "";
  const store = {}, ls = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  const ctx = { window: { localStorage: ls, RIGHTLY_SEM_OFF: true }, localStorage: ls, console: { log() {}, warn() {}, error() {} } };
  vm.runInNewContext(dataScript, ctx, { timeout: 10000 });
  const D = ctx.window.RIGHTLY_REAL;
  if (!D) throw new Error("Không dựng được window.RIGHTLY_REAL từ prototype");
  const clip = (s) => String(s || "").replace(/\s+/g, " ").trim();
  return D.items.map((i) => {
    const parts = [i.name, i.what, i.pain, i.quote?.text, ...(i.members || []).flatMap((m) => [m.what, m.quote?.text])].map(clip).filter(Boolean);
    return { id: i.id, entity: i.entity, src: i.src || [], days: i.days, name: i.name, what: clip(i.what), text: parts.join(". ").slice(0, P.max_chars) };
  });
}

// ---------- gọi API (OpenAI-compatible), có cache ----------
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : { embed: {}, rerank: {}, llm: {} };
const saveCache = () => { fs.mkdirSync(CACHE_DIR, { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify(cache)); };
let calls = 0, tokens = 0; const byEndpoint = {};
async function post(endpoint, body, key) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(`${API}/${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
    calls++; byEndpoint[endpoint] = (byEndpoint[endpoint] || 0) + 1;
    if (r.ok) { const j = await r.json(); tokens += j.usage?.total_tokens || j.usage?.prompt_tokens || 0; return j; }
    const t = (await r.text()).slice(0, 200);
    if (r.status === 401 || r.status === 403) throw new Error(`${endpoint}: ${r.status} (key không hợp lệ hoặc không có quyền)`);
    if (attempt === 4) throw new Error(`${endpoint}: ${r.status} ${t}`);
    await new Promise((res) => setTimeout(res, 1500 * attempt));
  }
}
async function embed(texts, key) {
  const need = texts.filter((t) => !cache.embed[sha(M.embed + t)]);
  for (let i = 0; i < need.length; i += 16) {
    const batch = need.slice(i, i + 16);
    const j = await post("embeddings", { model: M.embed, input: batch.map((t) => "passage: " + t) }, key);
    j.data.forEach((d, k) => { cache.embed[sha(M.embed + batch[d.index ?? k])] = d.embedding.map((x) => Math.round(x * 1e5) / 1e5); });
    saveCache();
  }
  return texts.map((t) => cache.embed[sha(M.embed + t)]);
}
async function rerank(query, docs, key) {
  const k = sha(M.rerank + query + "\u0000" + docs.join("\u0001"));
  if (!cache.rerank[k]) {
    const j = await post("rerank", { model: M.rerank, query, documents: docs, top_n: docs.length }, key);
    const res = j.results || j.data || [];
    const scores = new Array(docs.length).fill(0);
    res.forEach((r) => { scores[r.index] = r.relevance_score ?? r.score ?? 0; });
    cache.rerank[k] = scores.map((x) => Math.round(x * 1e4) / 1e4);
    saveCache();
  }
  return cache.rerank[k];
}
async function chat(prompt, key) {
  const k = sha(M.llm + prompt);
  if (!cache.llm[k]) {
    const j = await post("chat/completions", { model: M.llm, temperature: 0, max_tokens: 300, messages: [{ role: "user", content: prompt }] }, key);
    cache.llm[k] = j.choices?.[0]?.message?.content || "";
    saveCache();
  }
  return cache.llm[k];
}

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const norm = (v) => { const n = Math.sqrt(dot(v, v)) || 1; return v.map((x) => x / n); };

// Gom liên kết trung bình (average linkage) với ngưỡng cosine; tất định: thứ tự theo id
function clusters(ids, cos, thr) {
  let C = ids.map((id) => [id]);
  for (;;) {
    let best = null;
    for (let a = 0; a < C.length; a++) for (let b = a + 1; b < C.length; b++) {
      let s = 0; for (const x of C[a]) for (const y of C[b]) s += cos(x, y);
      s /= C[a].length * C[b].length;
      if (s >= thr && (!best || s > best.s)) best = { a, b, s };
    }
    if (!best) break;
    C[best.a] = [...C[best.a], ...C[best.b]].sort(); C.splice(best.b, 1);
  }
  return C;
}

async function main() {
  const items = corpus();
  console.log(`Kho văn bản: ${items.length} thẻ · dài nhất ${Math.max(...items.map((i) => i.text.length))} ký tự · ${new Set(items.map((i) => i.entity)).size} thực thể`);
  if (DRY) { items.slice(0, 5).forEach((i) => console.log(`  ${i.id} ${i.name}: ${i.text.slice(0, 110)}…`)); console.log("--dry: không gọi API."); return; }
  const key = apiKey();
  if (!key) { console.error("Thiếu key: đặt FPT_API_KEY hoặc tạo ~/.config/rightly/fpt.env (chmod 600). Không in key ra màn hình."); process.exit(2); }

  const V = (await embed(items.map((i) => i.text), key)).map(norm);
  const idx = Object.fromEntries(items.map((it, k) => [it.id, k]));
  const cos = (a, b) => dot(V[idx[a]], V[idx[b]]);

  // Đọc tiếp: kNN cosine → rerank → giữ tối đa next_max, bỏ thẻ cùng thực thể (đã gộp ở lớp câu chuyện)
  const next = {}, pairs = [];
  for (const it of items) {
    const cand = items.filter((o) => o.id !== it.id && o.entity !== it.entity)
      .map((o) => ({ o, c: cos(it.id, o.id) })).sort((a, b) => b.c - a.c || a.o.id.localeCompare(b.o.id)).slice(0, P.candidates);
    const sc = await rerank(it.text, cand.map((x) => x.o.text), key);
    const ranked = cand.map((x, k) => ({ id: x.o.id, c: x.c, r: sc[k] })).sort((a, b) => b.r - a.r || a.id.localeCompare(b.id));
    next[it.id] = ranked.filter((x) => x.r >= P.next_min_score || x.c >= P.next_min_cos).slice(0, P.next_max).map((x) => [x.id, x.r, Math.round(x.c * 1000) / 1000]);
    ranked.forEach((x) => pairs.push([it.id, x.id, x.c, x.r]));
  }

  // Cùng chuyện, khác nguồn: cosine và rerank đều rất cao, hai chiều
  const R = new Map(pairs.map(([a, b, , r]) => [a + "|" + b, r]));
  const sameEdges = pairs.filter(([a, b, c, r]) => a < b && c >= P.same_cos && r >= P.same_rerank && (R.get(b + "|" + a) ?? 0) >= P.same_rerank);
  const parent = {}; const find = (x) => (parent[x] ??= x) === x ? x : (parent[x] = find(parent[x]));
  sameEdges.forEach(([a, b]) => { parent[find(a)] = find(b); });
  const sameGroups = Object.values(sameEdges.flatMap(([a, b]) => [a, b]).reduce((g, id) => { (g[find(id)] ??= new Set()).add(id); return g; }, {})).map((s) => [...s].sort());

  // Chủ đề: gom liên kết trung bình trên cosine, đặt tên bằng LLM, tên qua bộ kiểm giọng
  const { voiceLint: vcfg } = loadConfigs(ROOT);
  const groups = clusters(items.map((i) => i.id).sort(), cos, P.topic_cos)
    .filter((g) => g.length >= P.topic_min_size && new Set(g.map((id) => items[idx[id]].entity)).size >= 2);
  const topics = [];
  for (const g of groups) {
    const members = g.map((id) => items[idx[id]]).sort((a, b) => a.days - b.days);
    const prompt = `Bạn đặt tên chủ đề cho một nhóm tin thị trường B2B ở Việt Nam. Dưới đây là tiêu đề các tin trong nhóm.\n${members.map((m) => `- ${m.name}: ${m.what}`).join("\n")}\n\nTrả về đúng một dòng JSON: {"name": "...", "why": "..."}.\n- name: tiếng Việt, 3–8 từ, nói chủ đề chung (ví dụ "AI agent làm thay việc tìm khách"), không dùng tên một công ty.\n- why: một câu ngắn (dưới 20 từ) nói các tin này chung điều gì, chỉ dựa trên tiêu đề ở trên, không thêm số liệu hay sự kiện mới.\nKhông dùng các cụm: ${vcfg.banned_phrases.join(", ")}. Không dùng dấu chấm than. Không bắt đầu bằng "Theo dõi" hay "Xu hướng" (trùng tên mục trong app).`;
    let name = "", why = "";
    try { const raw = await chat(prompt, key); const j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)); name = String(j.name || "").trim(); why = String(j.why || "").trim(); } catch { /* tên dự phòng ở dưới */ }
    const bad = [...voiceLint(name, vcfg), ...voiceLint(why, vcfg)];
    // Tên và câu tóm tắt không được mang số không có trong tiêu đề các tin (LLM không thêm dữ kiện)
    const titles = members.map((m) => `${m.name} ${m.what}`).join(" ");
    for (const n of `${name} ${why}`.match(/\d+(?:[.,]\d+)*/g) || []) if (!titles.includes(n)) bad.push(`số ${n} không có trong tiêu đề`);
    if (!name || bad.length) { name = `Tin quanh ${[...new Set(members.map((m) => m.name))].slice(0, 2).join(", ")}`; why = ""; }
    topics.push({ id: "c" + sha(g.join(",")).slice(0, 8), name, why, origin: name.startsWith("Tin quanh") ? "rule" : "llm", ids: members.map((m) => m.id),
      entities: [...new Set(members.map((m) => m.entity))].length, sources: [...new Set(members.flatMap((m) => m.src))].length, newest: Math.min(...members.map((m) => m.days)) });
  }
  topics.sort((a, b) => a.newest - b.newest || b.ids.length - a.ids.length || a.id.localeCompare(b.id));

  const rs = pairs.map((p) => p[3]).sort((a, b) => a - b), q = (f) => rs[Math.floor(f * (rs.length - 1))] ?? 0;
  const r3 = (x) => Math.round(x * 1000) / 1000;
  // Số đếm của lần chạy, cho sơ đồ dữ liệu ở trang quản trị (#qt-he-thong). Gọi API = lần chạy này; phần đã có trong cache không gọi lại.
  const stats = { at: new Date().toISOString(), calls, tokens, by_endpoint: byEndpoint,
    cache: { embed: Object.keys(cache.embed).length, rerank: Object.keys(cache.rerank).length, llm: Object.keys(cache.llm).length },
    entities: new Set(items.map((i) => i.entity)).size, pairs: pairs.length,
    rerank: { p50: r3(q(0.5)), p90: r3(q(0.9)), p99: r3(q(0.99)), max: r3(q(1)) },
    next_cards: Object.values(next).filter((x) => x.length).length, next_links: Object.values(next).reduce((n, x) => n + x.length, 0),
    same_edges: sameEdges.length, clusters: groups.length };
  const SEM = { version: "sem@2026-12-02", provider: "token-api.fpt.ai", models: M, params: P, n_items: items.length, stats, next, same: sameGroups, topics };
  const html = path.join(ROOT, "prototype/rightly.html");
  let s = fs.readFileSync(html, "utf8");
  const block = `/*RIGHTLY_SEM_START*/window.RIGHTLY_SEM = ${JSON.stringify(SEM)};/*RIGHTLY_SEM_END*/`;
  const re = /\/\*RIGHTLY_SEM_START\*\/[\s\S]*?\/\*RIGHTLY_SEM_END\*\//;
  s = re.test(s) ? s.replace(re, () => block) : s.replace("/*RIGHTLY_REG_END*/", () => `/*RIGHTLY_REG_END*/\n${block}`);
  fs.writeFileSync(html, s);

  console.log(`Gọi API: ${calls} lần · ${tokens} token (cache: ${Object.keys(cache.embed).length} vector, ${Object.keys(cache.rerank).length} rerank, ${Object.keys(cache.llm).length} LLM)`);
  console.log(`Điểm rerank ứng viên: p50 ${q(0.5)} · p90 ${q(0.9)} · p99 ${q(0.99)} · max ${q(1)}`);
  console.log(`Đọc tiếp: ${Object.values(next).filter((x) => x.length).length}/${items.length} thẻ có gợi ý, trung bình ${(Object.values(next).reduce((n, x) => n + x.length, 0) / items.length).toFixed(1)}`);
  console.log(`Cùng chuyện khác nguồn: ${sameGroups.length} nhóm${sameGroups.length ? " · " + sameGroups.map((g) => g.join("+")).join(", ") : ""}`);
  console.log(`Chủ đề: ${topics.length}`); topics.forEach((t) => console.log(`  ${t.id} “${t.name}” (${t.origin}) · ${t.ids.length} tin · ${t.entities} thực thể · ${t.ids.join(",")}`));
  console.log("Đã ghi RIGHTLY_SEM vào prototype/rightly.html");
}
main().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
