// Hai lượt LLM: (1) lọc nhanh các luồng gốc để chỉ bung sâu luồng đáng giá; (2) chấm từng bình luận kèm ngữ cảnh.
import { clip, pool } from "./util.js";
import { looksPromo, looksSeller } from "./signals.js";

const TRIAGE_SYS = `Bạn lọc nhanh các luồng thảo luận để quyết định luồng nào đáng bung toàn bộ bình luận, cho một người bán sản phẩm (mô tả bên dưới).
Với mỗi luồng trả: i; demand 0–3 (0 không liên quan; 1 chủ đề gần; 2 có người mô tả vấn đề cụ thể mà sản phẩm giải quyết; 3 có người đang tìm/so sánh/than phiền về giải pháp, có tiền hoặc gấp);
relation của người đăng: buyer (có thể là khách) | competitor (đang bán thứ tương tự sản phẩm) | vendor_other (quảng cáo thứ khác) | peer | unknown. Lưu ý: founder đang xây sản phẩm KHÁC và đi hỏi cách giải quyết vấn đề của họ vẫn là buyer nếu vấn đề đó khớp sản phẩm.
reason ≤15 từ tiếng Việt. Chỉ trả JSON {"items":[{"i":0,"demand":2,"relation":"buyer","reason":"..."}]}`;

const NODE_SYS = `Bạn đọc từng bình luận trong một luồng công khai, kèm ngữ cảnh (bài gốc, chuỗi bình luận cha), để tìm người nên nói chuyện cho một người bán sản phẩm (mô tả bên dưới).
Mỗi node trả về:
i; human (false nếu bot, spam, trả lời tự động, khen chung chung); promo (tự quảng cáo/chào hàng/affiliate);
relevant (nói về vấn đề mà sản phẩm giải quyết, kể cả gián tiếp);
relation: buyer | competitor (đang bán thứ tương tự sản phẩm, kể cả giả vờ hỏi) | vendor_other | peer | unknown. Founder đang xây sản phẩm khác nhưng gặp đúng vấn đề này là buyer;
persona: asker | complainer | recommender | connector | practitioner | vendor | other;
signals: mảng con của ["ask","complaint","switching","budget","workaround","comparison","me_too","deadline"];
role, org: chỉ khi TỰ NÊU trong văn bản hoặc role_hint (≤8 từ), không đoán; org_type: bank|insurer|bpo|fintech|enterprise|smb|agency|vendor|individual|unknown;
intent 0–3 (0 không; 1 quan tâm chung; 2 mô tả vấn đề cụ thể/đang so sánh/đồng tình với người có vấn đề; 3 đang tìm mua, có ngân sách/deadline, đang thay vendor);
authority 0–3 (0 không rõ; 1 người dùng cuối; 2 trưởng nhóm/người ảnh hưởng; 3 người quyết định/chủ doanh nghiệp);
pain ≤25 từ tiếng Việt; tool: công cụ/vendor họ đang dùng; quote ≤15 từ nguyên văn;
angle: góc trả lời bám đúng một chi tiết riêng trong bình luận của họ, giúp trước, không chào hàng, không mặc định kết thúc bằng câu hỏi (≤20 từ tiếng Việt);
h: id giả thuyết khớp nhất hoặc "".
Không suy đoán danh tính thật. Chỉ trả JSON {"items":[...]}`;

const brief = cfg => `Sản phẩm: ${cfg.offer}\nKhách mục tiêu: ${cfg.target}\nĐối thủ / cách làm thay thế: ${(cfg.competitors || []).join(", ")}\nGiả thuyết:\n${(cfg.hypotheses || []).map(h => `${h.id}: ${h.statement}`).join("\n") || "(không có)"}`;

export async function triage(seeds, cfg, llm, log) {
  const chunks = []; for (let i = 0; i < seeds.length; i += 30) chunks.push(seeds.slice(i, i + 30));
  await pool(chunks, cfg.llm.concurrency || 3, async ch => {
    const user = brief(cfg) + "\n\nLuồng:\n" + ch.map((s, i) => JSON.stringify({ i, platform: s.platform, title: s.title, text: clip(s.text, 300), comments: s.numComments, matched_comments: (s.hits || []).slice(0, 3).map(h => clip(h.text, 200)) })).join("\n");
    try { const out = await llm.callJSON(TRIAGE_SYS, user, 3000); for (const o of out.items || []) if (ch[o.i]) ch[o.i].triage = { demand: +o.demand || 0, relation: o.relation || "unknown", reason: o.reason || "" }; }
    catch (e) { log(`  lỗi lọc luồng: ${e.message}`); }
    ch.forEach(s => { if (!s.triage) s.triage = { demand: looksSeller({ text: s.text }) ? 0 : 1, relation: "unknown", reason: "lọc dự phòng" }; });
  });
}

export async function classifyNodes(todo, store, cfg, llm, log) {
  const { threads, nodes } = store.state;
  const byT = {}; todo.forEach(n => (byT[n.thread] = byT[n.thread] || []).push(n));
  const chunks = []; Object.entries(byT).forEach(([t, L]) => { for (let i = 0; i < L.length; i += 20) chunks.push([t, L.slice(i, i + 20)]); });
  let ok = 0;
  await pool(chunks, cfg.llm.concurrency || 3, async ([tid, L]) => {
    const th = threads[tid], root = nodes[th.nodes[0]];
    const chain = n => { const out = []; let p = n.parent ? nodes[n.parent] : null; while (p && out.length < 3) { out.unshift(`${p.author === root?.author ? "[OP] " : ""}${clip(p.text, 220)}`); p = p.parent ? nodes[p.parent] : null; } return out; };
    const user = brief(cfg) + `\n\nLuồng (${th.platform}, ${th.community || ""}, ${th.market}): ${th.title}\nBài gốc: ${clip(root?.text, 500)}\n` + (th.rulesRisk === "high" ? "Lưu ý: cộng đồng cấm tự quảng cáo.\n" : "") + "\nBình luận:\n" +
      L.map((n, i) => JSON.stringify({ i, is_op: n.isOP, depth: n.depth, quote_post: !!n.quote, ancestors: chain(n), replies: n.replyCount, me_too_under: n.metoo, owner: !!n.owner, role_hint: n.roleHint || "", text: clip(n.text, 700) })).join("\n");
    try { const out = await llm.callJSON(NODE_SYS, user, 6000); for (const o of out.items || []) { const n = L[o.i]; if (n) n.cls = o; } ok++; }
    catch (e) { log(`  lỗi chấm lô bình luận: ${e.message}`); }
    L.forEach(n => { if (!n.cls) n.cls = { human: false, relevant: false, intent: 0, authority: 0, persona: "other", relation: "unknown", signals: [], failed: true };
      // kết hợp heuristic: chủ kênh, nhiều link, cụm chào hàng
      n.cls.promo = !!(n.cls.promo || looksPromo(n)); n.cls.sellerHint = looksSeller(n); });
    log(`  đã chấm ${ok}/${chunks.length} lô`);
  });
}
