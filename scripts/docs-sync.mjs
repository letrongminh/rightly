#!/usr/bin/env node
// docs-sync — sinh cột "Trạng thái" trong PRD từ sổ YEU-CAU.md, và kiểm tính toàn vẹn tài liệu.
//
// Dùng:
//   node scripts/docs-sync.mjs           ghi cột trạng thái vào PRD
//   node scripts/docs-sync.mjs --check   chỉ kiểm, không ghi (mã thoát 1 nếu lỗi)
//
// Nguồn sự thật:
//   - Nội dung yêu cầu  → PRD.md / PRD-PIPELINE.md §7
//   - Trạng thái        → YEU-CAU.md (cột "Trạng thái")
// Script này là cầu nối một chiều: sổ → PRD.

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHECK = process.argv.includes("--check");

const REGISTER = "YEU-CAU.md";
const PRDS = [
  { file: "PRD.md", prefix: "RAD", start: 1 },
  { file: "PRD-PIPELINE.md", prefix: "PIP", start: 1 },
];
const STATUS = new Set(["chưa có", "một phần", "đã có", "đã kiểm", "hoãn", "bỏ"]);
const NORMATIVE = [
  "PRD.md", "PRD-PIPELINE.md", "KIEN-TRUC-NEN-TANG.md", "KIEN-TRUC-PIPELINE.md",
  "KIEN-TRUC-RADAR.md", "BRAND-FOUNDATION.md", "YEU-CAU.md", "README.md",
];

const errs = [];
const warn = [];
const fail = (m) => errs.push(m);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

/** tách ô markdown, tôn trọng escape \| */
const cells = (row) => row.replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((s) => s.trim());
const isReqRow = (line, prefix) => new RegExp(`^\\|\\s*${prefix}-\\d{3}\\s*\\|`).test(line);

// ---------- 1. đọc sổ ----------
function parseRegister() {
  const lines = read(REGISTER).split("\n");
  const reg = new Map();
  let inTable = false;
  for (const line of lines) {
    if (/^\|\s*ID\s*\|\s*Tên\s*\|/.test(line)) { inTable = true; continue; }
    if (!inTable) continue;
    if (!line.startsWith("|")) { if (reg.size) break; continue; }
    const c = cells(line);
    if (!c[0] || c[0] === "ID" || /^-+$/.test(c[0])) continue;
    const [id, , prd, , , status = "", evidence = ""] = c;
    if (!/^(RAD|PIP)-\d{3}$/.test(id)) continue;
    reg.set(id, { prd, status: status.trim(), evidence: evidence.trim(), line });
  }
  return reg;
}

