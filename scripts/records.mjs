#!/usr/bin/env node
// records.mjs — chạy đường L0 → L1 → L2 cho một nguồn và ghi kết quả ra data/<nguồn>/.
//
//   node scripts/records.mjs <nguồn> [--run <id>] [--quiet]
//   node scripts/records.mjs            (chạy cả 5 nguồn)
//
// Ghi ra (data/ không lên git):
//   records-<run>.json     bản ghi đã qua cổng L0 → L1
//   events-<run>.json      sự kiện đã qua cổng L1 → L2
//   quarantine-<run>.json  bản ghi / sự kiện bị giữ lại kèm lý do
//
// Mã thoát 0 chỉ khi mọi bản ghi và mọi sự kiện đều đúng lược đồ trong schemas/.

import fs from "node:fs";
import path from "node:path";
import { ROOT, loadConfigs, loadSource, validate, stableStringify } from "./lib/pipeline.mjs";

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

  for (const src of sources) {
    if (!all.sources[src]) { err(`Không có cấu hình cho nguồn "${src}" (config/sources/).`); failed = true; continue; }
    const dir = path.join(ROOT, "data", src);
    const run = args.run || fs.readFileSync(path.join(dir, "latest.txt"), "utf8").trim();
    const { envelopes, kind, note, log, records, events, quarantine, schemas } = loadSource(src, run, ROOT);
    if (note) say(`  ! ${src}: ${note}`);

    // Đối chiếu lại lần cuối với lược đồ trong schemas/: cổng ở pipeline.mjs đã kiểm, đây là
    // phép khẳng định độc lập trên đúng những gì sắp ghi ra đĩa.
    const schemaErrors = [];
    for (const r of records) for (const e of validate(schemas.record, r)) schemaErrors.push(`bản ghi ${r.external_id}: ${e}`);
    for (const ev of events) for (const e of validate(schemas.event, ev)) schemaErrors.push(`sự kiện ${ev.event_id}: ${e}`);

    fs.writeFileSync(path.join(dir, `records-${run}.json`), JSON.stringify(records, null, 1));
    fs.writeFileSync(path.join(dir, `events-${run}.json`), JSON.stringify(events, null, 1));
    fs.writeFileSync(path.join(dir, `quarantine-${run}.json`), JSON.stringify(quarantine, null, 1));

    const byType = {};
    for (const e of events) byType[e.event_type] = (byType[e.event_type] || 0) + 1;
    const qByReason = {};
    for (const q of quarantine) qByReason[`${q.layer}/${q.reason}`] = (qByReason[`${q.layer}/${q.reason}`] || 0) + 1;

    say(`${src}  ·  run ${run}  ·  phong bì ${kind}`);
    say(`  bản ghi  ${records.length}/${envelopes.length} qua cổng`);
    say(`  sự kiện  ${events.length} (${Object.entries(byType).map(([k, v]) => `${k} ${v}`).join(", ") || "không có"})`);
    say(`  lược đồ  ${records.length}/${records.length} bản ghi ${records[0]?.schema_version || ""} · ${events.length}/${events.length} sự kiện ${events[0]?.schema_version || ""}${schemaErrors.length ? ` · ${schemaErrors.length} LỖI` : ""}`);
    for (const e of schemaErrors.slice(0, 8)) err(`  ✗ ${e}`);
    if (quarantine.length) say(`  cách ly  ${quarantine.length} (${Object.entries(qByReason).map(([k, v]) => `${k} ${v}`).join(", ")})`);
    if (records.length && !events.length) say(`  ! không có sự kiện nào: kiểm điều kiện "when" trong config/sources/${src}.json`);
    say(`  ghi      data/${src}/records-${run}.json, events-${run}.json, quarantine-${run}.json`);
    if (!args.quiet) say(`  nhật ký  ${log.actor || ""} ${log.finished || ""} | ${stableStringify(log.input || {}).slice(0, 160)}`);
    if (!records.length) failed = true;
    if (schemaErrors.length) failed = true;
  }
  if (failed) { err("Có nguồn không sinh được bản ghi — xem hàng cách ly ở trên."); process.exit(1); }
}

main();
