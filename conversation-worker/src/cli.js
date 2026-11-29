#!/usr/bin/env node
// Demand Ledger – worker lớp hội thoại. Chạy `node src/cli.js help`.
import fs from "node:fs";
import { run, forget } from "./pipeline.js";
import { openStore } from "./store.js";
import { mergeV3 } from "./export.js";
import { similarity } from "./signals.js";
import * as reddit from "./platforms/reddit.js";
import { sleep } from "./util.js";

const args = process.argv.slice(2), cmd = args[0] || "help";
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const cfgPath = opt("config", "config.json");
const loadCfg = () => { if (!fs.existsSync(cfgPath)) { console.error(`Không thấy ${cfgPath}. Copy config.example.json thành config.json rồi sửa.`); process.exit(1); } return JSON.parse(fs.readFileSync(cfgPath, "utf8")); };
const dataDir = opt("data", "data"), outDir = opt("out", "out");

const HELP = `Lệnh:
  run                         Chạy một lần: tìm → lọc → bung cây → quét lại → chấm → hàng đợi
  watch [--every 60]          Chạy lặp mỗi N phút
  outcome <person_key> <status>   Ghi kết quả: replied_thread | dm | answered | meeting | deal | wrong
  forget <platform:handle>    Xoá mọi dữ liệu của một người, chỉ giữ mã băm để không thu lại
  track-reply <reddit_comment_id> [--text "..."]   Lưu câu trả lời đã đăng để kiểm tra còn sống và độ lặp khuôn
  survival                    Kiểm tra các câu trả lời Reddit đã đăng ≥24h còn sống hay bị xoá
  check-reply "<văn bản>"     Cảnh báo nếu câu trả lời giống các câu đã gửi
  merge-v3 --into <project.json> [--save <file>]   Gộp lớp hội thoại vào file dự án Demand Ledger v3
Tuỳ chọn chung: --config config.json --data data --out out`;

const main = async () => {
  if (cmd === "run") await run(loadCfg(), { dataDir, outDir });
  else if (cmd === "watch") { const every = +opt("every", loadCfg().watchIntervalMinutes || 60); for (;;) { try { await run(loadCfg(), { dataDir, outDir }); } catch (e) { console.error("Lỗi lần chạy:", e.message); } console.log(`Chờ ${every} phút…`); await sleep(every * 60000); } }
  else if (cmd === "outcome") { const cfg = loadCfg(), s = openStore(dataDir, cfg.project); s.state.outcomes[args[1]] = args[2] || ""; s.save(); console.log("Đã ghi."); }
  else if (cmd === "forget") { console.log(`Đã xoá ${forget(loadCfg(), args[1], { dataDir })} bình luận.`); }
  else if (cmd === "track-reply") { const cfg = loadCfg(), s = openStore(dataDir, cfg.project); s.state.replies[args[1]] = { at: new Date().toISOString(), text: opt("text", ""), status: "pending" }; s.save(); console.log("Đã lưu."); }
  else if (cmd === "survival") {
    const cfg = loadCfg(), s = openStore(dataDir, cfg.project), ctx = { pc: cfg.platforms.reddit, log: console.log };
    if (!reddit.enabled(cfg.platforms.reddit)) { console.error("Cần bật Reddit và đặt REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET."); process.exit(1); }
    const ids = Object.entries(s.state.replies).filter(([, r]) => (Date.now() - Date.parse(r.at)) / 36e5 >= 24).map(([id]) => id);
    const res = await reddit.survival(ids, ctx); let alive = 0;
    for (const [id, st] of Object.entries(res)) { const k = id.replace(/^t1_/, ""); const r = s.state.replies[k] || s.state.replies[id]; if (r) { r.status = st; r.checkedAt = new Date().toISOString(); } if (st === "alive") alive++; }
    s.save(); console.log(`Còn sống ${alive}/${Object.keys(res).length} câu trả lời (≥24h).`);
  }
  else if (cmd === "check-reply") {
    const cfg = loadCfg(), s = openStore(dataDir, cfg.project), txt = args[1] || "";
    const prev = Object.values(s.state.replies).map(r => r.text).filter(Boolean);
    const top = prev.map(p => ({ p, sim: similarity(txt, p) })).sort((a, b) => b.sim - a.sim)[0];
    const q = prev.slice(-10).filter(p => /\?\s*$/.test(p)).length;
    console.log(top && top.sim > 0.45 ? `CẢNH BÁO: giống ${Math.round(top.sim * 100)}% một câu đã gửi: "${top.p.slice(0, 100)}…"` : "Không trùng khuôn với các câu đã gửi.");
    if (/\?\s*$/.test(txt) && q >= 6) console.log(`CẢNH BÁO: ${q}/10 câu gần nhất đều kết thúc bằng câu hỏi. Thử kết thúc bằng một gợi ý cụ thể.`);
  }
  else if (cmd === "merge-v3") { const cfg = loadCfg(), s = openStore(dataDir, cfg.project), into = opt("into"); if (!into) { console.error("Cần --into <project.json>"); process.exit(1); }
    console.log("Đã ghi", mergeV3(into, s.state, opt("save", into.replace(/\.json$/, "") + ".with-conv.json"))); }
  else console.log(HELP);
};
main().catch(e => { console.error(e.message); process.exit(1); });