// ---------- 2. đọc yêu cầu trong PRD ----------
function scanPrd(file, prefix) {
  const lines = read(file).split("\n");
  let inSection = false;
  const ids = [];
  for (const line of lines) {
    if (/^## 7\.\s/.test(line)) { inSection = true; continue; }
    if (inSection && /^## /.test(line)) break;
    if (inSection && isReqRow(line, prefix)) ids.push(cells(line)[0]);
  }
  return ids;
}

// ---------- 3. ghi cột trạng thái ----------
function syncPrd(file, prefix, reg) {
  const src = read(file).split("\n");
  const out = [];
  let inSection = false, tableHasStatus = false, changed = 0;

  for (let i = 0; i < src.length; i++) {
    const line = src[i];

    if (/^## 7\.\s/.test(line)) inSection = true;
    else if (inSection && /^## /.test(line)) inSection = false;

    if (inSection && /^\|\s*ID\s*\|\s*Yêu cầu\s*\|\s*Ưu tiên/.test(line)) {
      tableHasStatus = /\|\s*Trạng thái\s*\|/.test(line);
      if (!tableHasStatus) {
        // header "… | Ưu tiên |" → "… | Ưu tiên | Trạng thái |"
        out.push(line.trimEnd().replace(/\|$/, "| Trạng thái |"));
        // separator "|---|---|---|" → "|---|---|---|---|"
        out.push(src[i + 1].trimEnd().replace(/---\|$/, "---|---|"));
        i++; // bỏ separator gốc
        changed++;
        continue;
      }
    }

    if (inSection && isReqRow(line, prefix)) {
      const c = cells(line);
      const id = c[0];
      const r = reg.get(id);
      const status = r ? r.status : "chưa có";
      if (!r) fail(`${file}: ${id} không có trong ${REGISTER}`);
      else if (!STATUS.has(status)) fail(`${file}: ${id} có trạng thái lạ "${status}" (hợp lệ: ${[...STATUS].join(", ")})`);
      const rebuilt = `| ${id} | ${c[1]} | ${tableHasStatus ? c[2] : c[2]} | ${status} |`;
      if (rebuilt !== line) changed++;
      out.push(rebuilt);
      continue;
    }

    out.push(line);
  }
  if (!CHECK && changed) write(file, out.join("\n"));
  return changed;
}

// ---------- 4. kiểm toàn vẹn ----------
function checkIds(reg) {
  for (const { file, prefix } of PRDS) {
    const ids = scanPrd(file, prefix);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    if (dup.length) fail(`${file}: ID trùng — ${[...new Set(dup)].join(", ")}`);
    const seq = ids.every((id, i) => id === `${prefix}-${String(i + 1).padStart(3, "0")}`);
    if (!seq) fail(`${file}: ID không tuần tự từ ${prefix}-001`);
    // sổ ↔ PRD phải khớp
    const inReg = [...reg.keys()].filter((k) => k.startsWith(prefix));
    const missing = ids.filter((x) => !reg.has(x));
    const extra = inReg.filter((x) => !ids.includes(x));
    if (missing.length) fail(`${file}: ${missing.length} ID không có trong sổ — ${missing.slice(0, 5).join(", ")}`);
    if (extra.length) fail(`${REGISTER}: ${extra.length} ID không có trong ${file} — ${extra.slice(0, 5).join(", ")}`);
    if (ids.length) warn.push(`${file}: ${ids.length} yêu cầu`);
  }
}

function checkRefs() {
  const all = new Set();
  for (const { file, prefix } of PRDS) scanPrd(file, prefix).forEach((x) => all.add(x));
  let n = 0;
  // Bỏ YEU-CAU.md: sổ là nguồn cấp ID, phần hướng dẫn có thể nhắc ID kế tiếp chưa tồn tại
  for (const f of NORMATIVE.filter((x) => x !== REGISTER)) {
    const t = read(f);
    for (const m of t.matchAll(/\b(RAD|PIP)-(\d{3})\b/g)) {
      n++;
      if (!all.has(m[0])) {
        const line = t.slice(0, m.index).split("\n").length;
        fail(`${f}:${line} trích ${m[0]} không tồn tại`);
      }
    }
  }
  warn.push(`tham chiếu ID: ${n}`);
}

function checkLinks() {
  let n = 0;
  for (const f of NORMATIVE) {
    const t = read(f);
    for (const m of t.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      const target = m[1];
      if (/^https?:/.test(target) || target.startsWith("mailto:")) continue;
      n++;
      if (!fs.existsSync(path.join(ROOT, target))) {
        const line = t.slice(0, m.index).split("\n").length;
        fail(`${f}:${line} link gãy → ${target}`);
      }
    }
  }
  warn.push(`link nội bộ: ${n}`);
}

// ---------- chạy ----------
const reg = parseRegister();
if (!reg.size) { console.error(`Không đọc được bảng trong ${REGISTER}`); process.exit(1); }

let changed = 0;
if (!CHECK) for (const { file, prefix } of PRDS) changed += syncPrd(file, prefix, reg);

checkIds(reg);
checkRefs();
checkLinks();

for (const w of warn) console.log("  · " + w);
if (changed) console.log(`  · đã ghi ${changed} ô vào PRD`);
console.log(`  · sổ: ${reg.size} yêu cầu`);

if (errs.length) {
  console.error(`\n✗ ${errs.length} lỗi:`);
  for (const e of errs) console.error("  - " + e);
  process.exit(1);
}
console.log(`\n✓ Tài liệu đồng bộ${CHECK ? " (chế độ kiểm)" : ""}.`);
