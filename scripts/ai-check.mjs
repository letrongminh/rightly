#!/usr/bin/env node
// ai-check.mjs — thử nhanh nhà cung cấp embed và rerank đang chọn (tại chỗ hay online), rồi dừng.
//
//   node scripts/ai-check.mjs                                  # mặc định ở config/ai-providers.json (llama.cpp tại chỗ)
//   node scripts/ai-check.mjs --embed=fpt-e5 --rerank=fpt-bge  # online qua FPT AI (cần key, tốn vài trăm token)
//   node scripts/ai-check.mjs --watchdog                       # thêm: giết sidecar embed giữa chừng, kiểm nó tự sống lại
import { createAI, aiChoice } from "./lib/ai.mjs";

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const t = () => performance.now();
const docs = [
  "Công ty tuyển gấp nhân viên kinh doanh phần mềm B2B tại Hà Nội",
  "Doanh nghiệp logistics cần giải pháp tự động hoá chứng từ bằng AI",
  "Startup Việt gọi vốn vòng Series A để mở rộng nền tảng bán hàng",
  "Giá cà phê tăng mạnh do thời tiết ở Tây Nguyên",
];
const query = "doanh nghiệp đang tìm công cụ AI xử lý giấy tờ";

const ai = createAI(aiChoice());
console.log(`embed: ${ai.label.embed} · rerank: ${ai.label.rerank}`);
try {
  let t1 = t();
  const q = (await ai.embed([query], { prompt: "search_query" }))[0];
  const D = await ai.embed(docs.map((text) => ({ title: "none", text })), { prompt: "document" });
  console.log(`Nhúng ${docs.length + 1} câu: ${(t() - t1).toFixed(0)} ms (gồm khởi động sidecar nếu có) · ${q.length} chiều`);
  const cos = D.map((d) => dot(q, d) / Math.sqrt(dot(q, q) * dot(d, d)));
  t1 = t();
  const R = await ai.rerank(query, docs);
  console.log(`Rerank ${docs.length} câu: ${(t() - t1).toFixed(0)} ms`);
  docs.forEach((d, i) => console.log(`  doc${i}: cosine ${cos[i].toFixed(3)} · rerank ${R[i].toFixed(3)} · ${d.slice(0, 48)}`));
  const best = (a) => a.indexOf(Math.max(...a));
  console.log(`Khớp nhất: cosine → doc${best(cos)}, rerank → doc${best(R)} (đúng là doc1)`);
  if (best(cos) !== 1 || best(R) !== 1) process.exitCode = 1;
  if (process.argv.includes("--watchdog")) {
    const car = (await import("./lib/sidecar.mjs")) && ai._sidecars?.();
    const sc = car && (await car);
    if (!sc?.cars?.embed) console.log("--watchdog: embed không chạy tại chỗ, bỏ qua");
    else {
      const old = sc.cars.embed.proc.pid; sc.cars.embed.proc.kill("SIGKILL");
      console.log(`Giết sidecar embed (pid ${old}); gọi lại ngay…`);
      const t2 = t(); const again = await ai.embed(["kiểm tra watchdog"]);
      console.log(`Watchdog: embed sống lại (pid ${sc.cars.embed.proc.pid}), trả ${again[0].length} chiều sau ${((t() - t2) / 1000).toFixed(1)} giây`);
    }
  }
  console.log(`Gọi: ${JSON.stringify(ai.usage.by)} · ${ai.usage.tokens} token online`);
} finally {
  await ai.stop();
  console.log("Đã dừng.");
}
