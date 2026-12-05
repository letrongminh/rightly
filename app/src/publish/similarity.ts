/**
 * So trùng nội dung cho bước gộp tin cùng chuyện giữa các nguồn (kien-truc/07
 * §B1b: "gộp trùng giữa các nguồn khi đăng (theo `story_id` + `same_cos`)").
 *
 * Bản cài này là cosine trên túi từ đã gập dấu, tất định và không gọi model:
 * publish chạy trong worker, không được phép chờ sidecar embedding cho mỗi thẻ.
 * `same_cos` của config/ai-providers.json là ngưỡng của vector embedding, không
 * dùng thẳng cho cosine túi từ; ngưỡng ở đây là `SAME_STORY_COS` bên dưới và
 * được đo lại khi có cặp tin thật. Khi cần đúng không gian embedding, truyền
 * `sameStoryCos`/`similarityOf` qua `PublishDeps`.
 */

const STOPWORDS = new Set([
  'va',
  'la',
  'cua',
  'cho',
  'voi',
  'trong',
  'tren',
  'duoi',
  'mot',
  'cac',
  'nhung',
  'khi',
  'de',
  'tu',
  'den',
  'tai',
  'theo',
  've',
  'co',
  'khong',
  'duoc',
  'nay',
  'do',
  'ra',
  'vao',
  'boi',
  'cung',
  'nhu',
  'sau',
  'truoc',
  'giua',
  'and',
  'the',
  'for',
  'with',
  'from',
  'that',
  'this',
]);

/** Gập tiếng Việt như `foldVi` của tầng tìm kiếm, bỏ dấu câu và từ dừng. */
export function foldTokens(text: string): string[] {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

/**
 * Cosine túi từ (term frequency), 0..1. Hai văn bản rỗng → 0. Tất định, không
 * phụ thuộc thứ tự từ.
 */
export function contentSimilarity(a: string, b: string): number {
  const ta = foldTokens(a);
  const tb = foldTokens(b);
  if (ta.length === 0 || tb.length === 0) return 0;
  const fa = new Map<string, number>();
  const fb = new Map<string, number>();
  for (const token of ta) fa.set(token, (fa.get(token) ?? 0) + 1);
  for (const token of tb) fb.set(token, (fb.get(token) ?? 0) + 1);
  let dot = 0;
  for (const [token, count] of fa) dot += count * (fb.get(token) ?? 0);
  if (dot === 0) return 0;
  let na = 0;
  for (const count of fa.values()) na += count * count;
  let nb = 0;
  for (const count of fb.values()) nb += count * count;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/**
 * Ngưỡng mặc định cho cosine túi từ. Thấp hơn `same_cos` (0,93–0,95) của
 * embedding vì túi từ mất trật tự và từ đồng nghĩa; 0,55 là mức "cùng một bản
 * tin được kể lại" đo trên các cặp tin đã chọn (xem nhật ký B1b).
 */
export const SAME_STORY_COS = 0.55;
