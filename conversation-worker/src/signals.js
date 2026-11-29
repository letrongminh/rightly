// Tín hiệu tính bằng code (không cần LLM): người bán đội lốt, quảng cáo, "me too", câu hỏi chưa ai trả lời, độ nóng theo nhánh.
import { ageDays } from "./util.js";

// Ứng viên "đang bán / đang xây" — LLM sẽ quyết định là đối thủ hay chỉ là founder (có thể là khách).
export const SELLER_RE = /\b(i'?m|we'?re|i am|we are)\s+(building|launching|working on|creating|developing|making)\b|\b(we|i) (built|launched|made)\b|\bmy (startup|saas|tool|platform|app|agency)\b|\bour (product|tool|platform|startup|agency|service)\b|đang (xây|làm|phát triển) (một )?(nền tảng|sản phẩm|tool|app|công cụ)|bên mình (có|cung cấp|đang làm)|開発しています|作っています|リリースしました/i;
export const PROMO_RE = /(check out|sign up|our (product|tool|platform)|dm me|discount|link in bio|book a demo|free trial|inbox|ib mình|liên hệ zalo|zalo:|whatsapp|お問い合わせ|無料相談)/i;
export const METOO_RE = /^\s*(\+1|same|same here|me too|this\b|following|also (looking|interested)|us too|seconding|subscribed|interested|mình cũng|em cũng|bên mình cũng|cùng câu hỏi|同じく|私も|気になります)/i;
export const ASK_RE = /\?|\b(any ?one (recommend|use|know|tried)|looking for|what do you (use|recommend)|how do you|is there (a|any)|which (tool|one|service)|alternatives? (to|for)|recommendations?)\b|có ai|ai biết|nên dùng|đang tìm|xin review|おすすめ|教えて|どうして(ます|る)/i;

export const linkCount = t => (String(t).match(/https?:\/\//g) || []).length;
export const looksPromo = n => !!(n.owner || linkCount(n.text) >= 2 || PROMO_RE.test(n.text));
export const looksSeller = n => SELLER_RE.test(n.text);

// Tính cấu trúc cho cả luồng: con, me-too, chưa trả lời, độ nóng theo nhánh.
export function structure(thread, nodes) {
  const L = thread.nodes.map(id => nodes[id]).filter(Boolean);
  const kids = new Map(); L.forEach(n => kids.set(n.id, []));
  const root = L.find(n => n.depth === 0) || L[0];
  for (const n of L) { if (n.parent && !kids.has(n.parent)) n.parent = root && root.id !== n.id ? root.id : null; if (n.parent) kids.get(n.parent)?.push(n.id); }
  const latest = new Map();
  const walk = id => { const n = nodes[id]; let m = Date.parse(n.created) || 0; for (const k of kids.get(id) || []) m = Math.max(m, walk(k)); latest.set(id, m); return m; };
  L.filter(n => !n.parent).forEach(n => walk(n.id));
  const since48 = Date.now() - 2 * 864e5;
  for (const n of L) {
    const ch = (kids.get(n.id) || []).map(k => nodes[k]);
    n.replyCount = ch.length;
    n.metoo = ch.filter(c => c.text.length < 140 && METOO_RE.test(c.text)).length;
    n.isMetoo = n.text.length < 140 && METOO_RE.test(n.text);
    n.isAsk = ASK_RE.test(n.text);
    n.unanswered = n.isAsk && !ch.some(c => c.author !== n.author && !c.isMetooOnly && c.text.length >= 40);
    n.branchLatest = latest.get(n.id) ? new Date(latest.get(n.id)).toISOString() : n.created;
    n.branchVelocity = 0;
    n.isOP = !!root && n.author === root.author;
  }
  // tốc độ: số trả lời trong 48h của cả nhánh
  const vel = id => (kids.get(id) || []).reduce((s, k) => s + (Date.parse(nodes[k].created) > since48 ? 1 : 0) + vel(k), 0);
  for (const n of L) n.branchVelocity = vel(n.id);
  thread.latest = root ? root.branchLatest : thread.created;
  thread.humanCount = L.length;
}

export function heatOf(iso) {
  const a = ageDays(iso);
  if (a <= 2) return { w: 1.25, t: "Nóng" }; if (a <= 7) return { w: 1.1, t: "Ấm" }; if (a <= 30) return { w: 0.85, t: "Nguội dần" }; if (a <= 90) return { w: 0.6, t: "Cũ" };
  return a === Infinity ? { w: 0.8, t: "Không rõ" } : { w: 0.35, t: "Rất cũ" };
}
export const RULE_RISK_RE = /(self[- ]?promo|promotion|vendor|spam|advertis|selling|solicit|no links|affiliate|marketing|tự quảng cáo|宣伝)/i;

// Kiểm tra câu trả lời lặp khuôn: Jaccard trên trigram ký tự.
const grams = s => { const t = String(s).toLowerCase().replace(/\s+/g, " "); const g = new Set(); for (let i = 0; i < t.length - 2; i++) g.add(t.slice(i, i + 3)); return g; };
export function similarity(a, b) { const A = grams(a), B = grams(b); let k = 0; A.forEach(x => { if (B.has(x)) k++; }); return k / Math.max(1, A.size + B.size - k); }
