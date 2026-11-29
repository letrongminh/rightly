// Điều phối một lần chạy: tìm điểm vào → lọc nhanh → bung sâu top luồng → quét lại luồng cũ → cấu trúc → chấm → xếp hàng đợi.
import { openStore } from "./store.js";
import { makeLLM } from "./llm.js";
import { triage, classifyNodes } from "./classify.js";
import { structure, RULE_RISK_RE } from "./signals.js";
import { queue } from "./rank.js";
import { writeOutputs } from "./export.js";
import { hash, pkey, nowISO, ageDays, pool } from "./util.js";
import * as hn from "./platforms/hn.js";
import * as youtube from "./platforms/youtube.js";
import * as reddit from "./platforms/reddit.js";
import * as x from "./platforms/x.js";

export const PLATFORMS = { hn, youtube, reddit, x };
const DEF_LIMITS = { seedsPerQuery: 10, expandTopShare: 0.2, minExpand: 5, maxExpandPerRun: 40, maxNodesPerThread: 500, maxClassifyPerRun: 1500, sinceDays: 30 };

export async function run(cfg, { dataDir = "data", outDir = "out", log = console.log } = {}) {
  const store = openStore(dataDir, cfg.project), S = store.state, limits = { ...DEF_LIMITS, ...(cfg.limits || {}) };
  const llm = makeLLM(cfg.llm, log), quota = {}, t0 = Date.now(), stats = { seeds: 0, expanded: 0, rechecked: 0, newNodes: 0, classified: 0, errors: 0 };
  const ctxFor = (p) => ({ pc: cfg.platforms[p], limits, log, quota, store });

  // 1. Tìm điểm vào (rẻ, rộng)
  const fresh = [];
  for (const [p, mod] of Object.entries(PLATFORMS)) {
    const pc = cfg.platforms?.[p]; if (!mod.enabled(pc)) { if (pc?.enabled) log(`[${p}] bỏ qua: thiếu key trong biến môi trường`); continue; }
    for (const q of pc.queries || []) {
      try { const ss = await mod.seeds(q, ctxFor(p)); let n = 0;
        for (const s of ss) { if (S.threads[s.key] || S.seeds[s.key]) continue; if (S.removed.includes(hash(`${s.platform}:${s.author}`))) continue; S.seeds[s.key] = { ...s, foundAt: nowISO() }; fresh.push(S.seeds[s.key]); n++; }
        log(`[${p}] "${q.q}": ${ss.length} điểm vào, ${n} mới`); }
      catch (e) { stats.errors++; log(`[${p}] lỗi truy vấn "${q.q}": ${e.message}`); if (e.blocked) { log(`[${p}] bị chặn/hết hạn mức, dừng nền tảng này trong lần chạy`); break; } }
    }
  }
  stats.seeds = fresh.length;

  // 2. Lọc nhanh bằng LLM, chỉ bung sâu top luồng
  if (fresh.length) { log(`Lọc nhanh ${fresh.length} luồng…`); await triage(fresh, cfg, llm, log); }
  const pending = Object.values(S.seeds).filter(s => !S.threads[s.key] && !s.skipped && s.triage);
  const prio = s => { const rec = ageDays(s.created) <= 7 ? 1.2 : ageDays(s.created) <= 30 ? 1 : 0.7; return (s.triage.demand + (s.hits?.length ? 0.5 : 0)) * Math.log2(2 + (s.numComments || 0) + (s.quotes || 0)) * rec; };
  const eligible = pending.filter(s => s.triage.demand >= 1 && !["competitor", "vendor_other"].includes(s.triage.relation)).sort((a, b) => prio(b) - prio(a));
  const nExpand = Math.min(limits.maxExpandPerRun, eligible.length, Math.max(limits.minExpand, Math.ceil(pending.length * limits.expandTopShare)));
  pending.filter(s => s.triage.demand < 1 || ["competitor", "vendor_other"].includes(s.triage.relation)).forEach(s => s.skipped = s.triage.relation !== "unknown" && s.triage.demand >= 1 ? `relation:${s.triage.relation}` : "demand<1");
  const toExpand = eligible.slice(0, nExpand);
  log(`Bung sâu ${toExpand.length}/${pending.length} luồng chờ (${Math.round(limits.expandTopShare * 100)}% tốt nhất, tối thiểu ${limits.minExpand})`);

  const ingest = (seed, res, isRefresh) => {
    const tid = seed.key, th = S.threads[tid] || { id: tid, platform: seed.platform, market: seed.market, query: seed.query, url: res.thread.url, title: res.thread.title, created: res.thread.created, community: res.thread.community, sub: seed.sub, nodes: [], discoveredAt: nowISO(), checks: [], seedId: seed.id, channelId: seed.channelId };
    let added = 0;
    for (const n of res.nodes) {
      if (S.nodes[n.id] || S.removed.includes(hash(`${seed.platform}:${n.author}`))) continue;
      S.nodes[n.id] = { ...n, thread: tid, platform: seed.platform, firstSeen: nowISO(), newOnRecheck: !!isRefresh }; th.nodes.push(n.id); added++;
    }
    S.threads[tid] = th; stats.newNodes += added; return added;
  };
  await pool(toExpand, 2, async s => {
    try { const res = await PLATFORMS[s.platform].expand(s, ctxFor(s.platform)); const n = ingest(s, res, false); stats.expanded++; log(`  [${s.platform}] ${s.title.slice(0, 60)}… → ${n} bình luận`); }
    catch (e) { stats.errors++; s.error = e.message; log(`  [${s.platform}] lỗi bung ${s.key}: ${e.message}`); }
  });

  // 3. Luật cộng đồng (Reddit) — đọc một lần mỗi subreddit, làm mới sau 30 ngày
  for (const th of Object.values(S.threads).filter(t => t.platform === "reddit" && t.sub)) {
    const r = S.rules[th.sub];
    if ((!r || ageDays(r.at) > 30) && reddit.enabled(cfg.platforms.reddit)) {
      try { const rules = await reddit.rules(th.sub, ctxFor("reddit")); S.rules[th.sub] = { at: nowISO(), rules, risk: rules.some(x => RULE_RISK_RE.test(x)) ? "high" : "low" }; }
      catch (e) { log(`  không đọc được luật r/${th.sub}: ${e.message}`); }
    }
    if (S.rules[th.sub]) { th.rulesRisk = S.rules[th.sub].risk; th.rules = S.rules[th.sub].rules.map(x => x.split(":")[0]); }
  }

  // 4. Quét lại luồng đã bung theo lịch (vd 6h, 24h, 72h) — chỉ thêm bình luận mới
  const hours = cfg.recheckHours || [6, 24, 72];
  const due = Object.values(S.threads).filter(th => { const age = (Date.now() - Date.parse(th.discoveredAt)) / 36e5; const k = th.checks.length; return k < hours.length && age >= hours[k] && PLATFORMS[th.platform].enabled(cfg.platforms[th.platform]); });
  if (due.length) log(`Quét lại ${due.length} luồng đến hạn…`);
  await pool(due, 2, async th => {
    const seed = S.seeds[th.id] || { key: th.id, platform: th.platform, id: th.seedId, sub: th.sub, channelId: th.channelId, title: th.title, url: th.url, market: th.market, query: th.query };
    try { const res = await PLATFORMS[th.platform].refresh(seed, ctxFor(th.platform)); const n = ingest(seed, res, true); th.checks.push({ at: nowISO(), added: n }); stats.rechecked++; if (n) log(`  ${th.title.slice(0, 50)}… +${n} bình luận mới`); }
    catch (e) { stats.errors++; th.checks.push({ at: nowISO(), error: e.message }); }
  });

  // 5. Cấu trúc luồng + chấm bình luận mới
  Object.values(S.threads).forEach(th => structure(th, S.nodes));
  const todo = Object.values(S.nodes).filter(n => !n.cls && !n.isMetoo && (n.text || "").length >= 12).slice(0, limits.maxClassifyPerRun);
  Object.values(S.nodes).filter(n => !n.cls && (n.isMetoo || (n.text || "").length < 12)).forEach(n => n.cls = { human: true, relevant: n.isMetoo, intent: 0, authority: 0, persona: "other", relation: "unknown", signals: n.isMetoo ? ["me_too"] : [], auto: true });
  if (todo.length) { log(`Chấm ${todo.length} bình luận…`); await classifyNodes(todo, store, cfg, llm, log); stats.classified = todo.length; }
  // me-too thừa hưởng nỗi đau của bình luận cha để hiện được trong hàng đợi
  Object.values(S.nodes).filter(n => n.cls?.auto && n.isMetoo && n.parent && S.nodes[n.parent]?.cls).forEach(n => { const pc = S.nodes[n.parent].cls; Object.assign(n.cls, { pain: pc.pain, quote: n.text.slice(0, 80), persona: "asker", angle: "Trả lời bình luận gốc, nhắc rằng nhiều người cùng gặp", h: pc.h, relation: pc.relation === "buyer" ? "buyer" : "unknown" }); });

  // 6. Xếp hàng đợi, ghi kết quả
  const Q = queue(S);
  S.runs.push({ at: nowISO(), ms: Date.now() - t0, ...stats, quota, tokens: llm.usage, queue: Q.length });
  store.save();
  const files = writeOutputs(cfg, S, Q, outDir);
  log(`Xong: ${stats.expanded} luồng mới, ${stats.rechecked} luồng quét lại, ${stats.newNodes} bình luận mới, hàng đợi ${Q.length} người. Token LLM ${llm.usage.in}/${llm.usage.out}. Quota: ${JSON.stringify(quota)}`);
  log(`Kết quả: ${files.join(", ")}`);
  return { stats, queue: Q, files };
}

export function forget(cfg, key, { dataDir = "data" } = {}) {
  const store = openStore(dataDir, cfg.project), S = store.state; let n = 0;
  for (const nd of Object.values(S.nodes)) if (pkey(nd) === key) { delete S.nodes[nd.id]; const th = S.threads[nd.thread]; if (th) th.nodes = th.nodes.filter(i => i !== nd.id); n++; }
  const hk = hash(key); if (!S.removed.includes(hk)) S.removed.push(hk); delete S.outcomes[hk]; store.save(); return n;
}
