#!/usr/bin/env node
// feed-build — dựng khối RIGHTLY_EXT và RIGHTLY_REG trong prototype/rightly.html từ sự kiện có kiểu (kien-truc/04 §10 bước 3–4).
//
// Dùng:
//   node scripts/feed-build.mjs              dựng mọi nguồn trong SOURCES, gói mặc định
//   node scripts/feed-build.mjs --dry        chỉ in số đếm và hàng cách ly, không ghi file
//   PACK=agency-marketing node scripts/feed-build.mjs --dry
//
// Đầu vào: config/ (danh mục, công thức feed, bộ kiểm giọng, gói, bản khai nguồn), config/selection/<nguồn>.json (người chọn),
// data/<nguồn>/ (lần chạy mới nhất, gitignore). Không còn đoạn văn viết tay; tiêu đề lắp từ mẫu, "Liên quan tới bạn" là luật
// đã khớp, hạn Cơ hội lấy từ ngày có kiểu.
//
// Câu chuyện gom CHÉO NGUỒN (kien-truc/04 §2.5): các mục chọn cùng thực thể (cùng slug, do người duyệt) ở mọi nguồn nối thành
// một câu chuyện, một thẻ. Thẻ thuộc khối của nguồn có sự kiện mạnh nhất; link của mỗi bản ghi dùng nhãn của chính nguồn đó.

import fs from "node:fs";
import path from "node:path";
import { ROOT, SNAP, dataSources, COLORS, loadSource, loadConfigs, groupStories, renderCard, matchRules, resolveParams, voiceLint, vnDate, ageDays } from "./lib/pipeline.mjs";

const DRY = process.argv.includes("--dry");
const all = loadConfigs(ROOT);
const PACK_ID = process.env.PACK || all.packs.default;
const pack = all.packs.packs[PACK_ID];
if (!pack) throw new Error(`Không có gói "${PACK_ID}" trong config/packs.json`);
const T = all.eventTypes.types;
const latest = (src) => fs.readFileSync(path.join(ROOT, `data/${src}/latest.txt`), "utf8").trim();
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
const DEADLINE_FIELDS = new Set(["dates.expires_at", "dates.deadline_at"]);
const enabled = new Set(pack.enabled_event_types);
// Chỉ dựng nguồn có dữ liệu VÀ có bản chọn của người; nguồn AI News chưa có bản chọn thì bỏ qua.
const BUILD_SOURCES = dataSources(ROOT).filter((src) => fs.existsSync(path.join(ROOT, `config/selection/${src}.json`)));

const quarantineAll = [];
const q = (src, o) => quarantineAll.push({ source: src, ...o });

// ---------- lượt 1: nạp mọi nguồn ----------
const S = {};
for (const src of BUILD_SOURCES) {
  const run = latest(src);
  const loaded = loadSource(src, run, ROOT);
  const sel = JSON.parse(fs.readFileSync(path.join(ROOT, `config/selection/${src}.json`), "utf8"));
  if (sel.run !== run) throw new Error(`${src}: bản chọn dành cho lần chạy ${sel.run}, lần chạy mới nhất là ${run}. Chọn lại trước khi dựng.`);
  const recByExt = new Map(loaded.records.map((r) => [r.external_id, r]));
  const evByRecord = new Map();
  for (const e of loaded.events) for (const ev of e.evidence) { if (!evByRecord.has(ev.record_id)) evByRecord.set(ev.record_id, []); evByRecord.get(ev.record_id).push(e); }
  S[src] = { ...loaded, run, sel, recByExt, evByRecord, items: [], rel: [], topics: [], decisions: [], usedEvents: new Map(), usedRecords: new Map() };
  loaded.quarantine.forEach((x) => q(src, { ...x, stage: "records" }));
}
const keepRecord = (r) => S[r.source_id].usedRecords.set(r.record_id, { url: r.url, link_status: r.link_status, lookup_hint: r.lookup_hint, dates: r.dates, title: r.title, org: r.org });
const keepEvent = (src, e) => S[src].usedEvents.set(e.event_id, e);

