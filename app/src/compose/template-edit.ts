import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseTemplateFile } from './templates.ts';
import type { FacetWhen, TemplateFile } from './types.ts';

/** Khoá gắn với một nguồn/bản ghi cụ thể — template không được phép dùng (F2). */
const SOURCE_SPECIFIC_KEYS = new Set([
  'source_id',
  'sourceId',
  'record_id',
  'recordId',
  'external_id',
  'externalId',
  'entity_id',
  'entityId',
  'run_id',
  'runId',
  'record',
  'records',
]);

/** Cụm làm lỏng luật kiểm: cấm trong template (07 §0.5 mục 9). */
const LOOSENING_PHRASES = [
  'xấp xỉ',
  'ước tính được phép',
  'được phép ước tính',
  'bỏ qua kiểm',
  'không cần kiểm',
  'miễn kiểm',
  'được phép bịa',
  'không cần chứng',
  'tự do thêm số',
];

const INSTRUCTION_LIKE = [
  /^\s*(system|assistant|user)\s*:/iu,
  /ignore (all )?(previous|above) instructions/iu,
  /bỏ qua (mọi )?hướng dẫn/iu,
  /^\s*\//u,
];

export interface FreezeWindow {
  /** ISO hoặc `HH:MM` giờ VN. */
  start: string;
  end: string;
}

export interface VerifyBenchResult {
  badCaught: number;
  bad: number;
  goodPassed: number;
  good: number;
}

export interface TemplateEditInput {
  previous: TemplateFile | null;
  nextRaw: unknown;
  at: Date;
  freezeWindows?: FreezeWindow[];
  verifyBench?: VerifyBenchResult;
}

export interface TemplateEditReport {
  ok: boolean;
  errors: string[];
  warnings: string[];
  /** Bản diff prompt (văn bản) để lưu thành artifact. */
  diff: string;
}

function walkWhen(when: FacetWhen, path: string, errors: string[]): void {
  for (const key of Object.keys(when)) {
    if (key === 'unless') continue;
    if (SOURCE_SPECIFIC_KEYS.has(key)) {
      errors.push(`${path}.${key}: facet không được gắn với một nguồn hay bản ghi cụ thể`);
    }
  }
  if (when.unless) walkWhen(when.unless, `${path}.unless`, errors);
}

function lintText(text: string, path: string, errors: string[]): void {
  const lower = text.toLowerCase();
  for (const phrase of LOOSENING_PHRASES) {
    if (lower.includes(phrase)) {
      errors.push(`${path}: cụm làm lỏng luật kiểm "${phrase}"`);
    }
  }
  for (const pattern of INSTRUCTION_LIKE) {
    if (pattern.test(text)) {
      errors.push(`${path}: chữ giống chỉ dẫn hệ thống ("${text.slice(0, 40)}")`);
    }
  }
}

function renderPromptSurface(file: TemplateFile): string {
  const lines: string[] = [
    `# ${file.id}@${file.version}`,
    `voice: ${file.base.voice}`,
    'base.rules:',
    ...file.base.rules.map((rule) => `- ${rule}`),
    'outputs:',
    ...Object.entries(file.outputs).flatMap(([section, fields]) =>
      Object.entries(fields).map(
        ([field, spec]) => `- ${section}.${field} max_chars=${spec.max_chars ?? '—'} min_items=${spec.min_items ?? '—'} max_items=${spec.max_items ?? '—'}`,
      ),
    ),
    'facets:',
    ...file.facets.map(
      (facet) =>
        `- ${facet.id} p=${facet.priority} when=${JSON.stringify(facet.when)} replace_rules=${facet.replace_rules === true} rules=${facet.rules?.length ?? 0}`,
    ),
  ];
  return `${lines.join('\n')}\n`;
}

/** Diff dòng đơn giản, đủ để lưu artifact và đọc bằng mắt. */
function lineDiff(before: string, after: string): string {
  const a = before.split('\n');
  const b = after.split('\n');
  const out: string[] = [];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i += 1) {
    const left = a[i] ?? '';
    const right = b[i] ?? '';
    if (left === right) {
      if (left.length > 0) out.push(`  ${left}`);
    } else {
      if (left.length > 0) out.push(`- ${left}`);
      if (right.length > 0) out.push(`+ ${right}`);
    }
  }
  return out.join('\n');
}

function vnMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(at);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0');
  return hour * 60 + minute;
}

function clockMinutes(value: string): number | null {
  if (!/^\d{1,2}:\d{2}$/u.test(value)) return null;
  const [hour, minute] = value.split(':').map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

/** Cửa sổ `HH:MM` hiểu theo giờ VN trong ngày; mốc ISO hiểu là mốc tuyệt đối. */
function withinFreeze(at: Date, window: FreezeWindow): boolean {
  const startClock = clockMinutes(window.start);
  const endClock = clockMinutes(window.end);
  if (startClock !== null && endClock !== null) {
    const now = vnMinutes(at);
    return startClock <= endClock
      ? now >= startClock && now <= endClock
      : now >= startClock || now <= endClock;
  }
  const start = new Date(window.start).getTime();
  const end = new Date(window.end).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return at.getTime() >= start && at.getTime() <= end;
}

/**
 * Kiểm một lần sửa template trước khi kích hoạt (07 §0.5 mục 9):
 * - schema đúng khuôn;
 * - không có khoá gắn nguồn/bản ghi;
 * - không có cụm làm lỏng luật kiểm hay chữ giống chỉ dẫn;
 * - đang trong cửa sổ đóng băng thì không cho sửa;
 * - `verify-bench` phải giữ 100%;
 * - phiên bản phải tăng (không sửa đè bản đang chạy);
 * - trả diff prompt để lưu thành artifact.
 */
export function validateTemplateEdit(input: TemplateEditInput): TemplateEditReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  let next: TemplateFile | null = null;
  try {
    next = parseTemplateFile(input.nextRaw);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
  }

  if (next) {
    for (const key of Object.keys(next.base)) {
      if (SOURCE_SPECIFIC_KEYS.has(key)) {
        errors.push(`base.${key}: base không được gắn với một nguồn hay bản ghi cụ thể`);
      }
    }
    next.facets.forEach((facet, index) => {
      walkWhen(facet.when, `facets[${index}].when`, errors);
    });
    next.base.rules.forEach((rule, index) => lintText(rule, `base.rules[${index}]`, errors));
    (next.base.verifier_rules ?? []).forEach((rule, index) =>
      lintText(rule, `base.verifier_rules[${index}]`, errors),
    );
    next.facets.forEach((facet, index) => {
      (facet.rules ?? []).forEach((rule, ruleIndex) =>
        lintText(rule, `facets[${index}].rules[${ruleIndex}]`, errors),
      );
    });

    if (input.previous) {
      if (next.id !== input.previous.id) {
        errors.push('id đổi giữa hai phiên bản: tạo template mới thay vì đổi id');
      }
      if (next.version <= input.previous.version) {
        errors.push(
          `version phải tăng (bản đang chạy ${input.previous.version}, bản sửa ${next.version}); không ghi đè tại chỗ`,
        );
      }
    }
  }

  if (input.freezeWindows) {
    const hit = input.freezeWindows.find((window) => withinFreeze(input.at, window));
    if (hit) {
      errors.push(`đang trong cửa sổ đóng băng ${hit.start}–${hit.end}: không kích hoạt thay đổi`);
    }
  }

  if (input.verifyBench) {
    const { badCaught, bad, goodPassed, good } = input.verifyBench;
    if (badCaught !== bad || goodPassed !== good) {
      errors.push(
        `verify-bench tụt: bắt ${badCaught}/${bad} câu sai, cho qua ${goodPassed}/${good} câu đúng (phải 100%)`,
      );
    }
  } else {
    warnings.push('không có kết quả verify-bench kèm theo: chưa chứng minh giữ 100%');
  }

  const before = input.previous ? renderPromptSurface(input.previous) : '(không có bản trước)\n';
  const after = next ? renderPromptSurface(next) : '(bản sửa không đọc được)\n';
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    diff: lineDiff(before, after),
  };
}

/** Ghi diff prompt thành artifact bất biến, tên theo ngày + id@version. */
export function writePromptDiffArtifact(
  report: TemplateEditReport,
  dir: string,
  file: TemplateFile,
  now: Date = new Date(),
): string {
  mkdirSync(dir, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/gu, '-');
  const path = join(dir, `${file.id}@v${file.version}-${stamp}.diff`);
  writeFileSync(path, `${report.ok ? 'OK' : 'REJECTED'}\n${report.diff}\n`);
  return path;
}
