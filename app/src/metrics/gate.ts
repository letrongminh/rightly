import type { Db } from '../db/connect.ts';

/**
 * Cổng 25/12 đo trên Radar công khai (planning/mo-radar-va-do-cong.md,
 * CPO 07/12/2026). Hàm THUẦN với DB: không ghi gì, cùng dữ liệu cho cùng kết quả.
 *
 * Chỉ số chính: % người xem quay lại ở ≥ 2 ngày khác nhau (giờ VN) trong cửa sổ
 * 7 ngày tính cả ngày đầu. Chỉ số phụ: số người đăng ký nhận tin.
 * Tỷ lệ quay lại chỉ tính trên nhóm có định danh (đã đồng ý cookie hoặc đã đăng
 * nhập); người không đồng ý chỉ vào `visit_count_day` nên không bị đếm riêng.
 */

export const GATE_THRESHOLDS = {
  /** Dưới mức này thì chưa đủ mẫu, không kết luận. */
  minViewers: 150,
  /** CONTINUE: tỷ lệ quay lại ≥ mức này VÀ số đăng ký ≥ continueSignups. */
  continueReturnRate: 0.25,
  continueSignups: 30,
  /** KILL: tỷ lệ quay lại < mức này VÀ số đăng ký < killSignups. */
  killReturnRate: 0.1,
  killSignups: 10,
} as const;

/** Cửa sổ 7 ngày tính cả ngày đầu: ngày thứ hai ≤ ngày đầu + 6. */
export const GATE_WINDOW_DAYS = 7;

export type GateVerdict = 'CHUA_DU_MAU' | 'CONTINUE' | 'KILL' | 'DOI_HUONG';

export interface GateOptions {
  /** Ngày đầu của cửa sổ đo, YYYY-MM-DD giờ VN. */
  start: string;
  /** Ngày cuối của cửa sổ đo, YYYY-MM-DD giờ VN. */
  end: string;
  /** "Hôm nay" để xét pending; mặc định ngày VN hiện tại. */
  today?: string;
}

export interface GateDay {
  day: string;
  /** Lượt xem gộp (mọi người, kể cả không đồng ý và CPO). */
  views: number;
  /** Người có định danh xem trong ngày. */
  viewers: number;
  /** Người có định danh lần đầu xuất hiện trong ngày. */
  newViewers: number;
  /** Người quay lại lần đầu (ngày thứ hai) trong ngày, trong cửa sổ 7 ngày. */
  returners: number;
  /** Đăng ký nhận tin tạo trong ngày. */
  signups: number;
}

export interface GateResult {
  start: string;
  end: string;
  today: string;
  viewers: number;
  returners: number;
  /** Chưa quay lại nhưng ngày đầu còn trong cửa sổ 7 ngày, chưa kết luận. */
  pending: number;
  returnRate: number;
  signups: number;
  daily: GateDay[];
  /** Số người xem khác nhau theo mã giới thiệu (việc chia sẻ sau dùng). */
  byRef: Record<string, number>;
  verdict: GateVerdict;
  thresholds: typeof GATE_THRESHOLDS;
}

const DAY_MS = 86_400_000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function assertDay(day: string, label: string): string {
  if (!DAY_PATTERN.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) {
    throw new Error(`${label} phải là ngày YYYY-MM-DD, nhận ${JSON.stringify(day)}`);
  }
  return day;
}

/** Ngày VN (UTC+7) dạng YYYY-MM-DD của một mốc thời gian. */
export function vnDayOf(date: Date): string {
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Cộng/trừ ngày trên chuỗi YYYY-MM-DD (không phụ thuộc múi giờ máy chạy). */
export function addDays(day: string, delta: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + delta * DAY_MS).toISOString().slice(0, 10);
}

/** Khoảng cách ngày giữa hai chuỗi YYYY-MM-DD. */
function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

interface VisitRow {
  visitor_key: string;
  day: string;
  ref_code: string | null;
}

