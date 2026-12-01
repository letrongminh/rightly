#!/usr/bin/env node
// records.mjs — chạy đường L0 → L1 → L2 cho một nguồn và ghi kết quả ra data/<nguồn>/.
//
//   node scripts/records.mjs <nguồn> [--run <id>] [--quiet]
//
// Ghi ra (data/ không lên git):
//   records-<run>.json     bản ghi đã qua cổng L0 → L1
//   events-<run>.json      sự kiện đã qua cổng L1 → L2
//   quarantine-<run>.json  bản ghi / sự kiện bị giữ lại kèm lý do
//
// Mã thoát 0 chỉ khi mọi bản ghi và mọi sự kiện đều đúng lược đồ trong schemas/.

import fs from "node:fs";
import path from "node:path";
import {
  ROOT, loadConfigs, toEnvelopes, mapRecord, recordGate, extractEvents, eventGate,
  validate, stableStringify, cond,
} from "./lib/pipeline.mjs";

const say = (...a) => console.log(...a);
const err = (...a) => console.error(...a);

function parseArgs(argv) {
  const out = { source: null, run: null, quiet: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--run") out.run = argv[++i];
    else if (a === "--quiet") out.quiet = true;
    else if (!a.startsWith("--")) out.source = a;
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const all = loadConfigs(ROOT);
  const sources = args.source ? [args.source] : Object.keys(all.sources).sort();
  let failed = false;

  const schemas = {
    envelope: JSON.parse(fs.readFileSync(path.join(ROOT, "schemas/raw_envelope.schema.json"), "utf8")),
    record: JSON.parse(fs.readFileSync(path.join(ROOT, "schemas/source_record.schema.json"), "utf8")),
    event: JSON.parse(fs.readFileSync(path.join(ROOT, "schemas/event.schema.json"), "utf8")),
  };

  for (const src of sources) {
    const cfg = all.sources[src];
    if (!cfg) { err(`Không có cấu hình cho nguồn "${src}" (config/sources/).`); failed = true; continue; }
    const dir = path.join(ROOT, "data", src);
    const run = args.run || fs.readFileSync(path.join(dir, "latest.txt"), "utf8").trim();

    const { envelopes, kind, note, log } = toEnvelopes(src, run, ROOT);
    if (note) say(`  ! ${src}: ${note}`);

    const quarantine = [];
    const records = [];
    const recordsById = new Map();

    for (const env of envelopes) {
      const envErrs = validate(schemas.envelope, env);
      if (envErrs.length) { quarantine.push({ layer: "L0", reason: "schema_invalid", detail: envErrs.slice(0, 4), run }); continue; }
      let mapped;
      try {
        mapped = mapRecord(env, cfg.mapping);
      } catch (e) {
        quarantine.push({ layer: "L1", reason: "mapping_failed", detail: e.message, envelope_id: env.envelope_id, run });
        continue;
      }
      const { record } = mapped;
      const reasons = recordGate(record, schemas.record);
      // bộ lọc của nguồn: lý do nghiệp vụ (thiếu link, thiếu tổ chức, tin hết hiệu lực…)
      for (const f of cfg.mapping.filters || []) {
        if (cond(f.when, record)) reasons.push({ reason: f.reason, detail: "bộ lọc nguồn" });
      }
      if (reasons.length) { quarantine.push({ layer: "L1", reason: reasons[0].reason, detail: reasons.map((r) => r.detail || r.reason).flat().slice(0, 6), record_id: record.record_id, run }); continue; }
      records.push(record);
      recordsById.set(record.record_id, record);
    }

    const { events, quarantined } = extractEvents(records, cfg, all.eventTypes);
    quarantine.push(...quarantined.map((q) => ({ ...q, run })));
    const eventsOk = [];
    for (const ev of events) {
      const reasons = eventGate(ev, recordsById, schemas.event);
      if (reasons.length) { quarantine.push({ layer: "L2", reason: reasons[0].reason, detail: reasons.map((r) => r.detail).filter(Boolean).slice(0, 4), event_id: ev.event_id, run }); continue; }
      eventsOk.push(ev);
    }

    fs.writeFileSync(path.join(dir, `records-${run}.json`), JSON.stringify(records, null, 1));
    fs.writeFileSync(path.join(dir, `events-${run}.json`), JSON.stringify(eventsOk, null, 1));
    fs.writeFileSync(path.join(dir, `quarantine-${run}.json`), JSON.stringify(quarantine, null, 1));

    const byType = {};
    for (const e of eventsOk) byType[e.event_type] = (byType[e.event_type] || 0) + 1;
    const qByReason = {};
    for (const q of quarantine) qByReason[`${q.layer}/${q.reason}`] = (qByReason[`${q.layer}/${q.reason}`] || 0) + 1;

    say(`${src}  ·  run ${run}  ·  phong bì ${kind}`);
    say(`  bản ghi  ${records.length}/${envelopes.length} qua cổng`);
    say(`  sự kiện  ${eventsOk.length} (${Object.entries(byType).map(([k, v]) => `${k} ${v}`).join(", ") || "không có"})`);
    if (quarantine.length) say(`  cách ly  ${quarantine.length} (${Object.entries(qByReason).map(([k, v]) => `${k} ${v}`).join(", ")})`);
    if (records.length && !eventsOk.length) say(`  ! không có sự kiện nào: kiểm điều kiện "when" trong config/sources/${src}.json`);
    say(`  ghi      data/${src}/records-${run}.json, events-${run}.json, quarantine-${run}.json`);
    if (!args.quiet) say(`  nhật ký  ${log.actor || ""} ${log.finished || ""} | ${stableStringify(log.input || {}).slice(0, 160)}`);
    if (!records.length) failed = true;
  }
  if (failed) { err("Có nguồn không sinh được bản ghi — xem hàng cách ly ở trên."); process.exit(1); }
}

main();
