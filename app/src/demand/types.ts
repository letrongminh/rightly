/** Loại nhu cầu: thị trường đang hỏi, đang mua hay đang tuyển. */
export type DemandKind = 'ask' | 'buy' | 'hire';

export const DEMAND_KINDS: readonly DemandKind[] = ['ask', 'buy', 'hire'];

/**
 * Kiểu sự kiện được coi là tín hiệu nhu cầu (planning/nhu-cau-thi-truong.md).
 * `social_post` chỉ là ứng viên: LLM còn phải xác nhận `is_demand`.
 */
export const DEMAND_EVENT_TYPES = [
  'discussion',
  'complaint',
  'social_post',
  'tender',
  'hiring',
] as const;

/**
 * Loại nhu cầu bắt buộc theo kiểu sự kiện. Bản ghi nhiều kiểu thì lấy kiểu mạnh
 * nhất theo thứ tự mua → tuyển → hỏi: một gói thầu là "mua", không phải "hỏi".
 */
export function kindForEventTypes(eventTypes: readonly string[]): DemandKind | null {
  const set = new Set(eventTypes);
  if (set.has('tender')) return 'buy';
  if (set.has('hiring')) return 'hire';
  if (set.has('discussion') || set.has('complaint') || set.has('social_post')) return 'ask';
  return null;
}

export interface DemandClusterRow {
  id: string;
  kind: DemandKind;
  label: string;
  slug: string;
  created_at: string;
  updated_at: string;
  merged_into: string | null;
}

export interface DemandSignalRow {
  record_id: string;
  cluster_id: string;
  kind: DemandKind;
  quote: string;
  quote_field: 'title' | 'text';
  occurred_at: string;
  source_id: string;
  merged_from: string | null;
  model: string | null;
  assigned_at: string;
}
