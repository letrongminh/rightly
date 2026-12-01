#!/usr/bin/env node
// feed-build — dựng khối RIGHTLY_EXT và RIGHTLY_REG trong prototype/rightly.html từ sự kiện có kiểu (kien-truc/04 §10 bước 3–4).
//
// Dùng:
//   node scripts/feed-build.mjs              dựng cả 5 nguồn, gói mặc định
//   node scripts/feed-build.mjs --dry        chỉ in số đếm và hàng cách ly, không ghi file
//   PACK=agency-marketing node scripts/feed-build.mjs --dry
//
// Đầu vào: config/ (danh mục, công thức feed, bộ kiểm giọng, gói, bản khai nguồn), config/selection/<nguồn>.json (người chọn),
// data/<nguồn>/ (lần chạy mới nhất, gitignore). Thay ext-import.mjs: không còn đoạn văn viết tay; tiêu đề lắp từ mẫu,
// "Liên quan tới bạn" là luật đã khớp, hạn Cơ hội lấy từ ngày có kiểu.

import fs from "node:fs";
import path from "node:path";
import { ROOT, SNAP, SOURCES, COLORS, loadSource, loadConfigs, groupStories, renderCard, matchRules, resolveParams, voiceLint, vnDate, ageDays } from "./lib/pipeline.mjs";

const DRY = process.argv.includes("--dry");
const all = loadConfigs(ROOT);
const PACK_ID = process.env.PACK || all.packs.default;
const pack = all.packs.packs[PACK_ID];
if (!pack) throw new Error(`Không có gói "${PACK_ID}" trong config/packs.json`);
const T = all.eventTypes.types;
const latest = (src) => fs.readFileSync(path.join(ROOT, `data/${src}/latest.txt`), "utf8").trim();
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
const DEADLINE_FIELDS = new Set(["dates.expires_at", "dates.deadline_at"]);

const ext = {};
const quarantineAll = [];
const summary = [];