// ---------- chủ đề Nỗi đau (Reddit): giữ hình dạng module RT ----------
for (const src of BUILD_SOURCES) {
  const st = S[src];
  for (const t of enabled.has("discussion") ? st.sel.topics || [] : []) {   // gói không bật "discussion" thì không có chủ đề Nỗi đau
    const errs = [];
    const qs = t.quotes.map((x) => {
      const r = st.recByExt.get(x.id);
      if (!r) throw new Error(`${src}: không thấy bản ghi ${x.id}`);
      if (!r.url || !r.dates.published_at) throw new Error(`${src}/${x.id} thiếu link hoặc ngày (điều #2)`);
      for (const e of voiceLint(x.text, all.voiceLint, { maxWords: false })) errs.push(`bản dịch ${x.id}: ${e}`);
      keepRecord(r);
      (st.evByRecord.get(r.record_id) || []).forEach((e) => keepEvent(src, e));
      const orig = [r.title, r.text].filter(Boolean).join(" — ");
      return { text: x.text, origin: "translated", record_id: r.record_id, span: [0, Math.min(240, orig.length)], needType: x.needType, orig: cut(orig, 240), url: r.url, date: vnDate(r.dates.published_at), days: ageDays(r.dates.published_at),
        community: r.attrs?.community, upvotes: r.metrics?.upvotes, comments: r.metrics?.comments };
    });
    if (errs.length) { q(src, { stage: "feed", topic: t.slug, reasons: errs }); continue; }
    st.topics.push({ slug: t.slug, name: t.name, pain: t.pain, quotes: qs, mentions: t.mentions || [],
      stats: { posts: qs.length, comments: qs.reduce((a, x) => a + (x.comments || 0), 0), upvotes: qs.reduce((a, x) => a + (x.upvotes || 0), 0),
        communities: [...new Set(qs.map((x) => x.community))], newest: Math.min(...qs.map((x) => x.days)) } });
  }
}

// ---------- lượt 2: gom mục chọn theo thực thể trên mọi nguồn ----------
const groups = new Map();   // slug → [{src, entry, k}]
for (const src of BUILD_SOURCES) (S[src].sel.entries || []).forEach((entry, k) => {
  if (!groups.has(entry.entity)) groups.set(entry.entity, []);
  groups.get(entry.entity).push({ src, entry, k });
});

