import assert from 'node:assert/strict';
import test from 'node:test';
import { voiceLint } from '../../scripts/lib/pipeline.mjs';

/** Dấu "!" trong giá trị chép nguyên văn từ nguồn không bị coi là chữ RIGHTLY viết (lỗi đăng Unikorn 08/12/2026). */
const cfg = { banned_phrases: [], banned_patterns: [], max_words_per_sentence: 25 };

test('"!" nằm trong giá trị nguồn thì qua; "!" do chữ RIGHTLY thì trượt', () => {
  const tagline = 'Build agents faster!';
  const ok = voiceLint(`Ra mắt Acme trên Unikorn: ${tagline}`, cfg, { maxWords: false, sourceValues: [tagline] });
  assert.deepEqual(ok, []);
  const bad = voiceLint(`Acme ra mắt sản phẩm mới! ${tagline}`, cfg, { maxWords: false, sourceValues: [tagline] });
  assert.ok(bad.some((issue: string) => issue.includes('"!"')));
  const noValues = voiceLint(`Ra mắt Acme: ${tagline}`, cfg, { maxWords: false });
  assert.ok(noValues.some((issue: string) => issue.includes('"!"')));
});
