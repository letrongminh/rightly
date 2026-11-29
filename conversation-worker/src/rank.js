// Xếp hàng đợi theo "cơ hội vào cuộc trò chuyện", không chỉ theo điểm tín hiệu.
import { hash, pkey } from "./util.js";
import { heatOf } from "./signals.js";

const GOOD = ["answered", "meeting", "deal"];
export function personaStats(state) {
  const o = {}, people = byPerson(state, null);
  for (const [hk, st] of Object.entries(state.outcomes || {})) { if (!st) continue; const p = people.find(x => x.hk === hk); if (!p) continue;
    const t = p.best.cls.persona || "other"; o[t] = o[t] || { n: 0, good: 0, wrong: 0 }; o[t].n++; if (GOOD.includes(st)) o[t].good++; if (st === "wrong") o[t].wrong++; }
  return o;
}
const personaW = (t, ps) => { const s = ps?.[t]; if (!s || s.n < 3) return 1; return Math.max(0.3, 0.7 + 0.9 * s.good / s.n - 0.5 * s.wrong / s.n); };

export function nodeScore(n, state, ps) {
  const c = n.cls, th = state.threads[n.thread];
  if (!c || !c.human || !c.relevant || c.promo || n.owner || ["competitor", "vendor_other"].includes(c.relation)) return 0;
  let intent = +c.intent || 0;
  // người "me too" dưới một bình luận có nhu cầu thừa hưởng một phần ý định
  if (n.isMetoo && n.parent && state.nodes[n.parent]?.cls) intent = Math.max(intent, (+state.nodes[n.parent].cls.intent || 0) - 1);
  if (!intent) return 0;
  const base = intent * (1 + (+c.authority || 0) / 3);
  const heat = heatOf(n.branchLatest || n.created).w;
  const open = n.unanswered ? 1.3 : n.replyCount <= 2 ? 1.1 : 1;
  const cluster = 1 + 0.1 * Math.min(5, n.metoo || 0);
  const rules = th?.rulesRisk === "high" ? 0.85 : 1;
  return +(base * heat * open * cluster * rules * personaW(c.persona, ps)).toFixed(2);
}

export function action(n, th) {
  const c = n.cls;
  if (th?.rulesRisk === "high") return "Chỉ trả lời giúp, không nhắc sản phẩm (cộng đồng cấm tự quảng cáo)";
  if (n.unanswered) return "Trả lời công khai ngay: câu hỏi chưa ai trả lời";
  if ((c.signals || []).includes("switching") || c.persona === "complainer") return "Trả lời công khai về đúng vấn đề họ gặp với công cụ hiện tại";
  if (n.metoo >= 2) return "Trả lời bình luận gốc: nhiều người cùng gặp vấn đề";
  return "Trả lời công khai; chỉ nhắn riêng khi họ phản hồi";
}

export function byPerson(state, ps = personaStats(state)) {
  const map = {};
  for (const n of Object.values(state.nodes)) { if (!n.cls) continue; const k = pkey(n);
    const p = map[k] = map[k] || { key: k, hk: hash(k), platform: n.platform, author: n.author, authorUrl: n.authorUrl, nodes: [], roles: new Set(), orgs: new Set(), best: null, score: 0 };
    p.nodes.push(n); if (n.cls.role) p.roles.add(n.cls.role); if (n.cls.org) p.orgs.add(n.cls.org);
    const s = ps === null ? (+n.cls.intent || 0) : nodeScore(n, state, ps); if (s > p.score || !p.best) { p.score = Math.max(p.score, s); p.best = s >= p.score ? n : p.best; } }
  return Object.values(map).map(p => { const rel = p.nodes.filter(n => n.cls.relevant && n.cls.human && !n.cls.promo).length; p.rel = rel; p.score = +(p.score * (1 + 0.15 * Math.min(3, Math.max(0, rel - 1)))).toFixed(2); return p; })
    .filter(p => p.best).sort((a, b) => b.score - a.score);
}

export function queue(state) {
  const ps = personaStats(state);
  return byPerson(state, ps).filter(p => p.score > 0).map((p, i) => { const n = p.best, c = n.cls, th = state.threads[n.thread], h = heatOf(n.branchLatest || n.created);
    return { rank: i + 1, score: p.score, platform: p.platform, community: th?.community || "", market: th?.market || "", handle: p.author, profile: p.authorUrl, role: [...p.roles].join("; "), org: [...p.orgs].join("; "), org_type: c.org_type || "",
      relation: c.relation, persona: c.persona, intent: c.intent, authority: c.authority, signals: (c.signals || []).join("|"), heat: h.t, branch_latest: n.branchLatest || n.created || "", unanswered: !!n.unanswered, me_too: n.metoo || 0,
      rules_risk: th?.rulesRisk || "", action: action(n, th), pain: c.pain || "", quote: c.quote || "", tool: c.tool || "", comment_url: n.url, thread_url: th?.url || "", thread_title: th?.title || "", angle: c.angle || "", outcome: state.outcomes[p.hk] || "", person_key: p.hk }; });
}