let colorIdx = 0;
for (const [slug, allMembers] of groups) {
  // Nguồn không lên feed (vd G2: link chưa kiểm được) không được đi nhờ thẻ của nguồn lên feed (điều #2)
  const onFeed = allMembers.filter((m) => S[m.src].cfg.feed !== false);
  const members = onFeed.length ? onFeed : allMembers;
  for (const m of allMembers.filter((x) => !members.includes(x))) q(m.src, { stage: "feed", entity: slug, reasons: [`bản ghi ${m.entry.ids.join(", ")} thuộc nguồn không lên feed, không gộp vào thẻ ${slug}`] });
  const srcOfEvent = new Map(), srcOfRecord = new Map();
  const recs = [], evMap = new Map();
  for (const m of members) {
    const st = S[m.src];
    for (const id of m.entry.ids) {
      const r = st.recByExt.get(id);
      if (!r) throw new Error(`${m.src}: không thấy bản ghi ${id} trong lần chạy ${st.run}`);
      recs.push(r); srcOfRecord.set(r.record_id, m.src);
      for (const e of st.evByRecord.get(r.record_id) || []) if (enabled.has(e.event_type)) { evMap.set(e.event_id, e); srcOfEvent.set(e.event_id, m.src); }
    }
  }
  const evs = [...evMap.values()];
  const first = members[0];
  if (!evs.length) { q(first.src, { stage: "feed", entity: slug, reasons: [`gói ${PACK_ID} không bật kiểu sự kiện của mục này`] }); continue; }
  const tags = [...new Set(members.flatMap((m) => m.entry.tags || []))];
  const name = first.entry.name;
  const matchedFor = (list) => [...new Map(list.flatMap((e) => matchRules(pack, all.eventTypes, tags, e.event_type)).map((m) => [m.id, m])).values()];
  const recordsById = new Map(recs.map((r) => [r.record_id, r]));
  const stories = groupStories(evs, all.feed, all.eventTypes, {
    subjectOf: () => slug, subjectObject: () => evs[0].subject, sourceOf: (e) => srcOfEvent.get(e.event_id),
    tier: S[first.src].cfg.spec.tier, relevanceOf: (ch) => (matchedFor(ch).length ? 1 : 0) });
  const story = stories[0];
  const storyEvents = evs.filter((e) => story.occurrence_ids.includes(e.event_id));
  // Một chủ thể một thẻ: các câu chuyện khác của cùng thực thể (cách xa quá cửa sổ gom) không lên feed — ghi lý do, không bỏ im lặng
  for (const other of stories.slice(1)) q(srcOfEvent.get(other.lead_occurrence_id), { stage: "feed", entity: slug, reasons: [`câu chuyện ${other.story_id} (${other.n_events} sự kiện) không phải câu chuyện mạnh nhất của ${slug}; chỉ hiện một thẻ`] });
  const lead = storyEvents.find((e) => e.event_id === story.lead_occurrence_id);
  const leadSrc = srcOfEvent.get(lead.event_id);
  const owner = members.find((m) => m.src === leadSrc) || first;
  const cfg = S[leadSrc].cfg;
  const matched = matchedFor(storyEvents);
  const storySrcs = [...new Set(storyEvents.map((e) => srcOfEvent.get(e.event_id)))];
  const storyRecs = recs.filter((r) => storyEvents.some((e) => e.evidence.some((x) => x.record_id === r.record_id)));
  const extraLinks = members.flatMap((m) => m.entry.extra || []).map((x) => {
    const d = path.join(ROOT, `data/${x.src}`), rid = fs.readFileSync(path.join(d, "latest.txt"), "utf8").trim();
    const r = JSON.parse(fs.readFileSync(path.join(d, `normalized-${rid}.json`), "utf8")).find((y) => y.external_id === x.id);
    if (!r?.url) throw new Error(`Link chéo ${x.src}/${x.id} không có trong lần chạy ${rid}`);
    return { label: `${all.sources[x.src]?.card?.outlet || x.src} · ${r.title || r.page_name || r.package}`, url: r.url };
  });
  const color = COLORS[colorIdx++ % COLORS.length];
  const { item, errors } = renderCard(story, { sourceCfg: cfg, eventTypes: all.eventTypes, recordsById, events: evs, entity: { slug, name },
    matched, overrides: members.flatMap((m) => m.entry.overrides || []), extraLinks, observedAt: S[leadSrc].log.finished, voiceLint: all.voiceLint, color,
    linkRecords: storyRecs, cardFor: (r) => S[srcOfRecord.get(r.record_id)].cfg.card });
  for (const r of storyRecs) {
    const rcfg = S[srcOfRecord.get(r.record_id)].cfg;
    if (!r.url || !(r.dates.published_at || r.dates.starts_at)) errors.push(`bản ghi ${r.external_id} thiếu link hoặc ngày (điều #2)`);
    // link_status là dữ liệu (kien-truc/04 §2.2): nguồn lên feed chỉ nhận verified, hoặc no_permalink có hướng dẫn tra
    if (rcfg.feed !== false && !(r.link_status === "verified" || (r.link_status === "no_permalink" && r.lookup_hint))) errors.push(`bản ghi ${r.external_id}: link ${r.link_status}${r.link_status === "no_permalink" ? " không có hướng dẫn tra" : ""} (điều #2)`);
  }
  if (errors.length) { q(leadSrc, { stage: "feed", entity: slug, reasons: errors }); continue; }
  storyRecs.forEach(keepRecord);
  storyEvents.forEach((e) => keepEvent(srcOfEvent.get(e.event_id), e));
  const st = S[leadSrc];
  const id = `${cfg.id_prefix || leadSrc}${owner.k + 1}`;   // id_prefix tránh trùng mã với tin nhập tay trong prototype (vd X: "xt")
  Object.assign(item, { id, lane: owner.entry.lane || item.lane, records: storyRecs.map((r) => r.record_id), src: storySrcs });
  st.items.push(item);
  // Dòng "Liên quan tới bạn": chữ là tiêu đề mẫu; lý do là luật đã khớp (không viết văn)
  if (matched.length) st.rel.push({ id, kind: matched[0].kind, text: item.what, match: `Khớp: ${matched.map((m) => m.label).join(" · ")}`, rules: matched.map((m) => m.id) });

  // Cơ hội: luật của kiểu sự kiện, gói chỉ được thu hẹp, người chỉ viết thư mời
  const oppEntry = (members.find((m) => m.src === leadSrc && m.entry.opp) || members.find((m) => m.entry.opp))?.entry;
  if (!oppEntry) continue;
  const rule = T[lead.event_type].opportunity || {};
  const po = pack.opportunity || {};
  const why = [];
  if (!rule.create) why.push(`kiểu ${lead.event_type} không tạo Cơ hội`);
  if (po.enabled_event_types && !po.enabled_event_types.includes(lead.event_type)) why.push(`gói ${PACK_ID} tắt Cơ hội cho ${lead.event_type}`);
  // Cơ hội chỉ cho công ty thuộc nhóm khách đã khai (AGENTS.md §7): gói không khai nhóm khách thì không tạo Cơ hội
  if (!po.require_subject_tags_any?.length) why.push(`gói ${PACK_ID} chưa khai nhóm khách`);
  else if (!po.require_subject_tags_any.some((t) => tags.includes(t))) why.push("công ty không thuộc nhóm khách đã khai");
  const field = (rule.deadline_from || "").replace(/^dates\./, "");
  const vals = storyRecs.map((r) => r.dates[field]).filter(Boolean).sort();
  const base = vals.length ? (rule.deadline_pick === "max" ? vals[vals.length - 1] : vals[0]) : null;
  const eventDays = ageDays(lead.occurred_at);
  if (rule.max_event_age_days != null && eventDays > rule.max_event_age_days) why.push(`sự kiện đã ${eventDays} ngày (> ${rule.max_event_age_days})`);
  let deadline = null;
  if (base && DEADLINE_FIELDS.has(rule.deadline_from)) deadline = new Date(base);
  else if (base) deadline = new Date(new Date(base).getTime() + rule.fallback_days * 864e5);
  else if (rule.fallback_days) deadline = new Date(new Date(lead.occurred_at).getTime() + rule.fallback_days * 864e5);
  if (!deadline) why.push("không có ngày có kiểu để tính hạn");
  let deadlineDays = deadline ? Math.ceil((deadline - SNAP) / 864e5) : null;
  // Gói chỉ được thu hẹp: cửa sổ hành động tính từ ngày sự kiện, không dài hơn luật của kiểu sự kiện
  if (deadlineDays != null && po.window_days_from_event != null) deadlineDays = Math.min(deadlineDays, po.window_days_from_event - eventDays);
  if (deadlineDays != null && deadlineDays < 1) why.push(`đã quá hạn (${deadlineDays} ngày)`);
  if (why.length) { console.log(`  · ${leadSrc}/${slug}: không thành Cơ hội — ${why.join("; ")}`); continue; }
  const d = cfg.card.decision;
  const role = `${T[lead.event_type].reason.label} · ${cfg.card.outlet}`;
  const fitWhy = matched.map((m) => m.label).join(" · ");
  const lint = [role, fitWhy, item.what].flatMap((s) => voiceLint(s, all.voiceLint, { maxWords: false }))
    .concat(voiceLint(oppEntry.opp.draft, all.voiceLint, { maxWords: false }).map((e) => `thư mời: ${e}`));
  if (lint.length) { q(leadSrc, { stage: "decision", entity: slug, reasons: lint }); continue; }
  item.opp = `${leadSrc}o${owner.k + 1}`;
  st.decisions.push({ id: item.opp, tier: cfg.spec.tier, eventSrc: d.event_source, platform: d.platform, eventDays, deadlineDays,
    deadlineFrom: base && DEADLINE_FIELDS.has(rule.deadline_from) ? rule.deadline_from : `${base ? rule.deadline_from : "occurred_at"} + ${rule.fallback_days} ngày`,
    offer: d.offer, offerHelp: true, triggerStrength: lead.strength, otherEvents: story.n_events - 1, confidence: oppEntry.opp.confidence ?? 0.6,
    channel: d.channel, color, riskNote: d.risk_note, drafts: [{ style: "honest_pitch", k: null, text: oppEntry.opp.draft }],
    who: name, role, eventText: item.what, fit: oppEntry.opp.fit, fitOrigin: oppEntry.opp.fit_origin || "editor", fitWhy, rules: matched.map((m) => m.id), event_id: lead.event_id });
}

