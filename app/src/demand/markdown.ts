import { formatDate } from '../reader/format.ts';
import { DEMAND_KIND_LABELS, DEMAND_TREND_LABELS, sourceNameOf, trendExplanation } from './page-data.ts';
import type { DemandCardLink } from './page-data.ts';
import type { DemandClusterDetail } from './trend.ts';

/**
 * Bản `.md` của trang `/demand/<id>` cho agent, như `/companies/<id>.md`
 * (planning/nhu-cau-thi-truong.md việc 3). Chỉ in dữ liệu có thật trong DB:
 * câu trích nguyên văn do bộ gán cụm đã kiểm, nguồn và ngày của từng tín hiệu.
 * Không lời chào hàng, không gọi công ty nào là "cơ hội" (nguyên tắc 15).
 */

export interface DemandMarkdownInput {
  cluster: DemandClusterDetail;
  sourceNames: Map<string, string>;
  cardLinks: Map<string, DemandCardLink>;
  generatedAt?: Date;
}

function escapeMd(value: unknown): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/([[\]])/g, '\\$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function renderDemandMarkdown(input: DemandMarkdownInput): string {
  const { cluster } = input;
  const lines: string[] = [`# ${escapeMd(cluster.label)}`, ''];

  lines.push(
    `- Loại: ${DEMAND_KIND_LABELS[cluster.kind]}`,
    `- Tín hiệu: ${cluster.count}`,
    `- Xu hướng: ${DEMAND_TREND_LABELS[cluster.trend]} (${trendExplanation(cluster)})`,
    `- Địa chỉ: /demand/${encodeURIComponent(cluster.id)}`,
    '',
    '## Tín hiệu',
    '',
  );

  if (cluster.signals.length === 0) {
    lines.push('Chưa có tín hiệu nào.');
  } else {
    for (const signal of cluster.signals) {
      const source = sourceNameOf(input.sourceNames, signal.sourceId);
      const parts = [`${formatDate(signal.occurredAt)} · ${escapeMd(source)}`, `“${escapeMd(signal.quote)}”`];
      if (signal.url) parts.push(`[nguồn](${signal.url})`);
      const card = input.cardLinks.get(signal.recordId);
      if (card) parts.push(`[Tin RIGHTLY](/news/${card.id})`);
      lines.push(`- ${parts.join(' — ')}`);
    }
  }
  lines.push('');

  const generatedAt = (input.generatedAt ?? new Date()).toISOString();
  lines.push(`<!-- cụm: ${cluster.id} · sinh lúc ${generatedAt} -->`, '');
  return lines.join('\n');
}
