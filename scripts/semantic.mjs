#!/usr/bin/env node
// semantic.mjs — lớp ý nghĩa cho feed: "Đọc tiếp", chủ đề tự động, gom tin cùng chuyện khác nguồn.
//
//   node scripts/semantic.mjs --dry     # dựng kho văn bản, in số thẻ và độ dài, không chạy model
//   node scripts/semantic.mjs           # chạy model (có cache), ghi khối RIGHTLY_SEM vào prototype
//
// Nhà cung cấp chọn ở config/ai-providers.json (kien-truc/01-nen-tang.md §8.2): mặc định embed EmbeddingGemma 2 và rerank
// bge-reranker-v2-m3 chạy TẠI CHỖ bằng llama.cpp (sidecar, gọi HTTP; tải trước: node scripts/llama-setup.mjs), LLM đặt tên
// chủ đề của FPT AI. Đổi khi chạy: --embed=fpt-e5 --rerank=fpt-bge (online) hoặc RIGHTLY_EMBED / RIGHTLY_RERANK / RIGHTLY_LLM.
// Ngưỡng cosine đi theo model embed đang chọn. Key online đọc từ biến môi trường hoặc file ngoài repo, không in ra.
// Cache ở data/semantic/ (gitignore) tách theo nhà cung cấp + model; nhà cung cấp vừa chạy chỉ giữ mục đã dùng, cache của
// nhà cung cấp hay model đã bỏ khỏi bản kê bị xoá. Chạy lại không tốn tiền và cho cùng kết quả.
// Đây là lớp ĐIỀU HƯỚNG (gợi ý đọc, chủ đề, gom chuyện): không sinh ra con số hay quan hệ khẳng định nào;
// mọi thẻ được gợi ý vẫn là thẻ có link và ngày.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { ROOT, loadConfigs, voiceLint } from "./lib/pipeline.mjs";
import { createAI, aiChoice, liveNamespaces } from "./lib/ai.mjs";

const DRY = process.argv.includes("--dry");
const ai = createAI(aiChoice());
const M = ai.label;   // hiển thị ở trang quản trị
// Tham số là mặc định cấu hình được (prd/06), không phải giới hạn cứng
const P = {
  candidates: 20,        // số ứng viên kNN đưa vào rerank
  next_max: 5,           // tối đa số tin "Đọc tiếp"
  next_min_score: 0.05,  // điểm rerank tối thiểu để gợi ý đọc tiếp (đo 02/12: p90 0,12, p99 0,68)
  // next_min_cos, topic_cos, same_cos: theo model embed đang chọn (config/ai-providers.json → embed.<id>.params)
  topic_min_size: 3,     // chủ đề cần ít nhất 3 tin
  same_rerank: 0.85,     // và điểm rerank tối thiểu (thang xác suất; logit llama.cpp đổi bằng sigmoid, khớp FPT ở Pearson 0,895 trên 300 cặp)
  max_chars: 1200,       // cắt văn bản cho vừa 512 token
  ...ai.params,
};
for (const k of ["next_min_cos", "topic_cos", "same_cos"]) if (typeof P[k] !== "number") throw new Error(`embed "${ai.id.embed}" thiếu params.${k} trong config/ai-providers.json`);
const CACHE_DIR = path.join(ROOT, "data/semantic");
const CACHE = path.join(CACHE_DIR, "cache.json");
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 32);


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

