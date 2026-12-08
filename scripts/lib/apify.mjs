// Dùng chung cho các script nguồn chạy qua Apify (prd/06: điều #5 bí mật phía server, kiến trúc §5.5 xoá dữ liệu ở bên trung gian).
// Cũng là chỗ duy nhất dựng phong bì L0 (raw_envelope@1): che PII TRƯỚC khi ghi (kien-truc/04 §2.1),
// dùng cho mọi connector, kể cả connector không đi qua Apify (tender, vnw, x).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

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
export async function runActor({ actor, build, input, maxUsd, maxItems, label, timeoutSecs }, tok){
  const qs = new URLSearchParams({ build, maxTotalChargeUsd: String(maxUsd) });
  if (timeoutSecs) qs.set("timeout", String(timeoutSecs));   // mặc định của actor có thể quá ngắn (Product Hunt: TIMED-OUT sau 48/67 ngày 02/12/2026)
  if (maxItems) qs.set("maxItems", String(maxItems));
  const run = (await api(`/acts/${actor}/runs?${qs}`, { method: "POST", body: JSON.stringify(input) }, tok)).data;
  let st = run;
  while (["READY", "RUNNING"].includes(st.status)) {
    await new Promise(r => setTimeout(r, 5000));
    st = (await api(`/actor-runs/${run.id}`, {}, tok)).data;
  }
  let items = [], cleanup = "đã xoá dataset, kho key-value và hàng đợi trên Apify";
  try { items = st.defaultDatasetId ? await api(`/datasets/${st.defaultDatasetId}/items?clean=true&format=json`, {}, tok) : []; }
  finally {   // xoá mọi kho mặc định của run kể cả khi đọc lỗi (kiến trúc §5.5, AGENTS.md §10).
    // Ta chỉ đọc dataset; INPUT đã nằm trong run-<id>.json (input_sent). Bản ghi run (chi phí) giữ lại cho settleCosts.
    const fails = [];
    for (const [kind, id] of [["datasets", st.defaultDatasetId], ["key-value-stores", st.defaultKeyValueStoreId], ["request-queues", st.defaultRequestQueueId]]) {
      if (!id) continue;
      try { await api(`/${kind}/${id}`, { method: "DELETE" }, tok); }
      catch (e) { if (!/→ 404/.test(e.message)) fails.push(`${kind}: ${e.message}`); }
    }
    if (fails.length) { cleanup = "chưa xoá được: " + fails.join("; "); console.error("  " + cleanup); }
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

// ---------- L0: phong bì thô ----------

export const sha256 = s => crypto.createHash("sha256").update(String(s)).digest("hex");
export const stable = v => {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stable(v[k])}`).join(",")}}`;
  return JSON.stringify(v);
};
const getPath = (obj, p) => {
  if (!p) return undefined;
  const clean = String(p).replace(/^\$\./, "");
  return clean.split(".").reduce((o, k) => {
    if (o == null) return undefined;
    const m = k.match(/^(.*)\[(\d+)\]$/);
    if (m) return o[m[1]]?.[Number(m[2])];
    return o[k];
  }, obj);
};

// Che PII trên payload L0 (kien-truc/04 §2.1), trừ trường khoá: mã, link, hash;
// chuỗi toàn số ≥ 13 chữ số là mã, không phải SĐT. Bản duy nhất; pipeline.mjs import từ đây.
const KEY_FIELD = /(^id$|_id$|Id$|ID$|^ids$|url|Url|URL|uri|Uri|_no$|_ver$|code|Code|hash|slug)/;
export function maskPayload(v, depth = 0, key = ""){
  if (depth > 12) return v;
  if (typeof v === "string") return KEY_FIELD.test(key) || /^\d{13,}$/.test(v) ? v : PII(v);
  if (Array.isArray(v)) return v.map(x => maskPayload(x, depth + 1, key));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, maskPayload(x, depth + 1, k)]));
  return v;
}

