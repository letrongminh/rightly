// pipeline.mjs — lõi của đường L0 → L1 → L2 → L4 (kien-truc/04 §2, §10 bước 1–3).
//
// Hàm thuần trên đầu vào cùng phiên bản cấu hình:
//   L1 = mapRecord(L0, mapping@v)          (ánh xạ là dữ liệu trong config/sources/<id>.json)
//   L2 = extractEvents(L1, mapping, danh mục kiểu sự kiện)
//   L4 = groupStories(L2, công thức feed, danh mục)  ← chỉ để hiển thị, tính lại được
//   thẻ = renderCard(L4, ...) + voiceLint
//
// Không thêm thư viện: mọi thứ ở đây là Node thuần.
//
// QUY ƯỚC SPAN (ghi rõ để kiểm được, không giấu):
// - Giá trị `copied` / `translated` lấy từ VĂN BẢN của bản ghi (title, text, quote) phải có
//   evidence_span, và bộ kiểm ở records.mjs xác nhận chuỗi nằm đúng trong span đó.
// - Giá trị lấy từ TRƯỜNG CÓ CẤU TRÚC của bản ghi (attrs.*, metrics.*, org, dates) không có
//   span vì chúng không nằm trong văn bản. Loại này khai `origin: copied|extracted` và bằng
//   chứng là `evidence.field` (tên trường), để truy ngược vẫn tới đúng ô của bản ghi.
// - Con số chỉ được copied hoặc extracted; không có con số `inferred`.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { PII, maskPayload, sha256 as _sha256, stable as _stable, envelopeRequest } from "./apify.mjs";
export { maskPayload };

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const SNAP = new Date(2026, 11, 1); // 1/12/2026 — ngày chụp của bản demo (TODAY trong prototype, chế độ dữ liệu thật), cùng ngày chạy các nguồn
export const PIPE_VERSION = "pipeline@2026-12-01";
export const SOURCES = [
  "tender", "vnw", "ads", "reddit", "g2", "x", "hn", "github", "ph", "unikorn",
  // Tin AI News: cùng đường ống nhưng không dựng thẻ prototype (xem feed-build/check).
  "openai", "deepmind", "google_ai", "huggingface", "msresearch", "nvidia", "aws_ml", "mistral", "thebatch",
];
/** Nguồn có dữ liệu dưới data/<nguồn>/latest.txt (dùng cho feed-build/check). */
export function dataSources(root = ROOT) {
  return SOURCES.filter((src) => fs.existsSync(path.join(root, "data", src, "latest.txt")));
}
export const COLORS = ["#0F766E", "#1D4ED8", "#7C3AED", "#B45309", "#BE123C", "#0369A1", "#4D7C0F"];

const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
export const sha256 = _sha256;   // một bản ở apify.mjs

// ---------- tiện ích ----------

export function vnDate(s) {
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

export function ageDays(s) {
  const d = new Date(s);
  if (!s || Number.isNaN(d.getTime())) return 999;
  // Đếm theo ngày lịch ở Việt Nam (UTC+7), không lấy phần nguyên số giờ: tweet 28/11 13:00 so với mốc 1/12 là
  // "3 ngày trước" (28/11), không phải 2 (29/11) như khi chia số giờ cho 24.
  const vnDay = (t) => Math.floor((t + 7 * 3600e3) / 864e5);
  return Math.max(0, vnDay(SNAP.getTime()) - vnDay(d.getTime()));
}

/** Cắt ở ranh giới từ, thêm "…" để người đọc biết đã cắt; không cắt giữa từ */
export function clipWord(s, max) {
  const t = String(s ?? "");
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > max / 2 ? cut.slice(0, sp) : cut).replace(/\s+$/, "") + "…";
}

/** Băm toàn bộ config/ (kể cả bản chọn) để feed-check phát hiện RIGHTLY_REG đã cũ */
export function configHash(root = ROOT) {
  const files = [];
  const walk = (dir) => {
    for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, dirent.name);
      if (dirent.isDirectory()) walk(p);
      else if (dirent.name.endsWith(".json")) files.push(p);
    }
  };
  walk(path.join(root, "config"));
  const parts = files.sort().map((f) => `${path.relative(root, f)}\n${fs.readFileSync(f, "utf8")}`);
  return sha256(parts.join("\n"));
}