// ---------- ghi khối ----------
const ext = {};
const summary = [];
for (const src of BUILD_SOURCES) {
  const st = S[src], cfg = st.cfg, log = st.log;
  const spec = cfg.spec && cfg.spec.admin !== false ? { ...cfg.spec, params: resolveParams(cfg.spec.params, log) } : null;   // bản khai quản trị sinh từ config/sources/<nguồn>.json
  ext[src] = {
    asOf: vnDate(log.finished),
    run: { id: log.run_id, actor: log.actor || null, build: log.build || null, origin: log.origin || null, finished: log.finished, fetched: log.fetched, valid: log.valid, duplicates: log.duplicates, cost_usd: log.cost_usd, cleanup: log.provider_cleanup },
    source: cfg.source, spec, feed: cfg.feed !== false, pack: PACK_ID, items: st.items, rel: st.rel, topics: st.topics, decisions: st.decisions,
    events: [...st.usedEvents.values()].map((e) => ({ event_id: e.event_id, event_type: e.event_type, subject: e.subject, occurred_at: e.occurred_at, strength: e.strength, fields: e.fields, evidence: e.evidence.map((x) => ({ record_id: x.record_id, span: x.span })) })),
    records: Object.fromEntries(st.usedRecords),
    // Số đếm từng tầng cho sơ đồ dữ liệu ở trang quản trị (#qt-he-thong): chỉ đếm, không thêm dữ liệu mới
    stats: { envelopes: st.envelopes.length, records: st.records.length, events: st.events.length, selected_records: (st.sel.entries || []).length, selected_topics: (st.sel.topics || []).length,
      items: st.items.length, topics: st.topics.length, decisions: st.decisions.length,
      quarantine: Object.entries(quarantineAll.filter((x) => x.source === src).reduce((a, x) => { const k = `${x.layer || x.stage}·${x.reason || "voice_lint"}`; a[k] = (a[k] || 0) + 1; return a; }, {})).map(([k, n]) => ({ k, n })) },
  };
  summary.push(`${src.padEnd(7)} bản ghi ${st.records.length} · sự kiện ${st.events.length} · thẻ ${st.items.length} · chủ đề ${st.topics.length} · Cơ hội ${st.decisions.length} · cách ly (thẻ) ${quarantineAll.filter((x) => x.source === src && x.stage !== "records").length}`);
}