/** Bản khai nguồn nếu có (x chưa có config/sources/x.json) */
function sourceConfig(src){
  const f = path.join(ROOT, "config/sources", `${src}.json`);
  try { return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; } catch { return null; }
}

/**
 * Dựng mảng raw_envelope@1 từ bản ghi thô của provider (kien-truc/04 §2.1).
 * Cùng công thức với pipeline.toEnvelopes: envelope_id = env-<src>-<sha256(src|run|external_id|i)>,
 * payload đã che PII, payload_hash = sha256(JSON khoá sắp xếp), expires_at = fetched_at + 30 ngày.
 * kind/ref lấy từ bản khai nguồn; tham số chỉ dùng khi nguồn chưa có bản khai.
 */
/** request của phong bì: một hình dạng cho mọi nơi dựng phong bì (script fetch và pipeline.toEnvelopes) */
export function envelopeRequest(log, kind){
  if (kind === "legacy_normalized") return log?.input ?? null;
  return { queries: log?.input?.queries ?? log?.input?.keywords ?? log?.input?.products ?? log?.input?.searchTerms ?? null, country: log?.input?.country ?? null, per_query: log?.input?.perQuery ?? log?.input?.perProduct ?? log?.input?.maxItemsPerQuery ?? null, build: log?.build ?? null, actor: log?.actor ?? null };
}

export function envelopes(src, runId, items, { kind, ref, log = null, fetchedAt } = {}){
  const cfg = sourceConfig(src);
  const extSpec = cfg?.mapping?.record?.external_id ?? { paths: ["$.id"] };
  const k = kind ?? cfg?.mapping?.provider?.kind ?? "manual";
  const r = ref ?? cfg?.mapping?.provider?.ref ?? "";
  const request = envelopeRequest(log, k);
  const fetched_at = new Date(fetchedAt ?? Date.now()).toISOString();
  const expires_at = new Date(new Date(fetched_at).getTime() + 30 * 864e5).toISOString();
  return (Array.isArray(items) ? items : []).map((item, i) => {
    const clean = maskPayload(item);
    const external = extSpec.paths
      ? extSpec.paths.map(p => getPath(clean, p)).find(y => y != null && y !== "")
      : getPath(clean, extSpec.path);
    const id = external == null ? `#${i}` : String(external);
    return {
      schema_version: "raw_envelope@1",
      envelope_id: `env-${String(src).toLowerCase().replace(/[^a-z0-9]/g, "")}-${sha256(`${src}|${runId}|${id}|${i}`).slice(0, 12)}`,
      source_id: src,
      owner_tenant_id: null,
      provider: { kind: k, ref: r, run_id: String(runId) },
      request,
      fetched_at,
      payload: clean,
      payload_hash: sha256(stable(clean)),
      expires_at,
    };
  });
}

export function save(src, id, raw, norm, log){
  const dir = path.join(ROOT, "data", src); fs.mkdirSync(dir, { recursive: true });
  // Bản thô và phong bì đều đã che PII trước khi ghi (điều #4 prd/06, kiến trúc 04 §2.1)
  const clean = raw ? raw.map(x => maskPayload(x)) : null;
  const envs = envelopes(src, id, clean ?? [], { log, fetchedAt: log?.finished });
  if (clean) fs.writeFileSync(path.join(dir, `raw-${id}.json`), JSON.stringify(clean, null, 1));
  fs.writeFileSync(path.join(dir, `envelopes-${id}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(dir, `normalized-${id}.json`), JSON.stringify(norm, null, 1));
  fs.writeFileSync(path.join(dir, `run-${id}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(dir, "latest.txt"), id);
  console.log(`Ghi data/${src}/normalized-${id}.json · ${norm.length} bản ghi · ${envs.length} phong bì · chi phí ${log.cost_usd} USD · ${log.provider_cleanup}`);
}
