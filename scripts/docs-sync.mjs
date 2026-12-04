#!/usr/bin/env node
// docs-sync — sinh cột "Trạng thái" trong PRD và bảng tổng §4.1 từ sổ ROADMAP.md §4.3, và kiểm tính toàn vẹn tài liệu.
//
// Dùng:
//   node scripts/docs-sync.mjs           ghi cột trạng thái vào PRD
//   node scripts/docs-sync.mjs --check   chỉ kiểm, không ghi (mã thoát 1 nếu lỗi)
//
// Nguồn sự thật:
//   - Nội dung yêu cầu  → prd/01-radar.md / prd/02-lens.md / prd/03-pipeline.md / prd/04-nen-tang.md
//   - Trạng thái        → ROADMAP.md §4.3 (cột "Trạng thái")
// Script này là cầu nối một chiều: sổ → PRD.

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHECK = process.argv.includes("--check");

const REGISTER = "ROADMAP.md";

// Mỗi tầng một bộ ID và một tài liệu sở hữu. Thứ tự này cũng là thứ tự trong sổ.
const PRDS = [
  { file: "prd/01-radar.md", prefix: "RAD", section: /^## 7\.\s/ },
  { file: "prd/02-lens.md", prefix: "LEN", section: /^## 6\.\s/ },
  { file: "prd/03-pipeline.md", prefix: "PIP", section: /^## 7\.\s/ },
  { file: "prd/04-nen-tang.md", prefix: "PLT", section: /^## 7\.\s/ },
];
const PREFIXES = PRDS.map((p) => p.prefix);
const STATUS = new Set(["chưa có", "một phần", "đã có", "đã kiểm", "hoãn", "bỏ"]);
const NORMATIVE = [
  "PRD.md", "ROADMAP.md", "KIEN-TRUC.md",
  "prd/00-brand.md", "prd/01-radar.md", "prd/02-lens.md", "prd/03-pipeline.md", "prd/04-nen-tang.md",
  "kien-truc/01-nen-tang.md", "kien-truc/02-radar.md", "kien-truc/03-phan-doan-va-hanh-dong.md",
  "prd/05-co-hoi-va-hoi-rightly.md", "prd/06-quan-tri-va-nguon-du-lieu.md", "prd/07-feed-va-goi-su-dung.md", "prd/08-thiet-ke-ba-tab.md", "prd/09-san-pham-va-ma-nguon-mo.md", "kien-truc/04-du-lieu-da-nguon.md", "kien-truc/05-lat-a0.md",
  "README.md",
];

const errs = [];
const warn = [];
const fail = (m) => errs.push(m);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

/** tách ô markdown, tôn trọng escape \| */
const cells = (row) => row.replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((s) => s.trim());
const isReqRow = (line, prefix) => new RegExp(`^\\|\\s*${prefix}-\\d{3}\\s*\\|`).test(line);
const ID_RE = /^(RAD|LEN|PIP|PLT)-\d{3}$/;

// ---------- 1. đọc sổ ----------
function parseRegister() {
  const lines = read(REGISTER).split("\n");
  const reg = new Map();
  let inTable = false;
  for (const line of lines) {
    if (/^\|\s*ID\s*\|\s*Tên\s*\|/.test(line)) { inTable = true; continue; }
    if (!inTable) continue;
    if (!line.startsWith("|")) { inTable = false; continue; }
    const c = cells(line);
    if (!c[0] || c[0] === "ID" || /^-+$/.test(c[0])) continue;
    const [id, , doc, group, , status = "", evidence = ""] = c;
    if (!ID_RE.test(id)) continue;
    reg.set(id, { doc, group, status: status.trim(), evidence: evidence.trim(), line });
  }
  return reg;
}

// ---------- 2. đọc yêu cầu trong PRD ----------
function scanPrd({ file, prefix, section }) {
  const lines = read(file).split("\n");
  let inSection = false;
  const ids = [];
  for (const line of lines) {
    if (section.test(line)) { inSection = true; continue; }
    if (inSection && /^## /.test(line)) break;
    if (inSection && isReqRow(line, prefix)) ids.push(cells(line)[0]);
  }
  return ids;
}

// ---------- 3. ghi cột trạng thái ----------
function syncPrd({ file, prefix, section }, reg) {
  const src = read(file).split("\n");
  const out = [];
  let inSection = false, tableHasStatus = false, changed = 0;

  for (let i = 0; i < src.length; i++) {
    const line = src[i];

    if (section.test(line)) inSection = true;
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
      const rebuilt = `| ${id} | ${c[1]} | ${c[2]} | ${status} |`;
      if (rebuilt !== line) changed++;
      out.push(rebuilt);
      continue;
    }

    out.push(line);
  }
  if (!CHECK && changed) write(file, out.join("\n"));
  return changed;
}

// ---------- 3b. sinh bảng tổng §4.1 ----------
const LAYER = { RAD: "Radar", LEN: "Lens", PIP: "Pipeline", PLT: "Nền tảng" };
const SUM_START = "<!-- docs-sync:summary:start -->";
const SUM_END = "<!-- docs-sync:summary:end -->";
function syncSummary(reg) {
  const cols = [...STATUS];
  const head = `| Tầng / lớp | Prefix | Tài liệu | Yêu cầu | ${cols.join(" | ")} |`;
  const sep = `|${"---|".repeat(4 + cols.length)}`;
  const total = Object.fromEntries(cols.map((c) => [c, 0]));
  let totalN = 0;
  const rows = PRDS.map((p) => {
    const rs = [...reg].filter(([id]) => id.startsWith(p.prefix)).map(([, r]) => r);
    const cnt = cols.map((c) => rs.filter((r) => r.status === c).length);
    cols.forEach((c, i) => (total[c] += cnt[i]));
    totalN += rs.length;
    return `| ${LAYER[p.prefix]} | \`${p.prefix}\` | [\`${p.file}\`](${p.file}) | ${rs.length} | ${cnt.join(" | ")} |`;
  });
  rows.push(`| **Tổng** | — | — | **${totalN}** | ${cols.map((c) => `**${total[c]}**`).join(" | ")} |`);
  const block = [SUM_START, head, sep, ...rows, SUM_END].join("\n");
  const src = read(REGISTER);
  const re = new RegExp(`${SUM_START}[\\s\\S]*?${SUM_END}`);
  if (!re.test(src)) { fail(`${REGISTER}: thiếu cặp marker ${SUM_START} … ${SUM_END}`); return 0; }
  const next = src.replace(re, block);
  if (next === src) return 0;
  if (CHECK) fail(`${REGISTER}: bảng tổng §4.1 lệch với sổ — chạy \`node scripts/docs-sync.mjs\``);
  else write(REGISTER, next);
  return 1;
}

// ---------- 4. kiểm toàn vẹn ----------
function checkIds(reg) {
  for (const p of PRDS) {
    const ids = scanPrd(p);
    if (!ids.length) { fail(`${p.file}: không thấy yêu cầu ${p.prefix}-nnn nào trong mục yêu cầu`); continue; }
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    if (dup.length) fail(`${p.file}: ID trùng — ${[...new Set(dup)].join(", ")}`);
    const seq = ids.every((id, i) => id === `${p.prefix}-${String(i + 1).padStart(3, "0")}`);
    if (!seq) fail(`${p.file}: ID không tuần tự từ ${p.prefix}-001`);

    // sổ ↔ PRD phải khớp cả hai chiều
    const inReg = [...reg.keys()].filter((k) => k.startsWith(p.prefix));
    const missing = ids.filter((x) => !reg.has(x));
    const extra = inReg.filter((x) => !ids.includes(x));
    if (missing.length) fail(`${p.file}: ${missing.length} ID không có trong sổ — ${missing.slice(0, 5).join(", ")}`);
    if (extra.length) fail(`${REGISTER}: ${extra.length} ID ${p.prefix} không có trong ${p.file} — ${extra.slice(0, 5).join(", ")}`);
    warn.push(`${p.file}: ${ids.length} yêu cầu (${p.prefix})`);
  }

  // cột "Tài liệu" trong sổ phải đúng tài liệu sở hữu prefix
  for (const [id, r] of reg) {
    const p = PRDS.find((x) => x.prefix === id.slice(0, 3));
    if (p && r.doc !== p.file) fail(`${REGISTER}: ${id} ghi tài liệu "${r.doc}" nhưng thuộc ${p.file}`);
  }
}

function checkRefs(reg) {
  const all = new Set(reg.keys());
  let n = 0;
  // Gồm cả sổ: tên yêu cầu trong sổ hay chép kèm ID cũ đã đổi số
  for (const f of NORMATIVE) {
    const t = read(f);
    for (const m of t.matchAll(/\b(RAD|LEN|PIP|PLT)-(\d{3})\b/g)) {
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
      const resolved = path.resolve(path.dirname(path.join(ROOT, f)), target);
      if (!fs.existsSync(resolved)) {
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
if (!CHECK) for (const p of PRDS) changed += syncPrd(p, reg);
changed += syncSummary(reg);

checkIds(reg);
checkRefs(reg);
checkLinks();

for (const w of warn) console.log("  · " + w);
if (changed) console.log(`  · đã ghi ${changed} ô vào PRD`);
console.log(`  · sổ: ${reg.size} yêu cầu (${PREFIXES.join(" · ")})`);

if (errs.length) {
  console.error(`\n✗ ${errs.length} lỗi:`);
  for (const e of errs) console.error("  - " + e);
  process.exit(1);
}
console.log(`\n✓ Tài liệu đồng bộ${CHECK ? " (chế độ kiểm)" : ""}.`);