for (const src of SOURCES) {
  const run = latest(src);
  const { cfg, log, records, events, recordsById, quarantine } = loadSource(src, run, ROOT);
  const sel = JSON.parse(fs.readFileSync(path.join(ROOT, `config/selection/${src}.json`), "utf8"));
  if (sel.run !== run) throw new Error(`${src}: bản chọn dành cho lần chạy ${sel.run}, lần chạy mới nhất là ${run}. Chọn lại trước khi dựng.`);
  const recByExt = new Map(records.map((r) => [r.external_id, r]));
  const evByRecord = new Map();
  for (const e of events) for (const ev of e.evidence) { if (!evByRecord.has(ev.record_id)) evByRecord.set(ev.record_id, []); evByRecord.get(ev.record_id).push(e); }
  const enabled = new Set(pack.enabled_event_types);
  const items = [], rel = [], topics = [], decisions = [], usedEvents = new Map(), usedRecords = new Map();
  const q = (o) => quarantineAll.push({ source: src, ...o });
  quarantine.forEach((x) => q({ ...x, stage: "records" }));

  const keepRecord = (r) => usedRecords.set(r.record_id, { url: r.url, link_status: r.link_status, lookup_hint: r.lookup_hint, dates: r.dates, title: r.title, org: r.org });

  // Chủ đề Nỗi đau (Reddit): giữ hình dạng module RT; câu trích là bản dịch (origin translated), có bài gốc kèm link
  for (const t of enabled.has("discussion") ? sel.topics || [] : []) {   // gói không bật "discussion" thì không có chủ đề Nỗi đau
    const errs = [];
    const qs = t.quotes.map((x) => {
      const r = recByExt.get(x.id);
      if (!r) throw new Error(`${src}: không thấy bản ghi ${x.id}`);
      if (!r.url || !r.dates.published_at) throw new Error(`${src}/${x.id} thiếu link hoặc ngày (điều #2)`);
      for (const e of voiceLint(x.text, all.voiceLint, { maxWords: false })) errs.push(`bản dịch ${x.id}: ${e}`);
      keepRecord(r);
      (evByRecord.get(r.record_id) || []).forEach((e) => usedEvents.set(e.event_id, e));
      const orig = [r.title, r.text].filter(Boolean).join(" — ");
      return { text: x.text, origin: "translated", record_id: r.record_id, span: [0, Math.min(240, orig.length)], needType: x.needType, orig: cut(orig, 240), url: r.url, date: vnDate(r.dates.published_at), days: ageDays(r.dates.published_at),
        community: r.attrs?.community, upvotes: r.metrics?.upvotes, comments: r.metrics?.comments };
    });
    if (errs.length) { q({ stage: "feed", topic: t.slug, reasons: errs }); continue; }
    topics.push({ slug: t.slug, name: t.name, pain: t.pain, quotes: qs, mentions: t.mentions || [],
      stats: { posts: qs.length, comments: qs.reduce((a, x) => a + (x.comments || 0), 0), upvotes: qs.reduce((a, x) => a + (x.upvotes || 0), 0),
        communities: [...new Set(qs.map((x) => x.community))], newest: Math.min(...qs.map((x) => x.days)) } });
  }

  // Tin: mỗi mục chọn = một thực thể = một thẻ (câu chuyện mạnh nhất của thực thể)
  (sel.entries || []).forEach((entry, k) => {
    const recs = entry.ids.map((id) => { const r = recByExt.get(id); if (!r) throw new Error(`${src}: không thấy bản ghi ${id} trong lần chạy ${run}`); return r; });
    const evs = [...new Map(recs.flatMap((r) => evByRecord.get(r.record_id) || []).map((e) => [e.event_id, e])).values()].filter((e) => enabled.has(e.event_type));
    if (!evs.length) { q({ stage: "feed", entity: entry.entity, reasons: [`gói ${PACK_ID} không bật kiểu sự kiện của mục này`] }); return; }
    const tags = entry.tags || [];
    const matchedFor = (list) => [...new Map(list.flatMap((e) => matchRules(pack, all.eventTypes, tags, e.event_type)).map((m) => [m.id, m])).values()];
    const stories = groupStories(evs, all.feed, all.eventTypes, {
      subjectOf: () => entry.entity, subjectObject: () => evs[0].subject, sourceOf: () => src, tier: cfg.spec.tier,
      relevanceOf: (ch) => (matchedFor(ch).length ? 1 : 0) });
    const story = stories[0];
    const storyEvents = evs.filter((e) => story.occurrence_ids.includes(e.event_id));
    const matched = matchedFor(storyEvents);
    const extraLinks = (entry.extra || []).map((x) => {
      const d = path.join(ROOT, `data/${x.src}`), rid = fs.readFileSync(path.join(d, "latest.txt"), "utf8").trim();
      const r = JSON.parse(fs.readFileSync(path.join(d, `normalized-${rid}.json`), "utf8")).find((y) => y.external_id === x.id);
      if (!r?.url) throw new Error(`Link chéo ${x.src}/${x.id} không có trong lần chạy ${rid}`);
      return { label: `${all.sources[x.src]?.card?.outlet || x.src} · ${r.title || r.page_name || r.package}`, url: r.url };
    });
    const color = COLORS[k % COLORS.length];
    const { item, errors } = renderCard(story, { sourceCfg: cfg, eventTypes: all.eventTypes, recordsById, events: evs, entity: { slug: entry.entity, name: entry.name },
      matched, overrides: entry.overrides, extraLinks, observedAt: log.finished, voiceLint: all.voiceLint, color, linkRecords: recs });
    for (const r of recs) {
      if (!r.url || !(r.dates.published_at || r.dates.starts_at)) errors.push(`bản ghi ${r.external_id} thiếu link hoặc ngày (điều #2)`);
      // link_status là dữ liệu (kien-truc/04 §2.2): nguồn lên feed chỉ nhận verified, hoặc no_permalink có hướng dẫn tra
      if (cfg.feed !== false && !(r.link_status === "verified" || (r.link_status === "no_permalink" && r.lookup_hint))) errors.push(`bản ghi ${r.external_id}: link ${r.link_status}${r.link_status === "no_permalink" ? " không có hướng dẫn tra" : ""} (điều #2)`);
    }
    if (errors.length) { q({ stage: "feed", entity: entry.entity, reasons: errors }); return; }
    recs.forEach(keepRecord);
    storyEvents.forEach((e) => usedEvents.set(e.event_id, e));
    const id = `${src}${k + 1}`;
    Object.assign(item, { id, lane: entry.lane || item.lane, records: recs.map((r) => r.record_id) });
    items.push(item);
    // Dòng "Liên quan tới bạn": chữ là tiêu đề mẫu; lý do là luật đã khớp (không viết văn)
    if (matched.length) rel.push({ id, kind: matched[0].kind, text: item.what, match: `Khớp: ${matched.map((m) => m.label).join(" · ")}`, rules: matched.map((m) => m.id) });

    // Cơ hội: luật của kiểu sự kiện, gói chỉ được thu hẹp (tắt hoặc rút ngắn), người chỉ viết thư mời
    if (!entry.opp) return;
    const lead = storyEvents.find((e) => e.event_id === story.lead_occurrence_id);
    const rule = T[lead.event_type].opportunity || {};
    const po = pack.opportunity || {};
    const why = [];
    if (!rule.create) why.push(`kiểu ${lead.event_type} không tạo Cơ hội`);
    if (po.enabled_event_types && !po.enabled_event_types.includes(lead.event_type)) why.push(`gói ${PACK_ID} tắt Cơ hội cho ${lead.event_type}`);
    // Cơ hội chỉ cho công ty thuộc nhóm khách đã khai (AGENTS.md §7): gói không khai nhóm khách thì không tạo Cơ hội
    if (!po.require_subject_tags_any?.length) why.push(`gói ${PACK_ID} chưa khai nhóm khách`);
    else if (!po.require_subject_tags_any.some((t) => tags.includes(t))) why.push("công ty không thuộc nhóm khách đã khai");
    const field = (rule.deadline_from || "").replace(/^dates\./, "");
    const vals = recs.map((r) => r.dates[field]).filter(Boolean).sort();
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
    if (why.length) { console.log(`  · ${src}/${entry.entity}: không thành Cơ hội — ${why.join("; ")}`); return; }
    const d = cfg.card.decision;
    const role = `${T[lead.event_type].reason.label} · ${cfg.card.outlet}`;
    const fitWhy = matched.map((m) => m.label).join(" · ");
    const lint = [role, fitWhy, item.what].flatMap((s) => voiceLint(s, all.voiceLint, { maxWords: false }))
      .concat(voiceLint(entry.opp.draft, all.voiceLint, { maxWords: false }).map((e) => `thư mời: ${e}`));
    if (lint.length) { q({ stage: "decision", entity: entry.entity, reasons: lint }); return; }
    item.opp = `${src}o${k + 1}`;
    decisions.push({ id: item.opp, tier: cfg.spec.tier, eventSrc: d.event_source, platform: d.platform, eventDays, deadlineDays,
      deadlineFrom: base && DEADLINE_FIELDS.has(rule.deadline_from) ? rule.deadline_from : `${base ? rule.deadline_from : "occurred_at"} + ${rule.fallback_days} ngày`, offer: d.offer, offerHelp: true, triggerStrength: lead.strength, otherEvents: story.n_events - 1, confidence: entry.opp.confidence ?? 0.6,
      channel: d.channel, color, riskNote: d.risk_note, drafts: [{ style: "honest_pitch", k: null, text: entry.opp.draft }],
      who: entry.name, role, eventText: item.what, fit: entry.opp.fit, fitOrigin: entry.opp.fit_origin || "editor", fitWhy, rules: matched.map((m) => m.id), event_id: lead.event_id });
  });

  const spec = { ...cfg.spec, params: resolveParams(cfg.spec.params, log) };
  ext[src] = {
    asOf: vnDate(log.finished),
    run: { id: log.run_id, actor: log.actor || null, build: log.build || null, origin: log.origin || null, finished: log.finished, fetched: log.fetched, valid: log.valid, duplicates: log.duplicates, cost_usd: log.cost_usd, cleanup: log.provider_cleanup },
    source: cfg.source, spec, feed: cfg.feed !== false, pack: PACK_ID, items, rel, topics, decisions,
    events: [...usedEvents.values()].map((e) => ({ event_id: e.event_id, event_type: e.event_type, subject: e.subject, occurred_at: e.occurred_at, strength: e.strength, fields: e.fields, evidence: e.evidence.map((x) => ({ record_id: x.record_id, span: x.span })) })),
    records: Object.fromEntries(usedRecords),
  };
  summary.push(`${src.padEnd(7)} bản ghi ${records.length} · sự kiện ${events.length} · thẻ ${items.length} · chủ đề ${topics.length} · Cơ hội ${decisions.length} · cách ly (thẻ) ${quarantineAll.filter((x) => x.source === src && x.stage !== "records").length}`);
}

const reg = { version: `reg@${all.eventTypes.version || ""}`, pack: PACK_ID,
  event_types: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { status: v.status, reason: v.reason, template: v.template, facts: v.facts, field_labels: v.field_labels, story_window_days: v.story_window_days, opportunity: v.opportunity }])),
  feed: all.feed, voice_lint: all.voiceLint, packs: all.packs };

console.log(`Gói: ${PACK_ID} (${pack.name})`);
summary.forEach((s) => console.log("  " + s));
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
