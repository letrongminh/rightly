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
import { createRequire } from "node:module";
import { ROOT, SNAP, dataSources, loadSource, loadConfigs, voiceLint } from "./lib/pipeline.mjs";
import { checkItemCard, vnDayText } from "./lib/card-checks.mjs";
let nDeadlineOk = 0;

// --db <file>: kiểm các thẻ ĐÃ ĐĂNG trong DB bằng cùng thư viện luật của thẻ
// (kien-truc/06 B1b). Chỉ đọc. Đường này không cần khối RIGHTLY_* trong HTML.
const dbArg = process.argv.indexOf("--db");
if (dbArg > 0) {
  const dbFile = process.argv[dbArg + 1];
  if (!dbFile) {
    console.error("--db cần đường dẫn tệp SQLite.");
    process.exit(2);
  }
  const requireApp = createRequire(path.join(ROOT, "app", "package.json"));
  const Database = requireApp("better-sqlite3");
  const allCfg = loadConfigs(ROOT);
  const bannedText = allCfg.voiceLint.banned_phrases;
  const db = new Database(path.resolve(dbFile), { readonly: true });
  try {
    const cards = db
      .prepare(
        `SELECT id, entity_id, story_id, headline_vi, body_vi, consequence_vi,
                record_ids_json, published_at, text_origin
           FROM card
          WHERE status = 'published'
          ORDER BY id`,
      )
      .all();
    const allIds = [...new Set(cards.flatMap((card) => {
      try { return JSON.parse(card.record_ids_json || "[]"); } catch { return []; }
    }).filter((id) => typeof id === "string"))];
    const recordsById = new Map();
    const events = [];
    if (allIds.length > 0) {
      const placeholders = allIds.map(() => "?").join(",");
      const rows = db
        .prepare(
          `SELECT record_id, source_id, url, title, text, quote, published_at, observed_at,
                  starts_at, expires_at, deadline_at, org_name, metrics_json, attrs_json,
                  origin, source_tier, license_note
             FROM source_record
            WHERE record_id IN (${placeholders})`,
        )
        .all(...allIds);
      for (const row of rows) {
        recordsById.set(row.record_id, {
          record_id: row.record_id,
          source_id: row.source_id,
          url: row.url,
          title: row.title,
          text: row.text,
          quote: row.quote,
          dates: {
            published_at: row.published_at,
            observed_at: row.observed_at,
            starts_at: row.starts_at,
            expires_at: row.expires_at,
            deadline_at: row.deadline_at,
          },
          org: row.org_name ? { name: row.org_name } : null,
          metrics: jsonOf(row.metrics_json),
          attrs: jsonOf(row.attrs_json),
          provenance: { origin: row.origin, source_tier: row.source_tier, license_note: row.license_note },
        });
      }
      const evRows = db
        .prepare(
          `SELECT DISTINCT e.event_id, e.event_type, e.fields_json
             FROM event e
             JOIN event_evidence ee ON ee.event_id = e.event_id
            WHERE ee.record_id IN (${placeholders})`,
        )
        .all(...allIds);
      const evidenceStmt = db.prepare("SELECT record_id FROM event_evidence WHERE event_id = ?");
      for (const row of evRows) {
        events.push({
          event_id: row.event_id,
          event_type: row.event_type,
          fields: jsonOf(row.fields_json),
          evidence: evidenceStmt.all(row.event_id),
        });
      }
    }

    const fails = [];
    for (const card of cards) {
      const ids = (() => { try { return JSON.parse(card.record_ids_json || "[]"); } catch { return []; } })()
        .filter((id) => typeof id === "string");
      const recs = ids.map((id) => recordsById.get(id)).filter(Boolean);
      const dates = recs.flatMap((r) => Object.values(r.dates || {})).filter(Boolean).sort();
      const newest = dates.length ? dates[dates.length - 1] : card.published_at;
      const leadRec = recs[0] ?? null;
      const text = [card.headline_vi, card.body_vi, card.consequence_vi].filter(Boolean).join(" \n ");
      const item = {
        id: `card-${card.id}`,
        what: text,
        facts: [],
        quote: {
          text: leadRec?.quote || "",
          foot: newest ? `Cập nhật ${vnDayText(newest)}` : "",
        },
        links: recs.filter((r) => r.url).map((r) => ({ url: r.url })),
        records: ids,
      };
      if (!card.story_id) fails.push(`card-${card.id} thiếu story_id`);
      fails.push(...checkItemCard(item, { recordsById, events }));
      const low = text.toLowerCase();
      for (const phrase of bannedText) if (low.includes(phrase.toLowerCase())) fails.push(`card-${card.id}: cụm bị cấm "${phrase}"`);
      if (text.includes("!")) fails.push(`card-${card.id}: dấu "!" ngoài câu trích gốc`);
    }
    console.log(`${cards.length} thẻ đã đăng · ${recordsById.size} bản ghi · ${events.length} sự kiện`);
    if (fails.length) {
      console.error(`\n${fails.length} lỗi:`);
      for (const fail of fails.slice(0, 40)) console.error(`  - ${fail}`);
      process.exitCode = 1;
    } else {
      console.log("✓ Mọi thẻ đã đăng đạt bộ kiểm thẻ");
    }
  } finally {
    db.close();
  }
  process.exit(process.exitCode ?? 0);
}

