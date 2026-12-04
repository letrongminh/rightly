// cap.mjs — trần chi của MỘT lần chạy script nguồn.
//
// Worker giữ chỗ ngân sách rồi truyền hạn mức còn lại cho runner qua biến môi trường
// RIGHTLY_MAX_TOTAL_USD. Script nguồn không bao giờ được tiêu quá hạn mức đó, kể cả khi
// trần riêng của script cao hơn:
//
//     trần hiệu lực = min(trần riêng của script, RIGHTLY_MAX_TOTAL_USD)
//
// Không có biến môi trường (chạy tay, --dry) thì dùng trần riêng của script.
// Giá trị có nhưng không phải số, hoặc <= 0: ném CapError để script thoát mã 2 — không
// đoán, không chạy với trần 0 (Apify hiểu 0 là "không giới hạn" ở một số chỗ).

export class CapError extends Error {
  constructor(message) {
    super(message);
    this.name = "CapError";
  }
}

/** Trần hiệu lực, tính bằng USD. `ownMaxUsd` là trần riêng của script. */
export function resolveCap(ownMaxUsd, env = process.env) {
  const own = Number(ownMaxUsd);
  if (!Number.isFinite(own) || own < 0) {
    throw new CapError(`Trần riêng của script không hợp lệ: ${String(ownMaxUsd)}`);
  }
  const raw = env.RIGHTLY_MAX_TOTAL_USD;
  if (raw === undefined || raw === null || String(raw).trim() === "") return own;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new CapError(`RIGHTLY_MAX_TOTAL_USD không hợp lệ: ${String(raw)} (phải là số > 0)`);
  }
  return Math.min(own, value);
}

/** Mã thoát cho lỗi trần: 2 (lỗi cấu hình), khác 1 (lỗi chạy). */
export function exitCodeFor(error) {
  return error instanceof CapError || error?.name === "CapError" ? 2 : 1;
}

/**
 * Trần cho MỘT lần gọi khi script chia hạn mức cho nhiều truy vấn.
 * Làm tròn XUỐNG 3 chữ số thập phân để tổng các lần không vượt hạn mức đã giữ chỗ.
 */
export function perRunUsd(cap, count) {
  if (!Number.isFinite(cap) || cap <= 0) throw new CapError(`Hạn mức không hợp lệ: ${String(cap)}`);
  if (!Number.isInteger(count) || count < 1) throw new CapError(`Số lần chạy không hợp lệ: ${String(count)}`);
  const value = Math.floor((cap / count) * 1000 + 1e-9) / 1000;
  if (value <= 0) throw new CapError(`Hạn mức $${cap} quá nhỏ cho ${count} lần chạy`);
  return value;
}