const reg = { version: `reg@${all.eventTypes.version || ""}`, pack: PACK_ID,
  event_types: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { status: v.status, reason: v.reason, template: v.template, facts: v.facts, field_labels: v.field_labels, story_window_days: v.story_window_days, opportunity: v.opportunity }])),
  feed: all.feed, voice_lint: all.voiceLint, packs: all.packs };

console.log(`Gói: ${PACK_ID} (${pack.name})`);
summary.forEach((s) => console.log("  " + s));
const multi = Object.values(ext).flatMap((b) => b.items).filter((i) => i.src.length > 1 || i.story?.n_events > 1);
if (multi.length) console.log(`Câu chuyện nhiều sự kiện: ${multi.map((i) => `${i.name} (${i.story.n_events} sự kiện, ${i.src.join("+")})`).join(" · ")}`);
const qFeed = quarantineAll.filter((x) => x.stage !== "records");
if (qFeed.length) { console.log("Cách ly ở bước thẻ / Cơ hội:"); qFeed.forEach((x) => console.log(`  - ${x.source}/${x.entity || x.topic}: ${x.reasons.join("; ")}`)); }

if (!DRY) {
  const html = path.join(ROOT, "prototype/rightly.html");
  let s = fs.readFileSync(html, "utf8");
  const reExt = /\/\*RIGHTLY_EXT_START\*\/window\.RIGHTLY_EXT = [\s\S]*?;\/\*RIGHTLY_EXT_END\*\//;
  if (!reExt.test(s)) throw new Error("Không thấy khối RIGHTLY_EXT trong rightly.html");
  s = s.replace(reExt, () => `/*RIGHTLY_EXT_START*/window.RIGHTLY_EXT = ${JSON.stringify(ext)};/*RIGHTLY_EXT_END*/`);
  const regBlock = `/*RIGHTLY_REG_START*/window.RIGHTLY_REG = ${JSON.stringify(reg)};/*RIGHTLY_REG_END*/`;
  const reReg = /\/\*RIGHTLY_REG_START\*\/[\s\S]*?\/\*RIGHTLY_REG_END\*\//;
  s = reReg.test(s) ? s.replace(reReg, () => regBlock) : s.replace("/*RIGHTLY_EXT_END*/", () => `/*RIGHTLY_EXT_END*/\n${regBlock}`);
  fs.writeFileSync(html, s);
  fs.writeFileSync(path.join(ROOT, "data/feed-quarantine.json"), JSON.stringify(quarantineAll, null, 1));
  console.log("Đã ghi RIGHTLY_EXT, RIGHTLY_REG vào prototype/rightly.html · hàng cách ly: data/feed-quarantine.json");
}
