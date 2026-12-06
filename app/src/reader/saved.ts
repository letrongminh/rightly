/** Danh sách "Lưu" của người đọc nằm trong trình duyệt; máy chủ chỉ đọc mã từ URL (kien-truc/09 §8). */

/** Trần số mã đọc từ URL (danh sách lưu trong trình duyệt tối đa 200 tin). */
export const MAX_SAVED_IDS = 200;

/** `?ids=3,1,2` → [3, 1, 2]: chỉ số nguyên dương, bỏ trùng, giữ thứ tự (mới lưu trước). */
export function parseSavedIds(raw: string | string[] | undefined): number[] {
  const text = Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '');
  const out: number[] = [];
  for (const part of text.split(',')) {
    if (!/^\d{1,9}$/.test(part.trim())) continue;
    const id = Number(part.trim());
    if (id > 0 && !out.includes(id)) out.push(id);
    if (out.length >= MAX_SAVED_IDS) break;
  }
  return out;
}