/** tuần ISO của một ngày (dùng cho window_anchor của câu chuyện) */
export function isoWeek(s) {
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) throw new Error(`Ngày không đọc được: ${s}`);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t - yearStart) / 864e5 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function slug(s) {
  return String(s || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** văn bản gốc để tìm span của trường copied/translated */
export function canonicalText(record) {
  return [record.title, record.text].filter((x) => typeof x === "string" && x.length).join("\n");
}

export function locateSpan(text, value) {
  if (!text || value == null || value === "") return null;
  const i = text.indexOf(String(value));
  return i < 0 ? null : [i, i + String(value).length];
}

export function getPath(obj, p) {
  if (!p) return undefined;
  const clean = String(p).replace(/^\$\./, "");
  return clean.split(".").reduce((o, k) => {
    if (o == null) return undefined;
    const m = k.match(/^(.*)\[(\d+)\]$/);
    if (m) return o[m[1]]?.[Number(m[2])];
    return o[k];
  }, obj);
}

function setPath(obj, p, v) {
  const keys = String(p).split(".");
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (o[keys[i]] == null || typeof o[keys[i]] !== "object") o[keys[i]] = {};
    o = o[keys[i]];
  }
  o[keys[keys.length - 1]] = v;
}

const stable = _stable;   // một bản ở apify.mjs (băm phong bì phải giống hệt)
export const stableStringify = stable;

/** bước biến đổi có sẵn cho ánh xạ — danh sách đóng, không viết code trong bản khai */
export const STEPS = {
  strip_html: (v) => String(v)
    .replace(/<li>/gi, "\n• ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim(),
  trim: (v) => String(v).trim(),
  collapse_ws: (v) => String(v).replace(/\s+/g, " ").trim(),
  // Cắt câu trích ở ranh giới từ để không cụt chữ; dấu "…" cho biết đã cắt
  cut300: (v) => clipWord(v, 300),
  slice800: (v) => String(v).slice(0, 800),
  slice2000: (v) => String(v).slice(0, 2000),
  slice4000: (v) => String(v).slice(0, 4000),
  slice8000: (v) => String(v).slice(0, 8000),
  to_iso: (v) => {
    if (v == null || v === "") return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return String(v); // chỉ có ngày: không tự gán múi giờ
    const d = typeof v === "number" && v > 1e9 ? new Date(v * 1000) : new Date(v);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  },
  number: (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; },
  str: (v) => (v == null ? null : String(v)),
  join_comma: (v) => (Array.isArray(v) ? v.filter(Boolean).join(", ") : v == null ? null : String(v)),
  lower: (v) => String(v).toLowerCase(),
};

export function applySteps(value, steps = []) {
  let v = value;
  for (const s of steps) {
    const fn = STEPS[s];
    if (!fn) throw new Error(`Bước ánh xạ không có trong danh sách đóng: ${s}`);
    if (v == null && s !== "to_iso") return null;
    v = fn(v);
  }
  return v;
}

// maskPayload: một bản duy nhất ở scripts/lib/apify.mjs (dùng chung cho script fetch và toEnvelopes)


// ---------- cấu hình ----------

export function loadConfigs(root = ROOT) {
  const dir = path.join(root, "config/sources");
  const sources = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const cfg = readJson(path.join(dir, f));
    sources[cfg.id] = cfg;
  }
  return {
    eventTypes: readJson(path.join(root, "config/event_types.json")),
    feed: readJson(path.join(root, "config/feed.json")),
    voiceLint: readJson(path.join(root, "config/voice_lint.json")),
    packs: readJson(path.join(root, "config/packs.json")),
    sources,
  };
}

/** tham số bản khai phụ thuộc nhật ký chạy: "{{input.queries|join:\" | \"}}", "{{build}}"… */
export function resolveParams(params = [], log = {}) {
  const one = (tpl) => String(tpl).replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (_, key, filter) => {
    let v = getPath(log, key.trim());
    if (filter) {
      const [fn, argRaw] = filter.split(":");
      const arg = argRaw == null ? null : argRaw.trim().replace(/^"(.*)"$/, "$1");
      if (fn.trim() === "join") v = Array.isArray(v) ? v.join(arg ?? ", ") : v;
      else if (fn.trim() === "div") v = Number(v) / Number(arg);
      else if (fn.trim() === "upper") v = String(v).toUpperCase();
      else throw new Error(`Bộ lọc tham số chưa có: ${fn}`);
    }
    return v == null ? "" : String(v);
  });
  return params.map(([label, tpl]) => [label, one(tpl)]);
}

// ---------- bộ kiểm lược đồ (draft 2020-12, tập con dùng trong repo) ----------

function typeOf(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (typeof v === "number") return Number.isInteger(v) ? "integer" : "number";
  return typeof v;
}

export function validate(schema, value, root = schema, at = "$") {
  const errs = [];
  if (schema.$ref) {
    const name = schema.$ref.replace("#/$defs/", "");
    const def = root.$defs?.[name];
    if (!def) return [`${at}: $ref không có: ${schema.$ref}`];
    return validate(def, value, root, at);
  }
  const err = (m) => errs.push(`${at}: ${m}`);
  if (schema.const !== undefined && value !== schema.const) err(`phải bằng ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) err(`không nằm trong danh sách cho phép (${schema.enum.join(", ")})`);
  if (schema.type) {
    const allowed = Array.isArray(schema.type) ? schema.type : [schema.type];
    const t = typeOf(value);
    const ok = allowed.some((a) => (a === "number" ? t === "number" || t === "integer" : a === t));
    if (!ok) return [`${at}: kiểu phải là ${allowed.join("|")}, đang là ${t}`];
  }
  if (typeof value === "string") {
    if (schema.pattern && !new RegExp(schema.pattern, "u").test(value)) err(`không khớp mẫu ${schema.pattern}`);
    if (schema.minLength != null && value.length < schema.minLength) err(`ngắn hơn ${schema.minLength}`);
    if (schema.maxLength != null && value.length > schema.maxLength) err(`dài hơn ${schema.maxLength} (${value.length})`);
  }
  if (typeof value === "number") {
    if (schema.minimum != null && value < schema.minimum) err(`nhỏ hơn ${schema.minimum}`);
    if (schema.maximum != null && value > schema.maximum) err(`lớn hơn ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) err(`ít hơn ${schema.minItems} phần tử`);
    if (schema.maxItems != null && value.length > schema.maxItems) err(`nhiều hơn ${schema.maxItems} phần tử`);
    if (schema.items) value.forEach((v, i) => errs.push(...validate(schema.items, v, root, `${at}[${i}]`)));
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const k of schema.required || []) if (!(k in value)) err(`thiếu trường bắt buộc "${k}"`);
    if (schema.minProperties != null && Object.keys(value).length < schema.minProperties) err(`ít hơn ${schema.minProperties} trường`);
    for (const [k, v] of Object.entries(value)) {
      const sub = schema.properties?.[k] ?? (typeof schema.additionalProperties === "object" ? schema.additionalProperties : null);
      if (schema.properties && !(k in schema.properties) && schema.additionalProperties === false) { err(`trường lạ "${k}"`); continue; }
      if (sub) errs.push(...validate(sub, v, root, `${at}.${k}`));
    }
  }
  if (schema.oneOf) {
    const ok = schema.oneOf.filter((s) => validate(s, value, root, at).length === 0);
    if (ok.length !== 1) err(`phải khớp đúng 1 nhánh oneOf (khớp ${ok.length})`);
  }
  if (schema.anyOf) {
    const ok = schema.anyOf.some((s) => validate(s, value, root, at).length === 0);
    if (!ok) err("không khớp nhánh anyOf nào");
  }
  return errs;
}

// ---------- điều kiện (dữ liệu, không phải code) ----------

export function cond(c, obj) {
  if (!c) return true;
  if (Array.isArray(c)) return c.every((x) => cond(x, obj));
  if (c.all) return c.all.every((x) => cond(x, obj));
  if (c.any) return c.any.some((x) => cond(x, obj));
  const v = getPath(obj, c.field);
  switch (c.op) {
    case "exists": return v != null && v !== "" && !(Array.isArray(v) && !v.length);
    case "empty": return v == null || v === "" || (Array.isArray(v) && !v.length);
    case "eq": return v === c.value;
    case "ne": return v !== c.value;
    case "in": return Array.isArray(c.value) && c.value.includes(v);
    case "contains": return Array.isArray(v) ? v.includes(c.value) : String(v ?? "").includes(String(c.value));
    case "starts_with": return String(v ?? "").startsWith(String(c.value));
    case "gt": return Number(v) > Number(c.value);
    case "gte": return Number(v) >= Number(c.value);
    case "lt": return Number(v) < Number(c.value);
    case "lte": return Number(v) <= Number(c.value);
    case "regex": return new RegExp(c.value, "u").test(String(v ?? ""));
    // Tuổi của một ngày so với ngày RIGHTLY thấy bản ghi (dates.observed_at), không so với giờ máy: chạy lại cho cùng kết quả
    case "older_than_days": { if (!v) return false; const ref = Date.parse(obj?.dates?.observed_at || 0) || Date.now(); return (ref - Date.parse(v)) / 864e5 > Number(c.value); }
    default: throw new Error(`Phép so sánh chưa có: ${c.op}`);
  }
}