// ---------- gọi model qua scripts/lib/ai.mjs, có cache tách theo nhà cung cấp + model ----------
const ROLE = ["embed", "rerank", "llm"];
let cache = {};
try { if (fs.existsSync(CACHE)) cache = JSON.parse(fs.readFileSync(CACHE, "utf8")); }
catch { fs.renameSync(CACHE, CACHE + ".hong"); console.error("cache.json hỏng: đã đổi tên thành cache.json.hong, dựng lại cache"); }
if (cache.v !== 2) cache = { v: 2, embed: {}, rerank: {}, llm: {} };   // khuôn cũ (một bảng chung cho mọi model): bỏ
for (const r of ROLE) cache[r][ai.ns[r]] ??= {};
const used = { embed: new Set(), rerank: new Set(), llm: new Set() };
// Ghi tạm rồi đổi tên: bị ngắt giữa chừng không làm hỏng cache cũ
const saveCache = () => { fs.mkdirSync(CACHE_DIR, { recursive: true }); fs.writeFileSync(CACHE + ".tmp", JSON.stringify(cache)); fs.renameSync(CACHE + ".tmp", CACHE); };
let llmFailed = false;   // có lời gọi LLM lỗi: không dọn cache tên chủ đề (đã trả tiền)
const size = () => ROLE.reduce((n, r) => n + Object.values(cache[r]).reduce((m, o) => m + Object.keys(o).length, 0), 0);
// Cuối lần chạy trọn vẹn: nhà cung cấp vừa dùng chỉ giữ mục đã dùng; nhà cung cấp/model không còn trong bản kê bị xoá hẳn.
// Lần chạy lỗi giữa chừng không tới đây (main ném lỗi trước); LLM lỗi thì giữ nguyên cache LLM.
function pruneCache() {
  const before = size();
  for (const r of ROLE) {
    const live = liveNamespaces(r);
    for (const ns of Object.keys(cache[r])) if (!live.has(ns)) delete cache[r][ns];
    if (r === "llm" && llmFailed) continue;
    cache[r][ai.ns[r]] = Object.fromEntries(Object.entries(cache[r][ai.ns[r]] || {}).filter(([h]) => used[r].has(h)));
  }
  saveCache();
  return before - size();
}
// "similarity" cho Đọc tiếp và gộp cùng chuyện, "clustering" cho chủ đề; khoá cache gồm cả prompt
async function embed(texts, prompt = "similarity") {
  const C = cache.embed[ai.ns.embed], key = (t) => sha(prompt + "|" + t);
  const need = [...new Set(texts.filter((t) => !C[key(t)]))];
  for (let i = 0; i < need.length; i += 16) {
    const batch = need.slice(i, i + 16);
    const V = await ai.embed(batch, { prompt });
    V.forEach((v, k) => { C[key(batch[k])] = v.map((x) => Math.round(x * 1e5) / 1e5); });
    saveCache();
  }
  return texts.map((t) => { const h = key(t); used.embed.add(h); return C[h]; });
}
// Điểm rerank luôn là xác suất 0..1 (ai.mjs đổi logit của llama.cpp bằng sigmoid)
async function rerank(query, docs) {
  const C = cache.rerank[ai.ns.rerank], k = sha(query + "\u0000" + docs.join("\u0001"));
  used.rerank.add(k);
  if (!C[k]) { C[k] = (await ai.rerank(query, docs)).map((x) => Math.round(x * 1e4) / 1e4); saveCache(); }
  return C[k];
}
async function chat(prompt) {
  const C = cache.llm[ai.ns.llm], k = sha(prompt);
  used.llm.add(k);
  if (!C[k]) {
    try { C[k] = await ai.chat(prompt); } catch (e) { llmFailed = true; console.error(`  đặt tên chủ đề lỗi, dùng tên dự phòng: ${e.message}`); throw e; }
    saveCache();
  }
  return C[k];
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
  if (DRY) { items.slice(0, 5).forEach((i) => console.log(`  ${i.id} ${i.name}: ${i.text.slice(0, 110)}…`)); console.log("--dry: không chạy model."); return; }

  const V = (await embed(items.map((i) => i.text))).map(norm);
  const idx = Object.fromEntries(items.map((it, k) => [it.id, k]));
  const cos = (a, b) => dot(V[idx[a]], V[idx[b]]);

  // Đọc tiếp: kNN cosine → rerank → giữ tối đa next_max, bỏ thẻ cùng thực thể (đã gộp ở lớp câu chuyện)
  const next = {}, pairs = [];
  for (const it of items) {
    const cand = items.filter((o) => o.id !== it.id && o.entity !== it.entity)
      .map((o) => ({ o, c: cos(it.id, o.id) })).sort((a, b) => b.c - a.c || a.o.id.localeCompare(b.o.id)).slice(0, P.candidates);
    const sc = await rerank(it.text, cand.map((x) => x.o.text));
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
  const VC = (await embed(items.map((i) => i.text), "clustering")).map(norm);
  const cosC = (a, b) => dot(VC[idx[a]], VC[idx[b]]);
  const groups = clusters(items.map((i) => i.id).sort(), cosC, P.topic_cos)
    .filter((g) => g.length >= P.topic_min_size && new Set(g.map((id) => items[idx[id]].entity)).size >= 2);
  const topics = [];
  for (const g of groups) {
    const members = g.map((id) => items[idx[id]]).sort((a, b) => a.days - b.days);
    const prompt = `Bạn đặt tên chủ đề cho một nhóm tin thị trường B2B ở Việt Nam. Dưới đây là tiêu đề các tin trong nhóm.\n${members.map((m) => `- ${m.name}: ${m.what}`).join("\n")}\n\nTrả về đúng một dòng JSON: {"name": "...", "why": "..."}.\n- name: tiếng Việt, 3–8 từ, nói chủ đề chung (ví dụ "AI agent làm thay việc tìm khách"), không dùng tên một công ty.\n- why: một câu ngắn (dưới 20 từ) nói các tin này chung điều gì, chỉ dựa trên tiêu đề ở trên, không thêm số liệu hay sự kiện mới.\nKhông dùng các cụm: ${vcfg.banned_phrases.join(", ")}. Không dùng dấu chấm than. Không bắt đầu bằng "Theo dõi" hay "Xu hướng" (trùng tên mục trong app).`;
    let name = "", why = "";
    try { const raw = await chat(prompt); const j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)); name = String(j.name || "").trim(); why = String(j.why || "").trim(); } catch { /* tên dự phòng ở dưới */ }
    const bad = [...voiceLint(name, vcfg), ...voiceLint(why, vcfg)];
    // Tên và câu tóm tắt không được mang số không có trong tiêu đề các tin (LLM không thêm dữ kiện)
    const titles = members.map((m) => `${m.name} ${m.what}`).join(" ");
    for (const n of `${name} ${why}`.match(/\d+(?:[.,]\d+)*/g) || []) if (!titles.includes(n)) bad.push(`số ${n} không có trong tiêu đề`);
    if (!name || bad.length) { name = `Tin quanh ${[...new Set(members.map((m) => m.name))].slice(0, 2).join(", ")}`; why = ""; }
    topics.push({ id: "c" + sha(g.join(",")).slice(0, 8), name, why, origin: name.startsWith("Tin quanh") ? "rule" : "llm", ids: members.map((m) => m.id),
      entities: [...new Set(members.map((m) => m.entity))].length, sources: [...new Set(members.flatMap((m) => m.src))].length, newest: Math.min(...members.map((m) => m.days)) });
  }
  topics.sort((a, b) => a.newest - b.newest || b.ids.length - a.ids.length || a.id.localeCompare(b.id));

  const pruned = pruneCache();   // trước khi đếm cache cho stats
  const rs = pairs.map((p) => p[3]).sort((a, b) => a - b), q = (f) => rs[Math.floor(f * (rs.length - 1))] ?? 0;
  const r3 = (x) => Math.round(x * 1000) / 1000;
  // Số đếm của lần chạy, cho sơ đồ dữ liệu ở trang quản trị (#qt-he-thong). Gọi API = lần chạy này; phần đã có trong cache không gọi lại.
  const stats = { at: new Date().toISOString(), calls: Object.values(ai.usage.by).reduce((a, b) => a + b, 0), tokens: ai.usage.tokens, by_endpoint: ai.usage.by,
    cache: { embed: Object.keys(cache.embed[ai.ns.embed]).length, rerank: Object.keys(cache.rerank[ai.ns.rerank]).length, llm: Object.keys(cache.llm[ai.ns.llm]).length },
    entities: new Set(items.map((i) => i.entity)).size, pairs: pairs.length,
    rerank: { p50: r3(q(0.5)), p90: r3(q(0.9)), p99: r3(q(0.99)), max: r3(q(1)) },
    next_cards: Object.values(next).filter((x) => x.length).length, next_links: Object.values(next).reduce((n, x) => n + x.length, 0),
    same_edges: sameEdges.length, clusters: groups.length };
  const SEM = { version: "sem@2026-12-03", provider: `embed: ${ai.label.embed} · rerank: ${ai.label.rerank} · tên chủ đề: ${ai.label.llm}`, providers: ai.id, models: M, params: P, n_items: items.length, stats, next, same: sameGroups, topics };
  const html = path.join(ROOT, "prototype/rightly.html");
  let s = fs.readFileSync(html, "utf8");
  const block = `/*RIGHTLY_SEM_START*/window.RIGHTLY_SEM = ${JSON.stringify(SEM)};/*RIGHTLY_SEM_END*/`;
  const re = /\/\*RIGHTLY_SEM_START\*\/[\s\S]*?\/\*RIGHTLY_SEM_END\*\//;
  s = re.test(s) ? s.replace(re, () => block) : s.replace("/*RIGHTLY_REG_END*/", () => `/*RIGHTLY_REG_END*/\n${block}`);
  fs.writeFileSync(html, s);

  console.log(`Nhà cung cấp: embed ${ai.id.embed} · rerank ${ai.id.rerank} · llm ${ai.id.llm}`);
  console.log(`Gọi model: ${JSON.stringify(ai.usage.by)} · ${ai.usage.tokens} token online · xoá ${pruned} mục cache không dùng nữa`);
  console.log(`Cache của nhà cung cấp đang chọn: ${Object.keys(cache.embed[ai.ns.embed]).length} vector, ${Object.keys(cache.rerank[ai.ns.rerank]).length} rerank, ${Object.keys(cache.llm[ai.ns.llm]).length} LLM`);
  console.log(`Điểm rerank ứng viên: p50 ${q(0.5)} · p90 ${q(0.9)} · p99 ${q(0.99)} · max ${q(1)}`);
  console.log(`Đọc tiếp: ${Object.values(next).filter((x) => x.length).length}/${items.length} thẻ có gợi ý, trung bình ${(Object.values(next).reduce((n, x) => n + x.length, 0) / items.length).toFixed(1)}`);
  console.log(`Cùng chuyện khác nguồn: ${sameGroups.length} nhóm${sameGroups.length ? " · " + sameGroups.map((g) => g.join("+")).join(", ") : ""}`);
  console.log(`Chủ đề: ${topics.length}`); topics.forEach((t) => console.log(`  ${t.id} “${t.name}” (${t.origin}) · ${t.ids.length} tin · ${t.entities} thực thể · ${t.ids.join(",")}`));
  console.log("Đã ghi RIGHTLY_SEM vào prototype/rightly.html");
}
main().catch((e) => { console.error(String(e.message || e)); process.exitCode = 1; }).finally(() => ai.stop());
