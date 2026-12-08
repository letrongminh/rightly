/** Tiện ích hiển thị cho app đọc: ngày giờ Việt Nam, nhãn làn/chủ đề, cắt chữ, escape HTML. */

export const TIME_ZONE = 'Asia/Ho_Chi_Minh';

const DATE_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const ISO_DAY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  weekday: 'long',
});

/** "02/12/2026" theo giờ Việt Nam; chuỗi hỏng trả "—". */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return DATE_FORMATTER.format(date);
}

/** "Thứ Tư 02/12/2026" từ ngày VN dạng YYYY-MM-DD. */
export function formatVnDay(day: string): string {
  const date = new Date(`${day}T12:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return day;
  const weekday = WEEKDAY_FORMATTER.format(date);
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${formatDate(date.toISOString())}`;
}

/** Ngày Việt Nam dạng YYYY-MM-DD (dùng so "số mới nhất" với hôm nay). */
export function vnIsoDay(date: Date = new Date()): string {
  return ISO_DAY_FORMATTER.format(date);
}

/**
 * Số phút đọc của một tin hay một số, tính tròn lên (AlphaSignal và mục lục số
 * đều ghi thời gian đọc — research/R10, kien-truc/07 §12). 200 từ mỗi phút,
 * tối thiểu 1 phút; chữ rỗng vẫn 1 phút.
 */
export function readingMinutes(text: string | null | undefined): number {
  const words = String(text ?? '')
    .trim()
    .split(/\s+/u)
    .filter((word) => word.length > 0).length;
  return Math.max(1, Math.ceil(words / 200));
}

/** Ngày của một mốc ISO nếu chỉ cần phần ngày. */
export function dateOf(iso: string | null | undefined): string {
  return formatDate(iso);
}

export const LANE_LABELS: Record<string, string> = {
  product: 'Sản phẩm',
  invest: 'Đầu tư',
  event: 'Sự kiện',
  demand: 'Nỗi đau đang lên',
};

export const LANE_ORDER = ['product', 'invest', 'event'] as const;

export function laneLabel(lane: string | null | undefined): string {
  if (!lane) return 'Tin';
  return LANE_LABELS[lane] ?? lane;
}

export function laneClass(lane: string | null | undefined): string {
  return lane && LANE_LABELS[lane] ? `lane-${lane}` : 'lane-event';
}

const TAG_LABELS: Record<string, string> = {
  'segment:saas': 'SaaS',
  'segment:ai-consulting': 'Tư vấn AI',
  'segment:public-sector': 'Khu vực công',
  // CPO 07/12/2026 (nguyên tắc 15): RIGHTLY không gọi ai là đối thủ thay người đọc.
  'product:competitor-tool': 'Công cụ cùng mảng',
  'topic:ai-tooling': 'Công cụ AI',
  'topic:market': 'Thị trường',
  'topic:demand': 'Nhu cầu thị trường',
  'topic:ai-adoption': 'Ứng dụng AI',
  'segment:public_sector': 'Khu vực công',
};

/** Nhãn đọc được của một nhãn chọn tin trong `config/selection`; lạ thì lấy phần sau dấu hai chấm. */
export function tagLabel(tag: string): string {
  if (TAG_LABELS[tag]) return TAG_LABELS[tag];
  const index = tag.indexOf(':');
  return index >= 0 ? tag.slice(index + 1) : tag;
}

/** Cắt ở ranh giới từ, không cắt giữa từ (DESIGN §4, F12). */
export function clipWords(text: string, max: number): string {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const head = (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.!?-]+$/, '');
  return `${head}…`;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** ISO ngắn gọn cho thuộc tính thời gian; rỗng nếu hỏng. */
export function isoOrEmpty(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

/** Hai chữ viết tắt cho ô thực thể: "HubSpot Prospecting Agent" → "HP"; "APIZ" → "AP". */
export function entityInitials(name: string | null | undefined): string {
  const words = String(name ?? '')
    .replace(/[()[\]{}"'“”‘’.,:;!?]/gu, ' ')
    .split(/\s+/u)
    .filter((word) => /\p{L}|\p{N}/u.test(word));
  const [one, two] = words;
  if (one === undefined) return '?';
  const first = Array.from(one);
  const letters = two !== undefined ? [first[0] ?? '', Array.from(two)[0] ?? ''] : first.slice(0, 2);
  return letters.join('').toLocaleUpperCase('vi-VN');
}

/** Số tông màu của ô thực thể (bảng cố định `--av-0`…`--av-7` trong rightly.css). */
export const AVATAR_TONES = 8;

/** Tông màu tất định theo mã thực thể (FNV-1a), cùng thực thể luôn cùng màu. */
export function avatarTone(key: string | null | undefined): number {
  let hash = 0x811c9dc5;
  for (const ch of String(key ?? '')) {
    hash ^= ch.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % AVATAR_TONES;
}