// ---------- L0: phong bì ----------


export function toEnvelopes(src, run, root = ROOT) {
  const cfg = readJson(path.join(root, `config/sources/${src}.json`));
  const dir = path.join(root, "data", src);
  const log = readJson(path.join(dir, `run-${run}.json`));
  const rawPath = path.join(dir, `raw-${run}.json`);
  const normPath = path.join(dir, `normalized-${run}.json`);
  const raw = fs.existsSync(rawPath) ? readJson(rawPath) : null;
  const extSpec = cfg.mapping.record.external_id;
  const usable = Array.isArray(raw) && raw.length > 0 && raw.some((x) => {
    const v = extSpec.paths ? extSpec.paths.map((p) => getPath(x, p)).find((y) => y != null && y !== "") : getPath(x, extSpec.path);
    return v != null && v !== "";
  });
  const payload = usable ? raw : readJson(normPath);
  const kind = usable ? cfg.mapping.provider.kind : "legacy_normalized";
  let note = null;
  if (!usable) {
    note = raw
      ? `raw-${run}.json chỉ có tổng hợp (${Object.keys(raw[0] || {}).join(", ")}), không có bản ghi: phong bì bọc normalized-${run}.json, provider.kind = legacy_normalized`
      : `không có raw-${run}.json: phong bì bọc normalized-${run}.json, provider.kind = legacy_normalized`;
  }
  const fetched_at = new Date(log.finished).toISOString();
  const expires_at = new Date(new Date(fetched_at).getTime() + 30 * 864e5).toISOString();
  const request = usable
    ? envelopeRequest(log, kind)
    : { note: "không có payload thô dùng được", raw_file: raw ? `data/${src}/raw-${run}.json` : null, normalized_file: `data/${src}/normalized-${run}.json`, input: log.input ?? null };

  const envelopes = payload.map((item, i) => {
    // Che SĐT, email trên toàn payload trước khi thành phong bì L0 (bước cố định, không thuộc ánh xạ).
    // Trường khoá (mã, link) được giữ nguyên để external_id không đổi.
    const clean = maskPayload(item);
    const external = extSpec.paths
      ? extSpec.paths.map((p) => getPath(clean, p)).find((y) => y != null && y !== "")
      : getPath(clean, extSpec.path);
    const id = external == null ? `#${i}` : String(external);
    return {
      schema_version: "raw_envelope@1",
      envelope_id: `env-${String(src).toLowerCase().replace(/[^a-z0-9]/g, "")}-${sha256(`${src}|${run}|${id}|${i}`).slice(0, 12)}`,
      source_id: src,
      owner_tenant_id: null,
      provider: { kind, ref: cfg.mapping.provider.ref, run_id: run },
      request,
      fetched_at,
      payload: clean,
      payload_hash: sha256(stable(clean)),
      expires_at,
    };
  });
  return { envelopes, kind, note, cfg, log };
}

// ---------- L1: bản ghi ----------

function resolveFieldSpec(spec, payload, ctx, env) {
  if (spec.const !== undefined) return spec.const;
  if (spec.run === "finished") return env.fetched_at;
  if (spec.template) return spec.template.replace(/\{([a-z0-9_.]+)\}/gi, (_, k) => (ctx[k] == null ? "" : String(ctx[k])));
  const paths = spec.paths || (spec.path ? [spec.path] : []);
  for (const p of paths) {
    const raw = getPath(payload, p);
    if (raw == null || raw === "") continue;
    return applySteps(raw, spec.steps || []);
  }
  return null;
}

export function mapRecord(env, mapping, opts = {}) {
  const rec = {
    schema_version: "source_record@1",
    source_id: env.source_id,
    owner_tenant_id: env.owner_tenant_id,
    mapping_version: mapping.version,
    record_type: null,
    url: null,
    link_status: "unverified",
    lookup_hint: null,
    dates: { published_at: null, observed_at: env.fetched_at },
    lang: null,
    title: null,
    text: null,
    quote: null,
    org: null,
    metrics: {},
    attrs: {},
  };
  const ctx = {};
  for (const [key, spec] of Object.entries(mapping.record)) {
    const val = resolveFieldSpec(spec, env.payload, ctx, env);
    // metrics/attrs là túi số và chuỗi có kiểu: không ghi null vào (lược đồ không cho null)
    if (val == null && /^(metrics|attrs)\./.test(key)) continue;
    setPath(rec, key, val);
    ctx[key] = val;
  }
  if (rec.org && !rec.org.name) rec.org = null;
  // Bước cố định: che PII lần nữa ở tầng bản ghi (lưới an toàn, không phải bước của ánh xạ)
  for (const k of ["title", "text", "quote"]) if (typeof rec[k] === "string") rec[k] = PII(rec[k]);
  if (rec.org?.name) rec.org.name = PII(rec.org.name);
  // Che PII có thể làm chuỗi dài ra ("[SĐT đã che]" dài hơn số gốc): cắt lại cho đúng trần 300
  if (typeof rec.quote === "string" && rec.quote.length > 300) rec.quote = clipWord(rec.quote, 300);

  rec.content_version = opts.contentVersion ?? 1;
  rec.content_hash = opts.contentHash ?? sha256(stable(env.payload));
  rec.external_id = ctx.external_id == null ? "" : String(ctx.external_id);
  rec.record_id = `${rec.source_id}:${rec.external_id}:${rec.content_version}:${rec.mapping_version}`;
  rec.provenance = {
    envelope_id: env.envelope_id,
    provider_ref: env.provider.ref,
    run_id: env.provider.run_id,
    origin: mapping.provenance.origin,
    source_tier: mapping.provenance.source_tier,
    license_note: mapping.provenance.license_note,
  };
  return { record: rec };
}

