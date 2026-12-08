import type { CardView } from '../reader/data.ts';
import { formatDate, laneLabel } from '../reader/format.ts';
import type { CompanyLink, CompanyProfile } from './describe.ts';

/**
 * Bản `.md` của trang Công ty cho agent (planning/doc-nhu-san-pham-tin-ai.md việc 7).
 * Chỉ in dữ liệu có thật trong DB: mô tả đã qua kiểm nguồn và tin còn công khai.
 */

export interface CompanyMarkdownInput {
  id: string;
  name: string;
  links: CompanyLink[];
  profile: CompanyProfile | null;
  cards: CardView[];
  generatedAt?: Date;
}

const LINK_LABELS: Record<CompanyLink['kind'], string> = {
  web: 'Web',
  github: 'GitHub',
  x: 'X',
};

function escapeMd(value: unknown): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/([[\]])/g, '\\$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function linkLine(link: CompanyLink): string {
  return `- ${LINK_LABELS[link.kind]}: <${link.url}>`;
}

export function renderCompanyMarkdown(input: CompanyMarkdownInput): string {
  const { name } = input;
  const lines: string[] = [`# ${escapeMd(name)}`, ''];

  if (input.links.length > 0) {
    lines.push(...input.links.map(linkLine), '');
  }

  lines.push('## Giới thiệu', '');
  const sentences = input.profile?.sentences ?? [];
  if (sentences.length === 0) {
    lines.push('Đang thu thập thêm nguồn.');
  } else {
    for (const sentence of sentences) {
      lines.push(`- ${escapeMd(sentence.text)} — [nguồn](${sentence.url})`);
      if (sentence.evidence) lines.push(`  > ${escapeMd(sentence.evidence)}`);
    }
    if (sentences.length < 5) {
      lines.push('', `Mới có ${sentences.length} câu đạt kiểm nguồn. Đang thu thập thêm nguồn.`);
    }
  }
  lines.push('');

  lines.push(`## Tin trên Radar (${input.cards.length})`, '');
  if (input.cards.length === 0) {
    lines.push('Chưa có tin công khai nào.');
  } else {
    for (const card of input.cards) {
      const date = card.sourceDate ?? card.published_at ?? '';
      const title = escapeMd(card.headline_vi ?? 'Không có tiêu đề');
      const source = card.sourceUrl ? ` — [nguồn](${card.sourceUrl})` : '';
      lines.push(`- ${formatDate(date)} · ${escapeMd(laneLabel(card.lane))} — [${title}](/news/${card.id})${source}`);
    }
  }
  lines.push('');

  if (input.profile) {
    lines.push(
      `<!-- mô tả: ${input.profile.model} · viết ${input.profile.writtenAt} · ${sentences.length} câu đạt -->`,
      '',
    );
  }
  return lines.join('\n');
}
