/** Giờ Việt Nam bằng `Intl`, không phụ thuộc múi giờ máy chủ (kien-truc/05 §3, §4.3). */
export const DEFAULT_TIME_ZONE = 'Asia/Ho_Chi_Minh';

interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function wallClockAt(instant: Date, timeZone: string): WallClock {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(instant)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

/** Lệch múi giờ tại một mốc, tính bằng phút (giờ địa phương − UTC). */
function offsetMinutesAt(instant: Date, timeZone: string): number {
  const wall = wallClockAt(instant, timeZone);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  return (asUtc - instant.getTime()) / 60_000;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** 'YYYY-MM-DD' theo múi giờ cấu hình (mặc định Asia/Ho_Chi_Minh). */
export function vnDay(now: Date, timeZone: string = DEFAULT_TIME_ZONE): string {
  if (Number.isNaN(now.getTime())) throw new Error('vnDay: mốc thời gian không hợp lệ');
  const wall = wallClockAt(now, timeZone);
  return `${String(wall.year).padStart(4, '0')}-${pad2(wall.month)}-${pad2(wall.day)}`;
}

/** 'YYYY-MM' theo múi giờ cấu hình. */
export function vnMonth(now: Date, timeZone: string = DEFAULT_TIME_ZONE): string {
  const day = vnDay(now, timeZone);
  return day.slice(0, 7);
}

function parseDay(day: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) throw new Error(`atVnTime: ngày phải dạng YYYY-MM-DD, nhận ${day}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function parseClock(clock: string): { hour: number; minute: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock);
  if (!match) throw new Error(`atVnTime: giờ phải dạng HH:MM, nhận ${clock}`);
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

/**
 * Mốc UTC của giờ tường `HH:MM` ngày `YYYY-MM-DD` ở múi giờ cấu hình.
 * Lặp hai lần để đúng cả khi múi giờ có DST (nếu có); Asia/Ho_Chi_Minh cố định +07.
 */
export function atVnTime(day: string, clock: string, timeZone: string = DEFAULT_TIME_ZONE): Date {
  const date = parseDay(day);
  const time = parseClock(clock);
  const wallAsUtc = Date.UTC(date.year, date.month - 1, date.day, time.hour, time.minute, 0);
  let instant = wallAsUtc;
  for (let i = 0; i < 3; i += 1) {
    const offset = offsetMinutesAt(new Date(instant), timeZone);
    const next = wallAsUtc - offset * 60_000;
    if (next === instant) break;
    instant = next;
  }
  return new Date(instant);
}