/** cổng L0 → L1: đúng lược đồ, có external_id, ngày parse được, không còn SĐT/email */
export function recordGate(record, schema) {
  const reasons = [];
  const errs = validate(schema, record);
  if (errs.length) reasons.push({ reason: "schema_invalid", detail: errs.slice(0, 4) });
  if (!record.external_id) reasons.push({ reason: "missing_external_id" });
  for (const [k, v] of Object.entries(record.dates)) {
    if (v != null && Number.isNaN(new Date(v).getTime())) reasons.push({ reason: "bad_date", detail: `${k}=${v}` });
  }
  // PII còn sót trên mọi trường chữ (email hoặc SĐT), sau bước che
  for (const [k, v] of [["title", record.title], ["text", record.text], ["quote", record.quote], ["org.name", record.org?.name]]) {
    if (typeof v === "string" && (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(v) || /(\+?84|0)(?:[\s.\-]?\d){8,10}/.test(v))) reasons.push({ reason: "pii_left", detail: k });
  }
  // Ngày đăng sau ngày RIGHTLY thấy quá 1 ngày là ngày sai nghĩa (vd hiểu nhầm hạn thành ngày đăng)
  if (record.dates.published_at && Date.parse(record.dates.published_at) > Date.parse(record.dates.observed_at) + 864e5) reasons.push({ reason: "date_in_future", detail: `published_at=${record.dates.published_at}` });
  if (record.url && !/^https?:\/\//.test(record.url)) reasons.push({ reason: "bad_url", detail: record.url });
  return reasons;
}

// ---------- L2: sự kiện ----------

const TEXT_FIELDS = new Set(["title", "text", "quote"]);

export function extractEvents(records, sourceCfg, eventTypes) {
  const events = [];
  const quarantined = [];
  const byId = new Map(records.map((r) => [r.record_id, r]));

  for (const evMap of sourceCfg.mapping.events) {
    const type = eventTypes.types[evMap.event_type];
    if (!type) throw new Error(`Kiểu sự kiện chưa có trong danh mục: ${evMap.event_type}`);
    const groups = new Map();
    for (const rec of records) {
      if (evMap.when && !cond(evMap.when, rec)) continue;
      const gk = evMap.group_by ? String(getPath(rec, evMap.group_by) ?? rec.record_id) : rec.record_id;
      if (!groups.has(gk)) groups.set(gk, []);
      groups.get(gk).push(rec);
    }

    for (const [gk, recs] of groups) {
      // Luật ngày: bản khai nguồn được thu hẹp luật của danh mục (vd tin đăng lại lấy ngày cập nhật)
      const rule = evMap.occurred_at
        ? (typeof evMap.occurred_at === "string" ? { from: evMap.occurred_at } : evMap.occurred_at)
        : type.occurred_at;
      // latest_of: ngày mới nhất trong nhiều trường (vd tin đăng lại: published_at và updated_at)
      const dateOf = (r) => {
        let best = getPath(r, rule.from) || (rule.fallback ? getPath(r, rule.fallback) : null);
        for (const extra of rule.latest_of || []) {
          const v = getPath(r, extra);
          if (v && (!best || new Date(v) > new Date(best))) best = v;
        }
        return best;
      };
      const sorted = [...recs].sort((a, b) => String(dateOf(a)).localeCompare(String(dateOf(b))));
      const lead = sorted[sorted.length - 1];
      const occurred_at = dateOf(lead);
      const fail = (reason, detail) => quarantined.push({ layer: "L2", reason, detail, record_ids: recs.map((r) => r.record_id), event_type: evMap.event_type });
      if (!occurred_at) { fail("missing_occurred_at", evMap.occurred_at); continue; }
      const subjectValue = getPath(lead, evMap.subject.from);
      if (subjectValue == null || subjectValue === "") { fail("missing_subject", evMap.subject.from); continue; }

      const event_id = evMap.id
        .replace("{event_type}", evMap.event_type)
        .replace("{source_id}", sourceCfg.id)
        .replace("{external_id}", String(lead.external_id))
        .replace("{group}", gk);
      if (events.some((e) => e.event_id === event_id)) { fail("duplicate_event_id", event_id); continue; }

      const fields = {};
      const evidence = [];
      let broken = null;
      for (const [key, fspec] of Object.entries(evMap.fields)) {
        let value;
        if (fspec.aggregate) {
          if (fspec.aggregate === "count") value = recs.length;
          else if (fspec.aggregate === "max") {
            const vals = recs.map((r) => getPath(r, fspec.from)).filter((v) => v != null && v !== "");
            value = vals.sort().pop() ?? null;
          } else if (fspec.aggregate === "union") {
            const vals = recs.flatMap((r) => String(getPath(r, fspec.from) ?? "").split(",").map((s) => s.trim()).filter(Boolean));
            value = [...new Set(vals)].join(", ") || null;
          } else throw new Error(`Phép gộp chưa có: ${fspec.aggregate}`);
          for (const r of recs) evidence.push({ record_id: r.record_id, field: fspec.from || fspec.aggregate });
        } else {
          value = getPath(lead, fspec.from);
          if (Array.isArray(value)) value = value.join(", ");
          if (value === "" || value === undefined) value = null;
        }
        if (value === null) continue;
        if (fspec.kind === "number") {
          value = Number(value);
          if (!Number.isFinite(value)) continue;
        }
        const fv = { value, origin: fspec.origin };
        const textDerived = !fspec.aggregate && TEXT_FIELDS.has(fspec.from) && (fspec.origin === "copied" || fspec.origin === "translated");
        if (textDerived) {
          const span = locateSpan(canonicalText(lead), value);
          if (!span) { broken = { reason: "span_not_found", detail: `${key}=${String(value).slice(0, 60)}` }; break; }
          fv.evidence_span = span;
          evidence.push({ record_id: lead.record_id, span });
          if (key === "title") evidence.push({ record_id: lead.record_id, span, quote: String(value).slice(0, 120) });
        } else if (!fspec.aggregate) {
          evidence.push({ record_id: lead.record_id, field: fspec.from });
        }
        fields[key] = fv;
      }
      if (broken) { fail(broken.reason, broken.detail); continue; }

      // Luật độ mạnh so trên giá trị của trường, không trên đối tượng {value, origin}
      const plain = Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f?.value]));
      const strength = (type.strength || []).find((s) => cond(s.when, plain));
      const event = {
        schema_version: "event@1",
        event_id,
        event_type: evMap.event_type,
        owner_tenant_id: null,
        subject: evMap.subject.kind === "party"
          ? { party_id: `${evMap.subject.prefix || "party:"}${slug(subjectValue)}` }
          : { entity_id: `${evMap.subject.prefix || "entity:"}${slug(subjectValue)}` },
        fields,
        occurred_at,
        evidence: dedupeEvidence(evidence),
        strength: strength ? strength.value : 0,
        producer: { extractor: "pipeline.extractEvents", extractor_version: PIPE_VERSION },
      };
      events.push(event);
      void byId;
    }
  }
  return { events, quarantined };
}

