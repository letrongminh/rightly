#!/usr/bin/env node
// Một cửa chạy lấy dữ liệu cho mọi nguồn: tra id → script của nguồn đó rồi chạy, không tự gọi mạng.
//
// Dùng:
//   node scripts/fetch.mjs --source tender --dry      xem truy vấn, không gọi mạng
//   node scripts/fetch.mjs --source ads               chạy thật (script nguồn tự kiểm điều kiện của nó)
//
// Id lạ bị từ chối. Nguồn có bản khai thì in provider/connector đã khai trong config/sources/<id>.json;
// x chưa có bản khai nên chỉ in script sẽ chạy. Cờ --dry được chuyển nguyên cho script nguồn.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
// id nguồn → script lấy dữ liệu của nguồn đó (một chỗ duy nhất để tra)
const SCRIPTS = {
  tender: "tender-fetch.mjs",
  vnw: "vnw-fetch.mjs",
  ads: "ads-fetch.mjs",
  reddit: "reddit-fetch.mjs",
  g2: "g2-fetch.mjs",
  x: "x-apify-fetch.mjs",
};

function usage(msg){
  if (msg) console.error(msg);
  console.error("Dùng: node scripts/fetch.mjs --source <" + Object.keys(SCRIPTS).join("|") + "> [--dry]");
  process.exit(2);
}

function parseArgs(argv){
  const out = { source: null, dry: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry") out.dry = true;
    else if (a === "--source") {
      out.source = argv[++i] ?? null;
      if (!out.source) usage("Thiếu giá trị sau --source.");
    } else if (a.startsWith("--source=")) out.source = a.slice("--source=".length) || null;
    else usage(`Tham số lạ: ${a}`);
  }
  if (!out.source) usage("Thiếu --source.");
  return out;
}

function main(){
  const { source, dry } = parseArgs(process.argv.slice(2));
  const script = SCRIPTS[source];
  if (!script) usage(`Không có nguồn "${source}". Nguồn đã có: ${Object.keys(SCRIPTS).join(", ")}.`);
  const scriptPath = path.join(ROOT, "scripts", script);
  if (!fs.existsSync(scriptPath)) {
    console.error(`Nguồn "${source}" khai script ${script} nhưng không thấy file scripts/${script}.`);
    process.exit(2);
  }
  const cfgPath = path.join(ROOT, "config/sources", `${source}.json`);
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    const p = cfg.mapping?.provider || {};
    console.log(`Nguồn ${source} · provider ${p.kind ?? "?"} · ${p.ref ?? "?"} · script scripts/${script}${dry ? " · chạy khô --dry" : ""}`);
  } else {
    console.log(`Nguồn ${source} · chưa có bản khai config/sources/${source}.json · script scripts/${script}${dry ? " · chạy khô --dry" : ""}`);
  }
  const args = [scriptPath, ...(dry ? ["--dry"] : [])];
  const res = spawnSync(process.execPath, args, { cwd: ROOT, stdio: "inherit" });
  if (res.error) { console.error("Không chạy được script nguồn:", res.error.message); process.exit(1); }
  process.exit(res.status ?? 1);
}

main();