function jsonOf(value) {
  try {
    const parsed = JSON.parse(value || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

// --html <file>: kiểm một bản khác (dùng để thử với bản sai cố ý); mặc định prototype/rightly.html
const htmlArg = process.argv.indexOf("--html");
const html = fs.readFileSync(htmlArg > 0 ? path.resolve(process.argv[htmlArg + 1]) : path.join(ROOT, "prototype/rightly.html"), "utf8");
const extM = html.match(/\/\*RIGHTLY_EXT_START\*\/window\.RIGHTLY_EXT = ([\s\S]*?);\/\*RIGHTLY_EXT_END\*\//);
const regM = html.match(/\/\*RIGHTLY_REG_START\*\/window\.RIGHTLY_REG = ([\s\S]*?);\/\*RIGHTLY_REG_END\*\//);
if (!extM) { console.error("Không thấy khối RIGHTLY_EXT."); process.exit(1); }
const ext = JSON.parse(extM[1]);
const reg = regM ? JSON.parse(regM[1]) : null;
const all = loadConfigs(ROOT);
const banned = all.voiceLint.banned_phrases;

// Bộ nhớ chung cho mọi nguồn: thẻ chéo nguồn trỏ tới bản ghi, sự kiện của nhiều nguồn (kien-truc/04 §2.5)
const ALL = { recordsById: new Map(), events: [] };
for (const src of dataSources(ROOT)) {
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

// ---------- Cơ hội nhập tay (xr1…): dữ liệu nằm trong code prototype, không qua feed-build ----------
// Chạy khối script dữ liệu của prototype trong vm, lấy window.RIGHTLY_REAL như trình duyệt thấy (sau khi dời ngày chụp),
// rồi đối chiếu từng Cơ hội với tin làm bằng chứng (item.opp === id): link, ngày "Cập nhật", "Hạn", nhóm khách, giọng.
let nHand = 0;
{
  const dataScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0]?.[1] || "";
  const store = {}, ls = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  const ctx = { window: { localStorage: ls }, localStorage: ls, console: { log() {}, warn() {}, error() {} } };
  let D = null, err = "";
  try { vm.runInNewContext(dataScript, ctx, { timeout: 5000 }); D = ctx.window.RIGHTLY_REAL; } catch (e) { err = e.message; }
  if (!D) note(false, "Cơ hội nhập tay: dựng được dữ liệu thật của prototype", err || "window.RIGHTLY_REAL rỗng");
  else {
    const extIds = new Set(Object.values(ext).flatMap((b) => (b.decisions || []).map((d) => d.id)));
    const hand = D.decisions.filter((d) => !extIds.has(d.id));
    const vnDay = (s) => { const m = String(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
    const dayDiff = (a, b) => Math.round((a - b) / 864e5);
    const bad = [];
    for (const d of hand) {
      nHand++;
      const tag = `${d.id} (${d.who})`;
      const it = D.items.find((i) => i.opp === d.id);
      if (!it) { bad.push(`${tag}: không có tin làm bằng chứng (item.opp)`); continue; }
      // 1. Link kiểm chứng được (điều #2)
      const links = (it.links || []).filter((l) => /^https:\/\//.test(l.url || "") && !/example\.com/.test(l.url));
      if (!links.length) bad.push(`${tag}: tin ${it.id} không có link https thật`);
      // 2. Tên công ty khớp tin
      const norm = (s) => String(s || "").toLowerCase().replace(/\s*\(.*?\)\s*/g, "").trim();
      if (!norm(it.name).includes(norm(d.who)) && !norm(d.who).includes(norm(it.name))) bad.push(`${tag}: tên không khớp tin “${it.name}”`);
      // 3. Ngày sự kiện = ngày "Cập nhật" trên tin, tính theo ngày chụp (bắt lỗi dời ngày hai lần / quên dời)
      const upd = vnDay((it.badges || []).map((b) => b[1]).find((t) => /^Cập nhật/.test(t)) || "");
      if (!upd) bad.push(`${tag}: tin ${it.id} không có nhãn “Cập nhật dd/mm/yyyy”`);
      else {
        const want = dayDiff(SNAP, upd);
        if (d.eventDays !== want) bad.push(`${tag}: eventDays ${d.eventDays}, theo ngày cập nhật ${upd.toLocaleDateString("vi-VN")} phải là ${want}`);
        if ((it.leadDays ?? it.days) !== want) bad.push(`${tag}: tin ${it.id} days ${it.leadDays ?? it.days}, phải là ${want}`);
      }
      // 4. Hạn: có "Hạn dd/mm/yyyy" thì phải khớp; không có thì không vượt cửa sổ 30 ngày từ sự kiện
      const exp = vnDay((it.badges || []).map((b) => b[1]).find((t) => /^Hạn/.test(t)) || "");
      if (exp) { const want = dayDiff(exp, SNAP); if (d.deadlineDays !== want) bad.push(`${tag}: hạn ${d.deadlineDays} ngày, theo “Hạn ${exp.toLocaleDateString("vi-VN")}” phải là ${want}`); }
      else if (d.deadlineDays > 30 - (d.eventDays || 0)) bad.push(`${tag}: không có hạn trên tin mà hạn ${d.deadlineDays} ngày vượt cửa sổ 30 ngày từ sự kiện (${d.eventDays} ngày trước)`);
      if (!(d.deadlineDays >= 1)) bad.push(`${tag}: hạn ${d.deadlineDays} (đã quá hạn)`);
      // 5. Chỉ cho công ty thuộc nhóm khách đã khai: tin phải có dòng "Liên quan" loại khách tiềm năng
      const rel = (D.rel || []).find((r) => r.id === it.id);
      if (!rel || rel.kind !== "buyer") bad.push(`${tag}: tin ${it.id} không có dòng “Liên quan” loại khách tiềm năng (nhóm khách đã khai)`);
      // 6. Trường bắt buộc và giọng (chữ RIGHTLY viết)
      for (const k of ["eventText", "riskNote", "channel", "tier"]) if (!d[k]) bad.push(`${tag}: thiếu ${k}`);
      if (!d.drafts?.[0]?.text) bad.push(`${tag}: thiếu thư mời`);
      const said = [d.eventText, d.fitWhy, d.role, ...(d.drafts || []).map((x) => x.text)].join(" \n ");
      const low = said.toLowerCase(), hits = banned.filter((p) => low.includes(p.toLowerCase()));
      if (hits.length) bad.push(`${tag}: cụm bị cấm ${hits.join(", ")}`);
      if (said.includes("!")) bad.push(`${tag}: có dấu “!”`);
    }
    note(bad.length === 0, "Cơ hội nhập tay khớp tin làm bằng chứng (link, ngày, hạn, nhóm khách, giọng)", bad.length ? bad.slice(0, 4).join(" | ") : `${nHand}/${nHand} Cơ hội`);
    if (bad.length > 4) bad.slice(4).forEach((b) => fails.push(b));

    // Một thực thể = một thẻ: hai tin cùng thực thể cách nhau không quá cửa sổ câu chuyện phải đã gộp;
    // tin gộp giữ link riêng, dòng "Liên quan" trỏ về thẻ còn lại, không mất Cơ hội.
    const win = (i) => reg.event_types?.[i.event_type]?.story_window_days ?? reg.feed?.story_window_days ?? 30;
    const mbad = [];
    const ids = new Set(D.items.map((i) => i.id));
    const byEnt = {};
    for (const i of D.items) (byEnt[i.entity] = byEnt[i.entity] || []).push(i);
    // Dựng lại chuỗi như bộ dựng: rải mọi tin (thẻ dẫn theo ngày của chính nó + tin đã gộp) theo ngày, xâu theo cửa sổ;
    // chuỗi có ≤ 1 Cơ hội phải nằm trên đúng một thẻ, chuỗi có ≥ 2 Cơ hội thì cố ý không gộp.
    for (const [e, l] of Object.entries(byEnt)) {
      const occ = l.flatMap((i) => [{ card: i.id, days: i.leadDays ?? i.days, opp: !!i.opp, w: win(i) }]
        .concat((i.members || []).map((m) => ({ card: i.id, days: m.days, opp: false, w: reg.feed?.story_window_days ?? 30 }))))
        .sort((a, b) => b.days - a.days);
      const chains = [];
      for (const o of occ) { const c = chains[chains.length - 1], prev = c?.[c.length - 1];
        if (c && prev.days - o.days <= Math.max(prev.w, o.w)) c.push(o); else chains.push([o]); }
      for (const c of chains) {
        const cards = [...new Set(c.map((o) => o.card))];
        if (c.filter((o) => o.opp).length <= 1 && cards.length > 1) mbad.push(`${e}: ${cards.join(" và ")} cùng một chuỗi (cách ≤ cửa sổ), chưa gộp`);
        if (c.filter((o) => o.opp).length > 1 && l.some((i) => cards.includes(i.id) && i.members?.length)) mbad.push(`${e}: chuỗi có ${c.filter((o) => o.opp).length} Cơ hội mà vẫn gộp`);
      }
    }
    let nMerged = 0;
    for (const i of D.items.filter((x) => x.members?.length)) {
      nMerged++;
      for (const m of i.members) {
        if (ids.has(m.id)) mbad.push(`${i.id}: tin gộp ${m.id} vẫn còn trên feed`);
        if (!m.links.length || m.links.some((l) => !/^https:\/\//.test(l.url || ""))) mbad.push(`${i.id}: tin gộp ${m.id} thiếu link https`);
        for (const l of m.links) if (!i.links.some((x) => x.url === l.url)) mbad.push(`${i.id}: mục Nguồn thiếu link ${l.url} của ${m.id}`);
      }
      if (i.storyTotal !== (i.story?.n_events || 1) + i.members.reduce((n, m) => n + m.n_events, 0)) mbad.push(`${i.id}: tổng chuyện ${i.storyTotal} lệch số tin`);
    }
    const orphan = (D.rel || []).filter((r) => !ids.has(r.id)).map((r) => r.id);
    if (orphan.length) mbad.push(`dòng “Liên quan” trỏ tới tin không còn: ${orphan.join(", ")}`);
    const lost = D.decisions.filter((d) => !D.items.some((i) => i.opp === d.id)).map((d) => d.id);
    if (lost.length) mbad.push(`Cơ hội mất tin làm bằng chứng sau khi gộp: ${lost.join(", ")}`);
    note(mbad.length === 0, "Tin cùng thực thể trong cửa sổ câu chuyện đã gộp thành một thẻ, giữ link và Cơ hội", mbad.length ? mbad.slice(0, 4).join(" | ") : `${nMerged} thẻ gộp, ${D.items.length} tin`);
  }
}

// ---------- Số đếm cho sơ đồ dữ liệu (#qt-he-thong) và lớp ý nghĩa (RIGHTLY_SEM) ----------
{
  const sbad = [];
  for (const [src, E] of Object.entries(ext)) {
    const st = E.stats;
    if (!st) { sbad.push(`${src}: thiếu stats (chạy lại scripts/feed-build.mjs)`); continue; }
    if (st.items !== (E.items || []).length || st.topics !== (E.topics || []).length || st.decisions !== (E.decisions || []).length) sbad.push(`${src}: stats lệch số thẻ/chủ đề/Cơ hội trong khối`);
    const qRec = st.quarantine.filter((x) => /^L[01]·/.test(x.k)).reduce((a, x) => a + x.n, 0);
    if (st.records + qRec !== st.envelopes) sbad.push(`${src}: bản ghi ${st.records} + cách ly ${qRec} ≠ phong bì ${st.envelopes}`);
    if (st.events > st.records * 3) sbad.push(`${src}: ${st.events} sự kiện từ ${st.records} bản ghi`);
    if (E.run?.fetched != null && st.envelopes > E.run.fetched) sbad.push(`${src}: phong bì ${st.envelopes} > lấy về ${E.run.fetched}`);
  }
  note(sbad.length === 0, "Số đếm từng tầng của sơ đồ dữ liệu khớp khối RIGHTLY_EXT", sbad.length ? sbad.slice(0, 4).join(" | ") : `${Object.keys(ext).length} nguồn`);

  const semM = html.match(/\/\*RIGHTLY_SEM_START\*\/window\.RIGHTLY_SEM = ([\s\S]*?);\/\*RIGHTLY_SEM_END\*\//);
  if (!semM) note(true, "Lớp ý nghĩa: chưa chạy scripts/semantic.mjs (không có Chủ đề, Đọc tiếp)");
  else {
    const SEM = JSON.parse(semM[1]);
    const dataScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0]?.[1] || "";
    const store = {}, ls = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
    const ctx = { window: { localStorage: ls }, localStorage: ls, console: { log() {}, warn() {}, error() {} } };
    vm.runInNewContext(dataScript, ctx, { timeout: 5000 });
    const D = ctx.window.RIGHTLY_REAL;
    // id của lớp ý nghĩa là id thẻ trước khi gộp ngữ nghĩa: có trên feed, hoặc là tin đã gộp vào một thẻ
    const byId = new Map();
    for (const i of D.items) { byId.set(i.id, i); for (const m of i.members || []) if (!byId.has(m.id)) byId.set(m.id, i); }
    const vbad = [];
    const ok = (id, where) => { const i = byId.get(id); if (!i) { vbad.push(`${where}: ${id} không có trên feed`); return; }
      if (!i.links?.length || i.links.some((l) => !/^https?:\/\//.test(l.url || ""))) vbad.push(`${where}: ${id} thiếu link`);
      if (!Number.isFinite(i.days)) vbad.push(`${where}: ${id} thiếu ngày`); };
    // semantic.mjs dựng trên feed trước bước gộp theo nghĩa (RIGHTLY_SEM_OFF): so với đúng feed đó
    const ctx0 = { window: { localStorage: ls, RIGHTLY_SEM_OFF: true }, localStorage: ls, console: ctx.console };
    vm.runInNewContext(dataScript, ctx0, { timeout: 5000 });
    const D0 = ctx0.window.RIGHTLY_REAL, ent0 = new Map(D0.items.map((i) => [i.id, i.entity]));
    if (SEM.n_items !== D0.items.length) vbad.push(`lớp ý nghĩa dựng cho ${SEM.n_items} thẻ, feed có ${D0.items.length} (chạy lại scripts/semantic.mjs)`);
    const missing0 = Object.keys(SEM.next || {}).filter((id) => !ent0.has(id));
    if (missing0.length) vbad.push(`lớp ý nghĩa có thẻ không còn trên feed: ${missing0.slice(0, 3).join(", ")} (chạy lại scripts/semantic.mjs)`);
    for (const [id, list] of Object.entries(SEM.next || {})) {
      if (list.length > (SEM.params?.next_max ?? 5)) vbad.push(`Đọc tiếp của ${id}: ${list.length} gợi ý > ${SEM.params?.next_max}`);
      for (const [to] of list) if (ent0.get(to) === ent0.get(id)) vbad.push(`Đọc tiếp của ${id}: ${to} cùng công ty`);
    }
    for (const g of SEM.same || []) {
      const srcs = new Set(g.flatMap((id) => D0.items.find((i) => i.id === id)?.src || []));
      if (g.length < 2 || srcs.size < 2) vbad.push(`nhóm gộp ${g.join("+")}: cần ≥ 2 tin từ ≥ 2 nguồn`);
    }
    for (const [id, list] of Object.entries(SEM.next || {})) { ok(id, "Đọc tiếp"); list.forEach(([to]) => ok(to, `Đọc tiếp của ${id}`)); }
    (SEM.same || []).forEach((g) => g.forEach((id) => ok(id, "Cùng chuyện")));
    const { voiceLint: vcfg } = loadConfigs(ROOT);
    for (const t of SEM.topics || []) {
      t.ids.forEach((id) => ok(id, `Chủ đề ${t.id}`));
      if (t.ids.length < (SEM.params?.topic_min_size || 2)) vbad.push(`Chủ đề ${t.id}: ${t.ids.length} tin`);
      if (new Set(t.ids.map((id) => byId.get(id)?.entity)).size < 2) vbad.push(`Chủ đề ${t.id}: chỉ một công ty`);
      const lint = [...voiceLint(t.name, vcfg), ...(t.why ? voiceLint(t.why, vcfg) : [])];
      if (lint.length) vbad.push(`Chủ đề ${t.id} “${t.name}”: ${lint.join("; ")}`);
      const titles = t.ids.map((id) => D0.items.find((i) => i.id === id)).filter(Boolean).map((i) => `${i.name} ${i.what}`).join(" ");
      for (const n of `${t.name} ${t.why || ""}`.match(/\d+(?:[.,]\d+)*/g) || []) if (!titles.includes(n)) vbad.push(`Chủ đề ${t.id}: số ${n} không có trong tiêu đề các tin`);
    }
    const nextCards = Object.values(SEM.next || {}).filter((x) => x.length).length;
    if (SEM.stats && SEM.stats.next_cards !== nextCards) vbad.push(`stats.next_cards ${SEM.stats.next_cards} ≠ ${nextCards}`);
    note(vbad.length === 0, "Lớp ý nghĩa: mọi gợi ý, chủ đề, nhóm gộp trỏ tới tin có link và ngày; tên chủ đề qua bộ kiểm giọng",
      vbad.length ? vbad.slice(0, 4).join(" | ") : `${(SEM.topics || []).length} chủ đề · ${nextCards}/${D.items.length} thẻ có Đọc tiếp · ${(SEM.same || []).length} nhóm gộp`);
  }
}

// ---------- Hồ sơ công ty trước khi liên hệ (RIGHTLY_RES, scripts/research.mjs) ----------
// Mỗi câu trích phải khớp nguyên văn trong trang đã lưu (data/research/) hoặc văn bản bằng chứng RIGHTLY
// đã ghi trong khối; mỗi nguồn có URL http(s) và ngày đọc; không lộ email/SĐT chưa che.
{
  const resM = html.match(/\/\*RIGHTLY_RES_START\*\/window\.RIGHTLY_RES = ([\s\S]*?);\/\*RIGHTLY_RES_END\*\//);
  if (!resM) note(true, "Hồ sơ công ty: chưa chạy scripts/research.mjs --build (không có RIGHTLY_RES)");
  else {
    const RES = JSON.parse(resM[1]);
    const nrm = (s) => String(s ?? "").normalize("NFC").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    const emailRe = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
    const phoneRe = /(?:\+?84|0)(?:[\s.\-()]*\d){9,10}\b/;
    const bad = [];
    const rootHostF = (u) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
    let nBrief = 0, nClaims = 0, nSources = 0;
    for (const [opp, B] of Object.entries(RES.by_opp || {})) {
      nBrief++;
      const dir = path.join(ROOT, "data/research", opp);
      let pages = [];
      const pf = B.pages_file ? path.join(ROOT, B.pages_file) : null;
      if (pf && fs.existsSync(pf)) pages = JSON.parse(fs.readFileSync(pf, "utf8"));
      else if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter((x) => /^pages-.*\.json$/.test(x)).sort();
        if (files.length) pages = JSON.parse(fs.readFileSync(path.join(dir, files.at(-1)), "utf8"));
      }
      if (!pages.length) { bad.push(`${opp}: không có trang đã lưu để kiểm`); continue; }
      const pageMap = new Map();
      for (const p of pages) for (const k of [p.url, p.final_url]) if (k) { pageMap.set(k, p); pageMap.set(k.replace(/\/$/, ""), p); pageMap.set(k.replace(/\/$/, "") + "/", p); }
      const find = (url) => {
        for (const k of [url, url.replace(/\/$/, ""), url.replace(/\/$/, "") + "/"]) if (pageMap.has(k)) return pageMap.get(k);
        return null;
      };
      const rightly = new Map((B.rightly_evidence || []).map((r) => [r.url, r]));
      // Bằng chứng RIGHTLY lưu riêng trong data/research (evidence-*.json): câu trích từ tin tuyển dụng
      // đã thu vẫn phải khớp nguyên văn một bản ghi đã lưu, không chỉ nằm trong khối prototype.
      let evidence = [];
      const ef = B.evidence_file ? path.join(ROOT, B.evidence_file) : null;
      if (ef && fs.existsSync(ef)) evidence = JSON.parse(fs.readFileSync(ef, "utf8"));
      else if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter((x) => /^evidence-.*\.json$/.test(x)).sort();
        if (files.length) evidence = JSON.parse(fs.readFileSync(path.join(dir, files.at(-1)), "utf8"));
      }
      const evMap = new Map(evidence.map((r) => [r.url, r]));
      const official = (url) => (B.official_hosts || []).some((h) => { const x = String(h).toLowerCase(); return rootHostF(url) === x || rootHostF(url).endsWith("." + x); });
      const links = new Set();
      for (const sec of B.sections || []) {
        for (const cl of sec.claims || []) {
          nClaims++;
          if (!cl.text || cl.text.includes("!")) bad.push(`${opp}/${sec.key}: câu chữ rỗng hoặc có "!"`);
          if (emailRe.test(cl.text || "") || phoneRe.test(cl.text || "")) bad.push(`${opp}/${sec.key}: câu chữ còn email/SĐT chưa che`);
          if (cl.only_web !== (cl.origin === "web")) bad.push(`${opp}/${sec.key}: cờ "chỉ có web" lệch gốc`);
          if (!cl.sources?.length) bad.push(`${opp}/${sec.key}: khẳng định không có nguồn`);
          {
            const hay = nrm((cl.sources || []).map((s) => s.quote || "").join(" "));
            for (const n of String(cl.text || "").match(/\d+(?:[.,]\d+)*/g) || []) {
              const variants = [n, n.replace(/[.,]/g, ""), n.replace(/,/g, "."), n.replace(/\./g, ","), n.replace(/\s/g, "")];
              if (!variants.some((x) => hay.includes(x))) bad.push(`${opp}/${sec.key}: số "${n}" không có trong câu trích`);
            }
          }
          for (const s of cl.sources || []) {
            nSources++;
            links.add(s.url);
            if (!/^https?:\/\//.test(s.url || "")) bad.push(`${opp}/${sec.key}: nguồn không phải http(s)`);
            if (cl.origin === "web" && !official(s.url)) bad.push(`${opp}/${sec.key}: nguồn web không thuộc tên miền chính thức của công ty`);
            if (cl.origin === "rightly" && !rightly.has(s.url) && !evMap.has(s.url)) bad.push(`${opp}/${sec.key}: nguồn RIGHTLY không nằm trong bằng chứng của Cơ hội`);
            if (!s.fetched_at || Number.isNaN(Date.parse(s.fetched_at))) bad.push(`${opp}/${sec.key}: nguồn thiếu ngày đọc`);
            const q = String(s.quote || "");
            if (!q) { bad.push(`${opp}/${sec.key}: nguồn thiếu câu trích`); continue; }
            if (emailRe.test(q) || phoneRe.test(q)) bad.push(`${opp}/${sec.key}: câu trích còn email/SĐT chưa che`);
            const page = find(s.url), re = evMap.get(s.url) || rightly.get(s.url);
            const inPage = page?.text && nrm(page.text).includes(nrm(q));
            const inEvidence = re && nrm(re.text || re.evidence_text || "").includes(nrm(q));
            if (s.match === "page" && !inPage) bad.push(`${opp}/${sec.key}: nguồn ghi khớp trang nhưng câu trích không có trong trang đã lưu`);
            else if (s.match === "rightly" && !inEvidence) bad.push(`${opp}/${sec.key}: nguồn ghi RIGHTLY nhưng câu trích không có trong bằng chứng RIGHTLY đã lưu`);
            else if (s.match !== "page" && s.match !== "rightly" && !inPage && !inEvidence) bad.push(`${opp}/${sec.key}: câu trích không khớp nguyên văn trang đã lưu hoặc bằng chứng RIGHTLY đã lưu`);
          }
        }
      }
      for (const u of B.unknowns || []) if (emailRe.test(u) || phoneRe.test(u)) bad.push(`${opp}: điều chưa biết còn email/SĐT chưa che`);
      if (B.opening_angle?.text && (emailRe.test(B.opening_angle.text) || phoneRe.test(B.opening_angle.text))) bad.push(`${opp}: góc mở lời còn email/SĐT chưa che`);
      const ratio = B.origin_ratio || {};
      const rLinks = [...links].filter((u) => rightly.has(u)).length;
      if (ratio.total_links !== links.size || ratio.rightly_links !== rLinks) bad.push(`${opp}: tỷ lệ nguồn gốc ghi ${ratio.rightly_links}/${ratio.total_links}, tính lại ${rLinks}/${links.size}`);
    }
    note(bad.length === 0, "Hồ sơ công ty: mỗi câu trích khớp nguyên văn trang đã lưu hoặc bằng chứng RIGHTLY; nguồn http(s), có ngày đọc, không lộ email/SĐT",
      bad.length ? bad.slice(0, 4).join(" | ") : `${nBrief} công ty · ${nClaims} khẳng định · ${nSources} nguồn`);
    if (bad.length > 4) bad.slice(4).forEach((b) => fails.push(b));
  }
}

console.log(`\nTổng: ${nItems} thẻ, ${nQuotes} câu trích, ${nOpp} Cơ hội, ${nLinks} link.`);
if (fails.length) {
  console.error(`\n${fails.length} lỗi:`);
  for (const f of fails.slice(0, 30)) console.error("  - " + f);
  process.exit(1);
}