function dedupeEvidence(list) {
  const seen = new Set();
  const out = [];
  for (const e of list) {
    const k = `${e.record_id}|${e.span ? e.span.join("-") : ""}|${e.field || ""}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}

/** cổng L1 → L2: span đúng, con số có bằng chứng, enum hợp lệ, ≥ 1 bằng chứng */
export function eventGate(event, recordsById, schema) {
  const reasons = [];
  const errs = validate(schema, event);
  if (errs.length) reasons.push({ reason: "schema_invalid", detail: errs.slice(0, 4) });
  if (!event.evidence?.length) reasons.push({ reason: "no_evidence" });
  for (const [k, fv] of Object.entries(event.fields || {})) {
    if (fv.evidence_span) {
      const ev = event.evidence.find((e) => e.span && e.span[0] === fv.evidence_span[0] && e.span[1] === fv.evidence_span[1]);
      const rec = ev && recordsById.get(ev.record_id);
      if (!rec) { reasons.push({ reason: "span_record_missing", detail: k }); continue; }
      const text = canonicalText(rec);
      const got = text.slice(fv.evidence_span[0], fv.evidence_span[1]);
      if (gt(got, fv.value)) reasons.push({ reason: "span_mismatch", detail: `${k}: "${String(got).slice(0, 40)}" ≠ "${String(fv.value).slice(0, 40)}"` });
    } else if (typeof fv.value === "number") {
      // Mỗi con số phải chỉ đúng bằng chứng của chính nó: phép gộp "count" thì bằng số bản ghi
      // trong sự kiện; trường khác thì giá trị trên bản ghi tại đúng đường dẫn phải khớp.
      const holders = event.evidence.filter((e) => e.field);
      const countEv = holders.find((e) => e.field === "count");
      if (countEv) {
        const n = new Set(event.evidence.map((e) => e.record_id)).size;
        if (fv.value !== n) reasons.push({ reason: "number_evidence_mismatch", detail: `${k}=${fv.value} ≠ ${n} bản ghi` });
        continue;
      }
      const hit = holders.find((e) => {
        const rec = recordsById.get(e.record_id);
        const raw = rec && getPath(rec, e.field);
        return Number(raw) === fv.value;
      });
      if (!hit) reasons.push({ reason: "number_without_evidence", detail: k });
    }
  }
  return reasons;
}

const gt = (a, b) => String(a) !== String(b);

// ---------- L4: câu chuyện ----------

export function groupStories(events, feedCfg, eventTypes, opts = {}) {
  const subjectOf = opts.subjectOf || ((e) => e.subject.party_id || e.subject.entity_id);
  const bySubject = new Map();
  for (const e of events) {
    const k = subjectOf(e);
    if (!bySubject.has(k)) bySubject.set(k, []);
    bySubject.get(k).push(e);
  }
  const stories = [];
  for (const [key, list] of bySubject) {
    const sorted = [...list].sort((a, b) => String(a.occurred_at).localeCompare(String(b.occurred_at)) || a.event_id.localeCompare(b.event_id));
    const chains = [];
    let chain = [];
    for (const e of sorted) {
      const window = eventTypes.types[e.event_type]?.story_window_days ?? feedCfg.story_window_days;
      if (!chain.length) { chain = [e]; continue; }
      const prev = chain[chain.length - 1];
      const gap = (new Date(e.occurred_at) - new Date(prev.occurred_at)) / 864e5;
      if (gap <= window) chain.push(e);
      else { chains.push(chain); chain = [e]; }
    }
    if (chain.length) chains.push(chain);
    for (const ch of chains) {
      const lead = [...ch].sort((a, b) => b.strength - a.strength || String(b.occurred_at).localeCompare(String(a.occurred_at)) || a.event_id.localeCompare(b.event_id))[0];
      const first_at = ch[0].occurred_at;
      const last_at = ch[ch.length - 1].occurred_at;
      const window = Math.max(...ch.map((e) => eventTypes.types[e.event_type]?.story_window_days ?? feedCfg.story_window_days));
      const days = ageDays(last_at);
      const relevance = opts.relevanceOf ? opts.relevanceOf(ch) : 0;
      // Khoá chuyện = chủ thể + tuần ISO + DẤU VÂN TAY của chuỗi. Chỉ tuần ISO thì
      // hai chuỗi sự kiện KHÁC NHAU của cùng thực thể trong cùng tuần bị gộp làm
      // một, rồi `card` UNIQUE (entity_id, story_id, owner_key) nuốt mất thẻ thứ hai
      // (kien-truc/06 B1b, OV 6). Dấu vân tay lấy từ sự kiện ĐẦU của chuỗi: sự kiện
      // thêm sau không đổi khoá; hai chuỗi khác nhau có sự kiện đầu khác nhau.
      const chainPrint = sha256(`chain:${ch[0].event_id}`).slice(0, 10);
      const story = {
        schema_version: "story@1",
        story_id: `story:${key}:${isoWeek(first_at)}:${chainPrint}`,
        subject: opts.subjectOf ? (opts.subjectObject?.(key) || ch[0].subject) : ch[0].subject,
        window_anchor: isoWeek(first_at),
        window_days: window,
        occurrence_ids: ch.map((e) => e.event_id),
        lead_occurrence_id: lead.event_id,
        status: days <= 7 ? "new" : days <= window ? "developing" : "stale",
        first_at,
        last_at,
        n_events: ch.length,
        source_ids: [...new Set(ch.map((e) => (opts.sourceOf ? opts.sourceOf(e) : e.event_id.split(":")[1] || "unknown")))],
        score: scoreOf(lead, last_at, feedCfg, { relevance, tier: opts.tier || "grey", nSources: new Set(ch.map((e) => (opts.sourceOf ? opts.sourceOf(e) : e.event_id.split(":")[1]))).size }),
      };
      stories.push(story);
    }
  }
  return stories.sort((a, b) => b.score - a.score || String(b.last_at).localeCompare(String(a.last_at)) || a.story_id.localeCompare(b.story_id));
}

export function scoreOf(lead, last_at, feedCfg, { relevance = 0, tier = "grey", nSources = 1 } = {}) {
  const w = feedCfg.ranking.weights;
  const recency = Math.max(0, 1 - ageDays(last_at) / feedCfg.ranking.recency_horizon_days);
  const strength = Math.min(1, lead.strength / feedCfg.ranking.strength_max);
  const rel = Math.min(1, Math.max(0, relevance));
  const tierScore = feedCfg.ranking.source_tier_score[tier] ?? 0.5;
  const indep = Math.min(1, nSources / feedCfg.ranking.independent_sources_full_at);
  return Math.round(w.recency * recency + w.strength * strength + w.relevance * rel + w.source_tier * tierScore + w.independent_sources * indep);
}

// ---------- trình bày ----------

/**
 * Số theo cách viết Việt Nam: phân cách nghìn bằng dấu chấm, thập phân bằng dấu
 * phẩy (1.000.000 · 2,5). Bản cũ `String(v).replace(".", ",")` chỉ đổi dấu chấm
 * ĐẦU TIÊN và để nguyên số nguyên không phân cách (kien-truc/07 §11 P3).
 */
export function vnNumber(v) {
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return String(v);
    return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 6 }).format(v);
  }
  const s = String(v ?? "").trim();
  if (s === "") return "";
  const plain = s.replace(/\s/g, "");
  // Chuỗi số thuần (kể cả đã có phân cách) thì chuẩn hoá lại; chuỗi khác giữ nguyên.
  if (/^-?\d+(?:[.,]\d+)?$/.test(plain)) {
    const normalized = plain.replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
    const n = Number(normalized);
    if (Number.isFinite(n)) {
      return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 6 }).format(n);
    }
  }
  return s;
}

export function renderParts(parts, vars) {
  const fmt = (v, format) => {
    if (v == null || v === "") return "";
    if (format === "vn_date") return vnDate(v);
    if (format === "number") return vnNumber(v);
    return String(v);
  };
  const interp = (text) => String(text).replace(/\{([a-z0-9_]+)\}/gi, (_, k) => fmt(vars[k]));
  return parts.map((p) => {
    if (p.when && !cond(p.when, vars)) return "";
    return p.field ? fmt(vars[p.field], p.format) : interp(p.text || "");
  }).join("").replace(/[ \t]+/g, " ").replace(/\s+([,.;:])/g, "$1").trim();
}

export function voiceLint(text, cfg, opts = {}) {
  const out = [];
  const s = String(text ?? "");
  if (!s.trim()) return out;
  const low = s.toLowerCase();
  for (const phrase of cfg.banned_phrases || []) if (low.includes(phrase.toLowerCase())) out.push(`cụm bị cấm "${phrase}"`);
  for (const p of cfg.banned_patterns || []) if (new RegExp(p.pattern, "iu").test(s)) out.push(`mẫu bị cấm "${p.label || p.id}"`);
  // "!" nằm trong giá trị chép nguyên văn từ nguồn (tên sản phẩm, mô tả của người ra mắt…) là chữ của nguồn,
  // không phải chữ RIGHTLY viết: bỏ các giá trị đó ra trước khi tìm "!".
  let own = s;
  for (const value of opts.sourceValues || []) {
    if (typeof value === "string" && value.includes("!")) own = own.split(value).join(" ");
  }
  if (own.includes("!")) out.push('dấu "!" ngoài câu trích gốc');
  // Độ dài câu chỉ kiểm trên chữ RIGHTLY tự viết; chuỗi có giá trị chép từ nguồn thì không ép
  if (opts.maxWords !== false) {
    // Chỉ tách khi dấu ngăn câu có KHOẢNG TRẮNG sau nó: "1.000.000" và "TP.HCM"
    // không bị cắt thành nhiều "câu" (kien-truc/07 §5 hàng Giọng, §11 phát hiện 4).
    const separators = cfg.sentence_separators || "[.!?;]";
    const splitter = new RegExp(`(?<=${separators})\\s+`, "u");
    // Không đếm tên riêng (CPO 08/12/2026): bỏ giá trị chép từ nguồn (tên tổ chức, sản phẩm)
    // và mọi từ viết hoa chữ đầu, giống countedWords ở app/src/compose/checks.ts.
    const names = [...(opts.names || []), ...(opts.sourceValues || [])]
      .filter((value) => typeof value === "string" && value.trim().length >= 2)
      .sort((a, b) => b.length - a.length);
    for (const sentence of s.split(splitter)) {
      let rest = sentence;
      for (const name of names) rest = rest.split(name).join(" ");
      const words = rest.trim().split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+/u, "")).filter((w) => w && !/^\p{Lu}/u.test(w));
      if (words.length > cfg.max_words_per_sentence) out.push(`câu dài ${words.length} từ không kể tên riêng (tối đa ${cfg.max_words_per_sentence})`);
    }
  }
  return out;
}

/**
 * Dựng thẻ từ câu chuyện. ctx:
 *   { sourceCfg, eventTypes, recordsById, entity, matched, overrides, extraLinks, observedAt, feed }
 * Trả { item, errors } — errors khác rỗng thì thẻ vào hàng cách ly, không lên feed.
 */
export function renderCard(story, ctx) {
  const { sourceCfg, eventTypes, recordsById, entity } = ctx;
  const lead = ctx.events.find((e) => e.event_id === story.lead_occurrence_id);
  const type = eventTypes.types[lead.event_type];
  // Mọi bản ghi làm bằng chứng của mọi sự kiện trong câu chuyện (một sự kiện quảng cáo gom nhiều mẫu)
  const records = [...new Set(story.occurrence_ids.flatMap((id) => ctx.events.find((e) => e.event_id === id).evidence.map((x) => x.record_id)))].map((rid) => recordsById.get(rid)).filter(Boolean);
  const leadRec = recordsById.get(lead.evidence[0].record_id);
  if (!leadRec) return { item: null, errors: [`không thấy bản ghi chủ ${lead.evidence[0].record_id} trong lần chạy`] };

  const vars = { n_events: story.n_events, n_more: story.n_events - 1 };
  for (const [k, fv] of Object.entries(lead.fields)) vars[k] = fv.value;
  const dates = { ...leadRec.dates };
  const pick = (key, how) => {
    const vals = records.map((r) => r.dates[key]).filter(Boolean).sort();
    return vals.length ? (how === "max" ? vals[vals.length - 1] : vals[0]) : null;
  };
  const expired = pick("expires_at", "min");     // hạn gần nhất của câu chuyện
  const deadline = pick("deadline_at", "min");
  const starts = pick("starts_at", "max");       // mẫu quảng cáo mới nhất
  const firstStart = pick("starts_at", "min");   // mẫu đầu tiên
  const updated = pick("updated_at", "max");
  if (expired) dates.expires_at = expired;
  if (deadline) dates.deadline_at = deadline;
  if (starts) dates.starts_at = starts;
  for (const k of ["published_at", "starts_at", "expires_at", "deadline_at"]) {
    vars[k] = dates[k] ?? null;
    vars[`${k.replace("_at", "")}_vn`] = dates[k] ? vnDate(dates[k]) : null;
  }
  vars.updated_vn = updated ? vnDate(updated) : null;
  vars.first_vn = firstStart ? vnDate(firstStart) : null;
  vars.issue = leadRec.attrs?.issue ?? null;
  const starVals = records.map((r) => r.metrics?.stars).filter((v) => typeof v === "number").sort((a, b) => a - b);
  vars.stars = vars.stars ?? (starVals.length ? starVals[starVals.length - 1] : null);
  vars.stars_min = starVals.length ? starVals[0] : null;
  vars.stars_max = starVals.length ? starVals[starVals.length - 1] : null;
  vars.org = leadRec.org?.name ?? null;
  vars.entity_name = entity?.name ?? null;   // tên thực thể đã duyệt (lớp biên tập), không phải chữ của nguồn
  vars.title = vars.title ?? leadRec.title ?? null;
  // Ngày điền vào {observed_vn} phải khớp loại sự kiện (event_types.json → freshness):
  // việc ĐÃ XẢY RA (launch/repo_launch) dùng ngày xảy ra, không dùng ngày quét lại —
  // nếu không, tin cũ trông như mới (kien-truc/07 §5 hàng Tuổi tin, §11 phát hiện 9).
  const eventDay = type.freshness === "observed" ? ctx.observedAt : lead.occurred_at;
  vars.observed_vn = vnDate(eventDay);
  vars.occurred_vn = vnDate(lead.occurred_at);

  const errors = [];
  const check = (label, text, { exempt = false, maxWords = true } = {}) => {
    if (exempt || text == null || text === "") return;
    const sourceValues = Object.values(vars).filter((value) => typeof value === "string" && value.includes("!"));
    const names = [vars.org, vars.entity_name].filter((value) => typeof value === "string");
    for (const e of voiceLint(text, ctx.voiceLint, { maxWords, sourceValues, names })) errors.push(`${label}: ${e}`);
  };

  let headline = renderParts(type.template, vars);
  // Cắt phần trình bày của tiêu đề khi tên gói thầu quá dài; không sửa giá trị gốc trong bằng chứng
  if (headline.length > 180) headline = clipWord(headline, 180);
  // Tiêu đề dựng từ mẫu + giá trị chép nguyên văn: chỉ kiểm cụm cấm và dấu "!", không ép độ dài câu
  check("tiêu đề", headline, { maxWords: false });

  const facts = [];
  for (const f of type.facts) {
    const v = vars[f.key];
    if (v == null || v === "") continue;
    const shown = f.format === "vn_date" ? vnDate(v) : f.format === "number" ? vnNumber(v) : String(v);
    // Trường suy luận bắt buộc mang nhãn "Suy ra" (kien-truc/04 §2.3, prd/07 §4)
    const text = lead.fields[f.key]?.origin === "inferred" ? `Suy ra: ${shown}` : shown;
    facts.push([f.label, text]);
    check(`dữ kiện ${f.label}`, text, { maxWords: false });
  }

  const overrideQuote = (ctx.overrides || []).find((o) => o.field === "quote");
  let quoteText = overrideQuote ? overrideQuote.value.text : leadRec.quote || leadRec.title || "";
  quoteText = clipWord(quoteText, 300);
  const quote = {
    label: sourceCfg.card.quote_label,
    text: quoteText,
    foot: renderParts([{ text: sourceCfg.card.quote_foot || "" }], vars),
    linkLabel: renderParts([{ text: sourceCfg.card.quote_link_label || "Mở nguồn" }], vars),
  };
  check("nhãn câu trích", quote.label);
  check("dòng nguồn", quote.foot);
  check("nhãn link", quote.linkLabel);

  const links = [];
  const linkRecs = (ctx.linkRecords && ctx.linkRecords.length ? ctx.linkRecords : records)
    .slice()
    .sort((a, b) => String(b.dates.starts_at || b.dates.published_at).localeCompare(String(a.dates.starts_at || a.dates.published_at)));
  for (const r of linkRecs) {
    if (!r.url) continue;
    if (links.some((l) => l.url === r.url)) continue;
    const labelVars = { ...vars, ...Object.fromEntries(Object.entries(r.attrs || {}).filter(([, v]) => v != null && typeof v !== "object")), title: r.title || leadRec.title || "", org: r.org?.name || vars.org, starts_vn: vnDate(r.dates.starts_at || r.dates.published_at), published_vn: vnDate(r.dates.published_at), notice_code: r.attrs?.notice_no || lead.fields.notice_code?.value || "", stars: vars.stars };
    const linkCard = ctx.cardFor ? ctx.cardFor(r) : sourceCfg.card;   // câu chuyện chéo nguồn: nhãn link theo nguồn của chính bản ghi
    links.push({ label: renderParts([{ text: linkCard.link_label }], labelVars), url: r.url });
  }
  for (const l of ctx.extraLinks || []) links.push(l);

  const badges = (sourceCfg.card.badges || []).map((parts) => ["", renderParts(parts, vars)]).filter(([, t]) => t);
  for (const [, t] of badges) check("nhãn phụ", t);

  const matched = ctx.matched || [];
  const relText = matched.length ? `Khớp: ${matched.map((m) => m.label).join(" · ")}` : "";
  check("dòng liên quan", relText);
  for (const m of matched) check("nhãn liên quan", m.label);

  const item = {
    id: null,
    origin: leadRec.provenance.origin,
    source_tier: ctx.sourceCfg.spec.tier,
    license_note: leadRec.provenance.license_note,
    entity: entity.slug,
    lane: ctx.sourceCfg.source.lane,
    name: entity.name,
    color: ctx.color,
    days: ageDays(story.last_at),
    score: story.score,
    strong: lead.strength >= 3,
    fresh: ageDays(story.last_at) <= 1,
    what: headline,
    pain: "",
    vn: ctx.sourceCfg.vn || ["yes", ""],
    badges,
    src: [ctx.sourceCfg.id],
    outlet: sourceCfg.card.outlet,
    links,
    quote,
    detail: {
      desc: facts.map(([k, v]) => `${k}: ${v}`).join(" · "),
      market: "—",
      hiring: lead.fields.function?.value || "—",
      mentions: "—",
    },
    facts,
    event_type: lead.event_type,
    // Biến của mẫu: trang quản trị dựng lại tiêu đề từ đây khi sửa mẫu (render lại, không lấy lại dữ liệu)
    vars: Object.fromEntries(Object.entries(vars).filter(([, v]) => v != null && v !== "").map(([k, v]) => [k, typeof v === "string" ? clipWord(v, 300) : v])),
    matched: matched.map((m) => m.label),
    records: records.map((r) => r.record_id),
    story: { id: story.story_id, n_events: story.n_events },
  };
  // ghi đè có lý do (lớp ghi đè §5.1)
  const applied = [];
  for (const o of ctx.overrides || []) {
    if (o.field === "headline") { item.what = String(o.value); check("tiêu đề (ghi đè)", item.what); }
    else if (o.field === "entity.name") { item.name = String(o.value); }
    else if (o.field === "quote") { /* đã áp ở trên */ }
    else applied.push(o.field);
    if (o.field !== "quote") applied.push(o.field);
  }
  if (applied.length) item.overrides = [...new Set(applied)].map((f) => f);
  return { item, errors };
}

// ---------- luật liên quan của gói ----------

export function matchRules(pack, eventTypes, tags, eventType) {
  return (pack.relevance || []).filter((r) => {
    const w = r.when || {};
    if (w.event_type && !w.event_type.includes(eventType)) return false;
    if (w.subject_tags_any && !w.subject_tags_any.some((t) => (tags || []).includes(t))) return false;
    return true;
  });
}

// ---------- một nguồn, một lần chạy: L0 → L1 → L2 ----------

export function loadSource(src, run, root = ROOT) {
  const all = loadConfigs(root);
  const cfg = all.sources[src];
  if (!cfg) throw new Error(`Không có cấu hình cho nguồn "${src}" (config/sources/).`);
  const read = (p) => readJson(path.join(root, p));
  const schemas = {
    envelope: read("schemas/raw_envelope.schema.json"),
    record: read("schemas/source_record.schema.json"),
    event: read("schemas/event.schema.json"),
  };
  const { envelopes, kind, note, log } = toEnvelopes(src, run, root);

  // content_version giữa các lần chạy (kien-truc/04 §2.2): đọc bản ghi của các lần chạy khác của nguồn này;
  // cùng external_id mà content_hash khác thì tăng phiên bản, giống thì giữ phiên bản cũ
  const prior = new Map();
  const dir = path.join(root, "data", src);
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const m = f.match(/^records-(.+)\.json$/);
    if (!m || m[1] === run) continue;
    for (const r of readJson(path.join(dir, f))) {
      const k = `${r.owner_tenant_id ?? ""}|${r.external_id}`, p = prior.get(k) || { max: 0, byHash: new Map() };
      p.max = Math.max(p.max, r.content_version || 1); p.byHash.set(r.content_hash, r.content_version || 1); prior.set(k, p);
    }
  }
  const versionOf = (env, externalId) => {
    const hash = sha256(stable(env.payload)), p = prior.get(`${env.owner_tenant_id ?? ""}|${externalId}`);
    return { contentHash: hash, contentVersion: !p ? 1 : p.byHash.get(hash) ?? p.max + 1 };
  };

  const quarantine = [];
  const records = [];
  const recordsById = new Map();
  for (const env of envelopes) {
    const envErrs = validate(schemas.envelope, env);
    if (envErrs.length) { quarantine.push({ layer: "L0", reason: "schema_invalid", detail: envErrs.slice(0, 4), run }); continue; }
    let record;
    try {
      record = mapRecord(env, cfg.mapping).record;
      const v = versionOf(env, record.external_id);
      if (v.contentVersion !== record.content_version) record = mapRecord(env, cfg.mapping, v).record;
    } catch (e) {
      quarantine.push({ layer: "L1", reason: "mapping_failed", detail: e.message, envelope_id: env.envelope_id, run });
      continue;
    }
    const reasons = recordGate(record, schemas.record);
    for (const f of cfg.mapping.filters || []) if (cond(f.when, record)) reasons.push({ reason: f.reason, detail: "bộ lọc nguồn" });
    if (reasons.length) {
      quarantine.push({ layer: "L1", reason: reasons[0].reason, detail: reasons.map((r) => r.detail || r.reason).flat().slice(0, 6), record_id: record.record_id, run });
      continue;
    }
    // Cùng external_id trong một lượt chạy: giữ bản có ngày cập nhật mới nhất (kien-truc/04 §2.2), đếm bản bị bỏ
    const prevIdx = records.findIndex((r) => r.external_id === record.external_id && (r.owner_tenant_id ?? null) === (record.owner_tenant_id ?? null));
    if (prevIdx >= 0) {
      const prev = records[prevIdx];
      const stamp = (r) => Date.parse(r.dates.updated_at || r.dates.published_at || r.dates.starts_at || r.dates.observed_at || 0) || 0;
      const keepNew = stamp(record) > stamp(prev);
      quarantine.push({ layer: "L1", reason: "duplicate_in_run", detail: `trùng external_id ${record.external_id}; giữ bản ${keepNew ? "sau" : "trước"}`, record_id: (keepNew ? prev : record).record_id, run });
      if (!keepNew) continue;
      recordsById.delete(prev.record_id);
      records.splice(prevIdx, 1);
    }
    records.push(record);
    recordsById.set(record.record_id, record);
  }

  const { events, quarantined } = extractEvents(records, cfg, all.eventTypes);
  quarantine.push(...quarantined.map((q) => ({ ...q, run })));
  const eventsOk = [];
  for (const ev of events) {
    const reasons = eventGate(ev, recordsById, schemas.event);
    if (reasons.length) {
      quarantine.push({ layer: "L2", reason: reasons[0].reason, detail: reasons.map((r) => r.detail).filter(Boolean).slice(0, 4), event_id: ev.event_id, run });
      continue;
    }
    eventsOk.push(ev);
  }
  return { all, cfg, envelopes, kind, note, log, records, events: eventsOk, quarantine, recordsById, schemas };
}
