// card-checks.mjs — thư viện kiểm MỘT thẻ, tách từ scripts/feed-check.mjs để
// dùng chung cho hai đường (kien-truc/06 B1b):
//
//   1. feed-check.mjs  — kiểm các thẻ đã dựng trong prototype/rightly.html;
//   2. feed-check.mjs --db <file> — kiểm các thẻ đã ĐĂNG trong DB (cùng bộ luật).
//
// Luật giữ nguyên như bản cũ: mỗi thẻ phải có link kiểm chứng được, có ngày,
// câu trích ≤ 300 ký tự, truy ngược được bản ghi, và mọi con số trên thẻ phải
// có trong bản ghi hoặc trường sự kiện (kien-truc/04 §2–§5, prd/07 §3–§5).
// Chỉ đọc, không sửa.

/** Ngày dd/mm/yyyy như thẻ hiển thị. */
export function vnDayText(s) {
  const d = new Date(s);
  if (!s || Number.isNaN(d.getTime())) return "";
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

/** Mọi cụm số trên một chuỗi, giữ nguyên dấu phân cách: "1.000.000", "2,5". */
export function numberTokens(text) {
  return String(text ?? "").match(/\d+(?:[.,]\d+)*/g) || [];
}

/**
 * Các cách viết của cùng một số để so với văn bản nguồn: bản ghi ghi 1000000,
 * thẻ viết 1.000.000 hay 1,000,000 đều là một số. Trả về danh sách chuỗi.
 */
export function numberVariants(token) {
  const out = new Set([token]);
  out.add(token.replace(/,/g, "."));
  out.add(token.replace(/\./g, ""));
  const normalized = token.replace(/\./g, "").replace(",", ".");
  const n = Number(normalized);
  if (Number.isFinite(n)) {
    out.add(String(n));
    out.add(String(Math.trunc(n)) === String(n) ? String(n) : String(n).replace(".", ","));
    try {
      out.add(new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 6 }).format(n));
      out.add(new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(n));
    } catch {
      // Intl thiếu dữ liệu: vẫn còn các biến thể ở trên.
    }
  }
  return [...out];
}

/** Con số này có trong văn bản nguồn không (theo bất kỳ cách viết nào). */
export function numberInSource(token, hayText) {
  return numberVariants(token).some((variant) => variant.length > 0 && hayText.includes(variant));
}

function datesOfRecord(record) {
  return record && record.dates && typeof record.dates === "object" ? Object.values(record.dates) : [];
}

/**
 * Tập "nguồn số" của một thẻ: mọi bản ghi thẻ trỏ tới + mọi trường có kiểu của
 * sự kiện dùng đúng bản ghi đó. Đây là toàn bộ chỗ một con số được phép lấy.
 */
export function sourceNumbers(item, recordsById, events) {
  const hay = new Set();
  const records = Array.isArray(item.records) ? item.records : [];
  for (const rid of records) {
    const rec = recordsById.get(rid);
    if (!rec) continue;
    hay.add(JSON.stringify(rec));
    for (const d of datesOfRecord(rec)) {
      if (!d) continue;
      hay.add(String(d));
      hay.add(vnDayText(d));
    }
  }
  for (const ev of events) {
    for (const v of ev.evidence || []) {
      if (!records.includes(v.record_id)) continue;
      for (const f of Object.values(ev.fields || {})) {
        if (f == null) continue;
        if (typeof f === "object" && "value" in f) hay.add(String(f.value));
        else hay.add(String(f));
      }
    }
  }
  return hay;
}

/**
 * Kiểm một thẻ kiểu `item` của prototype (cũng là kiểu dựng từ bảng `card`).
 * Trả danh sách lỗi; rỗng là đạt. `ctx` = { recordsById, events, vn? }.
 */
export function checkItemCard(item, ctx) {
  const recordsById = ctx.recordsById ?? new Map();
  const events = ctx.events ?? [];
  const vn = ctx.vn ?? vnDayText;
  const fails = [];
  if (!item || typeof item !== "object") return ["thiếu thẻ"];

  const links = Array.isArray(item.links) ? item.links : [];
  if (!links.length) fails.push(`${item.id} thiếu link`);
  const dateText = `${item.quote?.foot || ""} ${(item.badges || []).map((b) => b[1]).join(" ")}`;
  if (!/\d{1,2}\/\d{1,2}\/\d{4}/.test(dateText)) fails.push(`${item.id} thiếu ngày trên thẻ`);
  const quote = item.quote?.text || "";
  if (quote.length > 300) fails.push(`${item.id} câu trích ${quote.length} ký tự`);
  const records = Array.isArray(item.records) ? item.records : [];
  if (!records.length) fails.push(`${item.id} thiếu records truy ngược`);

  for (const rid of records) {
    if (!recordsById.has(rid)) fails.push(`${item.id}: records trỏ vào ${rid} không có trong lần chạy`);
  }

  const hayText = [...sourceNumbers(item, recordsById, events)].join(" ");
  const shown = [item.what, ...(item.badges || []).map((b) => b[1]), item.quote?.foot || "", ...(item.facts || []).map((f) => f[1])];
  for (const text of shown) {
    for (const token of numberTokens(text)) {
      if (!numberInSource(token, hayText)) fails.push(`${item.id}: số "${token}" không có trong bản ghi/sự kiện`);
    }
  }
  void vn;
  return fails;
}