export function computeGate(db: Db, options: GateOptions): GateResult {
  const start = assertDay(options.start, 'start');
  const end = assertDay(options.end, 'end');
  const today = assertDay(options.today ?? vnDayOf(new Date()), 'today');

  const visits = db
    .prepare(
      `SELECT visitor_key, day, ref_code FROM visit_day
        WHERE day >= ? AND day <= ?
        ORDER BY visitor_key, day`,
    )
    .all(start, end) as VisitRow[];

  const daysByVisitor = new Map<string, string[]>();
  const refViewers = new Map<string, Set<string>>();
  for (const row of visits) {
    const list = daysByVisitor.get(row.visitor_key) ?? [];
    list.push(row.day);
    daysByVisitor.set(row.visitor_key, list);
    if (row.ref_code) {
      const set = refViewers.get(row.ref_code) ?? new Set<string>();
      set.add(row.visitor_key);
      refViewers.set(row.ref_code, set);
    }
  }

  const viewers = daysByVisitor.size;
  const pendingCutoff = addDays(today, -GATE_WINDOW_DAYS);

  let returners = 0;
  let pending = 0;
  const firstDayOf = new Map<string, string>();
  const returnDayCount = new Map<string, number>();
  for (const [visitor, days] of daysByVisitor) {
    days.sort();
    const first = days[0] as string;
    firstDayOf.set(visitor, first);
    if (days.length >= 2) {
      const second = days[1] as string;
      if (dayDiff(first, second) < GATE_WINDOW_DAYS) {
        returners += 1;
        returnDayCount.set(second, (returnDayCount.get(second) ?? 0) + 1);
      }
    } else if (first > pendingCutoff) {
      // Mới thấy một ngày nhưng còn trong cửa sổ: chưa thể kết luận.
      pending += 1;
    }
  }

  const viewsByDay = new Map<string, number>();
  for (const row of db
    .prepare('SELECT day, views FROM visit_count_day WHERE day >= ? AND day <= ?')
    .all(start, end) as { day: string; views: number }[]) {
    viewsByDay.set(row.day, row.views);
  }

  const viewersByDay = new Map<string, number>();
  for (const row of visits) viewersByDay.set(row.day, (viewersByDay.get(row.day) ?? 0) + 1);

  const signupsByDay = new Map<string, number>();
  for (const row of db
    .prepare('SELECT created_at FROM subscription')
    .all() as { created_at: string }[]) {
    const at = new Date(row.created_at);
    if (Number.isNaN(at.getTime())) continue;
    const day = vnDayOf(at);
    if (day < start || day > end) continue;
    signupsByDay.set(day, (signupsByDay.get(day) ?? 0) + 1);
  }
  const signups = [...signupsByDay.values()].reduce((sum, n) => sum + n, 0);

  const daily: GateDay[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) {
    daily.push({
      day,
      views: viewsByDay.get(day) ?? 0,
      viewers: viewersByDay.get(day) ?? 0,
      newViewers: [...firstDayOf.values()].filter((first) => first === day).length,
      returners: returnDayCount.get(day) ?? 0,
      signups: signupsByDay.get(day) ?? 0,
    });
  }

  const byRef: Record<string, number> = {};
  for (const [ref, set] of refViewers) byRef[ref] = set.size;

  const returnRate = viewers > 0 ? returners / viewers : 0;
  const verdict: GateVerdict =
    viewers < GATE_THRESHOLDS.minViewers
      ? 'CHUA_DU_MAU'
      : returnRate >= GATE_THRESHOLDS.continueReturnRate &&
          signups >= GATE_THRESHOLDS.continueSignups
        ? 'CONTINUE'
        : returnRate < GATE_THRESHOLDS.killReturnRate && signups < GATE_THRESHOLDS.killSignups
          ? 'KILL'
          : 'DOI_HUONG';

  return {
    start,
    end,
    today,
    viewers,
    returners,
    pending,
    returnRate,
    signups,
    daily,
    byRef,
    verdict,
    thresholds: GATE_THRESHOLDS,
  };
}
