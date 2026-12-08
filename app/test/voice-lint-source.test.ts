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

test('độ dài câu: không đếm tên riêng, giới hạn 50 (CPO 08/12/2026)', async () => {
  const { countedWords } = await import('../src/compose/checks.ts');
  const agency = 'Chi cục Trồng trọt và Bảo vệ thực vật';
  const sentence = `${agency} mời thầu gói số 03 để mua sắm thiết bị, xây dựng phần mềm nội bộ và cơ sở dữ liệu ứng dụng.`;
  // Bỏ cả cụm tên đã biết (kể cả "và" chữ thường bên trong), còn lại chỉ đếm chữ thường.
  assert.equal(countedWords(sentence, [agency]), 23);
  // Không biết tên: từ viết hoa vẫn không đếm.
  assert.equal(countedWords('NVIDIA Vera Rubin chạy trên Amazon EC2 P7 UltraServers.'), 2);
  const { voiceLint } = await import('../../scripts/lib/pipeline.mjs');
  const cfg50 = { banned_phrases: [], banned_patterns: [], max_words_per_sentence: 50 };
  const long = `${agency} ${'mời thầu gói phần mềm '.repeat(12).trim()}.`;
  assert.ok(voiceLint(long, cfg50, { names: [agency] }).some((e: string) => e.includes('câu dài')), '60 từ thường vẫn bị chặn');
  assert.deepEqual(voiceLint(sentence, cfg50, { names: [agency] }), []);
});
