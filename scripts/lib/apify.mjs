// Dùng chung cho các script nguồn chạy qua Apify (prd/06: điều #5 bí mật phía server, kiến trúc §5.5 xoá dữ liệu ở bên trung gian).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");

export function token(){
  if (process.env.APIFY_TOKEN) return process.env.APIFY_TOKEN.trim();
  const f = path.join(os.homedir(), ".config/rightly/apify.env");
  if (fs.existsSync(f)) {
    const m = fs.readFileSync(f, "utf8").match(/^\s*APIFY_TOKEN\s*=\s*(\S+)/m);
    if (m) return m[1].replace(/^["']|["']$/g, "");
  }
  console.error("Chưa có token Apify (~/.config/rightly/apify.env hoặc APIFY_TOKEN). Không dán token vào chat.");
  process.exit(2);
}

export async function api(p, opt = {}, tok){
  const r = await fetch(`https://api.apify.com/v2${p}`, { ...opt, headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}`, ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(`${opt.method || "GET"} ${p} → ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.status === 204 ? null : r.json();
}

// Chạy một actor đã ghim build, có trần chi phí và trần số kết quả; trả về {items, run}
export async function runActor({ actor, build, input, maxUsd, maxItems, label }, tok){
  const qs = new URLSearchParams({ build, maxTotalChargeUsd: String(maxUsd) });
  if (maxItems) qs.set("maxItems", String(maxItems));
  const run = (await api(`/acts/${actor}/runs?${qs}`, { method: "POST", body: JSON.stringify(input) }, tok)).data;
  let st = run;
  while (["READY", "RUNNING"].includes(st.status)) {
    await new Promise(r => setTimeout(r, 5000));
    st = (await api(`/actor-runs/${run.id}`, {}, tok)).data;
  }
  let items = [], cleanup = "đã xoá dataset trên Apify";
  try { items = st.defaultDatasetId ? await api(`/datasets/${st.defaultDatasetId}/items?clean=true&format=json`, {}, tok) : []; }
  finally {   // xoá dataset kể cả khi đọc lỗi (kiến trúc §5.5)
    try { if (st.defaultDatasetId) await api(`/datasets/${st.defaultDatasetId}`, { method: "DELETE" }, tok); } catch (e) { cleanup = "chưa xoá được: " + e.message; console.error("  " + cleanup); }
  }
  console.log(`  ${label || actor}: ${st.status} · ${items.length} kết quả`);
  return { items, run: { run_id: run.id, label: label || "", input_sent: input, build, status: st.status, fetched: items.length, cost_usd: st.usageTotalUsd ?? null, cleanup } };
}

// Apify ghi phí trễ vài giây sau khi run xong: đọc lại chi phí thật
export async function settleCosts(runs, tok){
  await new Promise(r => setTimeout(r, 8000));
  for (const r of runs) { const d = (await api(`/actor-runs/${r.run_id}`, {}, tok)).data; r.cost_usd = d.usageTotalUsd ?? r.cost_usd; r.charged_events = d.chargedEventCounts ?? null; }
  return Math.round(runs.reduce((a, r) => a + (r.cost_usd || 0), 0) * 10000) / 10000;
}

export const PII = s => String(s || "")
  .replace(/(\+?84|0)(?:[\s.\-]?\d){8,10}/g, "[SĐT đã che]")   // cả 090.123.4567, 090-123-4567, +84 90 123 4567
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email đã che]");

export function save(src, id, raw, norm, log){
  const dir = path.join(ROOT, "data", src); fs.mkdirSync(dir, { recursive: true });
  if (raw) fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(raw, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(norm, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Ghi data/${src}/normalized-${id}.json · ${norm.length} bản ghi · chi phí ${log.cost_usd} USD · ${log.provider_cleanup}`);
}
