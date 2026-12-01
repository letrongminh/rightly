#!/usr/bin/env node
// feed-check.mjs — kiểm khối dữ liệu đã dựng trong prototype/rightly.html theo các điều kiện của
// kien-truc/04 §2–§5 và prd/07 §3–§5. Chỉ đọc, không sửa.
//
//   node scripts/feed-check.mjs
//
// Mã thoát 0 khi mọi điều kiện đạt. Mỗi điều kiện in số đếm thật để đối chiếu.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { ROOT, SNAP, SOURCES, loadSource, loadConfigs } from "./lib/pipeline.mjs";
let nDeadlineOk = 0;

const html = fs.readFileSync(path.join(ROOT, "prototype/rightly.html"), "utf8");
const extM = html.match(/\/\*RIGHTLY_EXT_START\*\/window\.RIGHTLY_EXT = ([\s\S]*?);\/\*RIGHTLY_EXT_END\*\//);
const regM = html.match(/\/\*RIGHTLY_REG_START\*\/window\.RIGHTLY_REG = ([\s\S]*?);\/\*RIGHTLY_REG_END\*\//);
if (!extM) { console.error("Không thấy khối RIGHTLY_EXT."); process.exit(1); }
const ext = JSON.parse(extM[1]);
const reg = regM ? JSON.parse(regM[1]) : null;
const all = loadConfigs(ROOT);
const banned = all.voiceLint.banned_phrases;

// Bộ nhớ chung cho mọi nguồn: thẻ chéo nguồn trỏ tới bản ghi, sự kiện của nhiều nguồn (kien-truc/04 §2.5)
const ALL = { recordsById: new Map(), events: [] };
for (const src of SOURCES) {
  const run = fs.readFileSync(path.join(ROOT, `data/${src}/latest.txt`), "utf8").trim();
  const L = loadSource(src, run, ROOT);
  for (const [k, v] of L.recordsById) ALL.recordsById.set(k, v);
  ALL.events.push(...L.events);
}
const fails = [];
const note = (ok, label, detail) => {
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? " — " + detail : ""}`);
  if (!ok) fails.push(label);
};
const vn = (s) => { const d = new Date(s); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };

note(!!reg, "có khối RIGHTLY_REG", reg ? `${Object.keys(reg.event_types).length} kiểu sự kiện, gói ${reg.pack}` : "");
const latestRun = (src) => fs.readFileSync(path.join(ROOT, `data/${src}/latest.txt`), "utf8").trim();

let nItems = 0, nLinks = 0, nQuotes = 0, maxQuote = 0, nNoDate = 0;
const textOut = [];   // chữ RIGHTLY sinh ra (không gồm câu trích gốc)

for (const [src, block] of Object.entries(ext)) {
  for (const it of block.items) {
    nItems++;
    nLinks += it.links?.length || 0;
    if (!it.links?.length) fails.push(`${it.id} thiếu link`);
    const hasDate = /\d{1,2}\/\d{1,2}\/\d{4}/.test(`${it.quote?.foot || ""} ${(it.badges || []).map((b) => b[1]).join(" ")}`);
    if (!hasDate) { nNoDate++; fails.push(`${it.id} thiếu ngày trên thẻ`); }
    const q = it.quote?.text || "";
    nQuotes++;
    maxQuote = Math.max(maxQuote, q.length);
    if (q.length > 300) fails.push(`${it.id} câu trích ${q.length} ký tự`);
    if (!Array.isArray(it.records) || !it.records.length) fails.push(`${it.id} thiếu records truy ngược`);
    for (const b of it.badges || []) textOut.push(b[1]);
    textOut.push(it.what || "", it.quote?.foot || "", it.quote?.linkLabel || "", it.quote?.label || "", it.detail?.desc || "");
    textOut.push(...(it.facts || []).flat());
    textOut.push(...(it.matched || []));

    // Con số trên thẻ phải có trong bản ghi hoặc trường sự kiện
    const hay = new Set();
    {
      const cache = ALL;
      for (const rid of it.records) {
        const rec = cache.recordsById.get(rid);
        if (!rec) { fails.push(`${it.id}: records trỏ vào ${rid} không có trong lần chạy`); continue; }
        hay.add(JSON.stringify(rec));
        for (const d of Object.values(rec.dates)) if (d) { hay.add(vn(d)); hay.add(String(d)); }
      }
      for (const ev of cache.events) for (const v of ev.evidence) if (it.records.includes(v.record_id)) for (const f of Object.values(ev.fields)) hay.add(String(f.value));
    }
    const hayText = [...hay].join(" ");
    for (const s of [it.what, ...(it.badges || []).map((b) => b[1]), it.quote?.foot || "", ...(it.facts || []).map((f) => f[1])]) {
      for (const num of String(s || "").match(/\d+(?:[.,]\d+)?/g) || []) {
        // dấu thập phân: thẻ hiện 2,5 còn bản ghi ghi 2.5 — cùng một số
        if (!hayText.includes(num) && !hayText.includes(num.replace(",", "."))) fails.push(`${it.id}: số "${num}" không có trong bản ghi/sự kiện`);
      }
    }
  }
  for (const t of block.topics || []) {
    for (const q of t.quotes) {
      nQuotes++;
      maxQuote = Math.max(maxQuote, q.text.length);
      if (q.text.length > 300) fails.push(`chủ đề ${t.slug}: câu trích ${q.text.length} ký tự`);
      if (!q.url) fails.push(`chủ đề ${t.slug}: câu trích thiếu link`);
      if (!q.date) fails.push(`chủ đề ${t.slug}: câu trích thiếu ngày`);
      if (q.origin !== "translated" || !Array.isArray(q.span)) fails.push(`chủ đề ${t.slug}: bản dịch thiếu span`);
    }
    textOut.push(t.name, t.pain);
  }
  for (const d of block.decisions || []) {
    if (!(d.deadlineDays >= 1)) fails.push(`${d.id} hạn ${d.deadlineDays}`);
    textOut.push(...(d.drafts || []).map((x) => x.text), d.role || "", d.fitWhy || "");
    // Tính lại hạn độc lập: ngày có kiểu của bản ghi + luật kiểu sự kiện + cửa sổ của gói; phải khớp số feed-build ghi
    {
      const cache = ALL;
      const ev = cache.events.find((e) => e.event_id === d.event_id);
      const item = block.items.find((i) => i.opp === d.id);
      if (!ev || !item) { fails.push(`${d.id}: không truy được sự kiện hoặc thẻ`); continue; }
      const rule = all.eventTypes.types[ev.event_type].opportunity, key = rule.deadline_from.replace(/^dates\./, "");
      const vals = item.records.map((rid) => cache.recordsById.get(rid)?.dates[key]).filter(Boolean).sort();
      const base = vals.length ? (rule.deadline_pick === "max" ? vals.at(-1) : vals[0]) : null;
      const isDeadline = /expires_at|deadline_at/.test(key);
      const end = base ? Date.parse(base) + (isDeadline ? 0 : rule.fallback_days * 864e5) : Date.parse(ev.occurred_at) + rule.fallback_days * 864e5;
      let days = Math.ceil((end - SNAP) / 864e5);
      const w = all.packs.packs[block.pack || all.packs.default]?.opportunity?.window_days_from_event;
      if (w != null) days = Math.min(days, w - d.eventDays);
      if (days !== d.deadlineDays) fails.push(`${d.id}: hạn ghi ${d.deadlineDays} ngày, tính lại ra ${days}`);
      else nDeadlineOk++;
    }
    if (!d.drafts?.[0]?.text) fails.push(`${d.id} thiếu thư mời`);
    for (const k of ["who", "eventText", "channel", "riskNote"]) if (!d[k]) fails.push(`${d.id} thiếu ${k}`);
  }
}
// Câu trích gốc không bị kiểm cụm cấm; mọi chữ khác thì kiểm
const joined = textOut.join(" \n ");
const hits = banned.filter((p) => joined.toLowerCase().includes(p.toLowerCase()));
note(hits.length === 0, "không có cụm bị cấm ngoài câu trích gốc", hits.length ? hits.join(", ") : `${textOut.length} chuỗi đã kiểm`);
note(!joined.includes("!"), "không có dấu \"!\" ngoài câu trích gốc");

// Mọi thẻ phải có ít nhất một nguồn và một câu chuyện
let nStory = 0, nOpp = 0;
for (const b of Object.values(ext)) { nStory += b.items.filter((i) => i.story?.id).length; nOpp += (b.decisions || []).length; }
note(nStory === nItems, "mọi thẻ có story_id", `${nStory}/${nItems}`);
note(nQuotes > 0 && maxQuote <= 300, "câu trích ≤ 300 ký tự", `${nQuotes} câu, dài nhất ${maxQuote}`);

// Không có trường suy luận nào lọt vào khối dữ liệu
const inferred = [];
for (const ev of ALL.events) for (const [k, f] of Object.entries(ev.fields)) if (f.origin === "inferred") inferred.push(`${ev.event_id}.${k}`);
// Trường suy luận được phép nếu thẻ gắn "Suy ra" (kien-truc/04 §2.3); đếm tỷ lệ cho chỉ số prd/07 §10
const unlabelled = [];
for (const [src, b] of Object.entries(ext)) for (const it of b.items) {
  const cache = ALL;
  const evs = cache.events.filter((e) => it.records?.some((rid) => e.evidence.some((x) => x.record_id === rid)));
  for (const e of evs) for (const [k, f] of Object.entries(e.fields)) if (f.origin === "inferred") {
    const label = all.eventTypes.types[e.event_type].field_labels?.[k];
    const row = (it.facts || []).find(([l]) => l === label);
    if (row && !row[1].startsWith("Suy ra")) unlabelled.push(`${it.id}.${k}`);
  }
}
note(unlabelled.length === 0, "mọi trường suy luận trên thẻ có nhãn \"Suy ra\"", `${inferred.length} giá trị inferred trong sự kiện nguồn`);
note(nOpp === nDeadlineOk, "hạn Cơ hội tính lại khớp", `${nDeadlineOk}/${nOpp}`);

// Trình duyệt dựng tiêu đề khớp Node (trang Mẫu tiêu đề dựng lại từ item.vars bằng window.RIGHTLY_TPL trong rightly.html)
{
  const m = html.match(/window\.RIGHTLY_TPL = \(\(\)=>\{[\s\S]*?\n\}\)\(\);/);
  if (!m) note(false, "trình duyệt dựng tiêu đề khớp Node", "không thấy window.RIGHTLY_TPL trong rightly.html");
  else {
    const ctx = { window: {}, localStorage: { getItem: () => null, setItem() {} } };
    vm.runInNewContext(m[0], ctx);
    const TPL = ctx.window.RIGHTLY_TPL, diff = [];
    let n = 0;
    for (const b of Object.values(ext)) for (const it of b.items) {
      if (!it.vars || !it.event_type) continue; n++;
      const parts = all.eventTypes.types[it.event_type].template;
      let got;
      try { got = TPL.clip(TPL.render(parts, it.vars)); } catch (e) { got = `LỖI: ${e.message}`; }
      if (got !== it.what) diff.push(`${it.id}: trình duyệt “${got}” ≠ Node “${it.what}”`);
    }
    note(diff.length === 0, "trình duyệt dựng tiêu đề khớp Node", diff.length ? diff.slice(0, 3).join(" | ") : `${n}/${n} thẻ`);
  }
}

console.log(`\nTổng: ${nItems} thẻ, ${nQuotes} câu trích, ${nOpp} Cơ hội, ${nLinks} link.`);
if (fails.length) {
  console.error(`\n${fails.length} lỗi:`);
  for (const f of fails.slice(0, 30)) console.error("  - " + f);
  process.exit(1);
}
