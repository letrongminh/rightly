import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createScriptFetchRunner, resolveFetchScript } from '../src/jobs/fetch.ts';
import type { ScriptExecInput } from '../src/jobs/fetch.ts';
import { buildComposePrompt } from '../src/compose/prompt.ts';
import { COMPOSE_CHECKS, findCopiedWindow } from '../src/compose/checks.ts';
import {
  extractArticle,
  parseFeed,
  robotsAllows,
  selectItems,
} from '../../scripts/lib/feed.mjs';
import {
  originOutcome,
  parseBatchPage,
  parseSitemap,
  pickBatchArticles,
  pickOriginLinks,
} from '../../scripts/lib/thebatch.mjs';

const FIXTURES = fileURLToPath(new URL('./fixtures/', import.meta.url));
const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const T0 = new Date('2026-12-08T00:00:00.000Z');

function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), 'utf8');
}

type TestContext = import('node:test').TestContext;

function tempDir(t: TestContext): string {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-ai-news-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeRunLog(dataDir: string, sourceId: string, runId: string): void {
  const dir = join(dataDir, sourceId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'latest.txt'), runId);
  writeFileSync(
    join(dir, `run-${runId}.json`),
    JSON.stringify({
      run_id: runId,
      connector: 'feed',
      status: 'SUCCEEDED',
      started: new Date(T0.getTime() - 60_000).toISOString(),
      finished: T0.toISOString(),
      fetched: 3,
      valid: 2,
      duplicates: 1,
      cost_usd: 0,
    }),
  );
}

// ===== RSS 2.0 / Atom =====
test('đọc RSS 2.0: tiêu đề, link, ngày, tóm tắt đã bóc HTML', () => {
  const parsed = parseFeed(fixture('feed-rss.xml'));
  assert.equal(parsed.format, 'rss');
  assert.equal(parsed.title, 'OpenAI News');
  assert.equal(parsed.items.length, 3);

  const first = parsed.items[0]!;
  assert.equal(first.title, 'OpenAI ra mắt mô hình mới & nhanh hơn');
  assert.equal(first.link, 'https://openai.com/index/new-model/');
  assert.equal(first.date, '2026-12-07T09:00:00.000Z');
  assert.equal(first.summary, 'Mô hình mới chạy nhanh hơn bản trước.');
  assert.equal(parsed.items[2]!.date, null);
});

test('đọc Atom: lấy link rel=alternate, bỏ link self', () => {
  const parsed = parseFeed(fixture('feed-atom.xml'));
  assert.equal(parsed.format, 'atom');
  assert.equal(parsed.items.length, 2);
  const first = parsed.items[0]!;
  assert.equal(first.link, 'https://deepmind.google/blog/alpha/');
  assert.equal(first.date, '2026-12-06T10:00:00.000Z');
  assert.equal(first.summary, 'Mô hình Alpha đạt kết quả mới.');
  const second = parsed.items[1]!;
  assert.equal(second.link, 'https://deepmind.google/blog/gemma/');
});

test('lọc tin: cắt maxItems, bỏ tin quá maxAgeDays, tin không ngày xếp cuối', () => {
  const items = parseFeed(fixture('feed-rss.xml')).items;
  const newestOnly = selectItems(items, { maxItems: 1, maxAgeDays: 30, now: T0 });
  assert.deepEqual(newestOnly.items.map((item) => item.link), ['https://openai.com/index/new-model/']);

  const aged = selectItems(items, { maxItems: 10, maxAgeDays: 30, now: T0 });
  assert.equal(aged.droppedOld, 1);
  assert.deepEqual(
    aged.items.map((item) => item.link),
    ['https://openai.com/index/new-model/', 'https://example.com/nodate'],
  );
});

// ===== Bóc chữ bài gốc =====
test('bóc chữ bài: giữ thân bài, bỏ nav/script/style/footer', () => {
  const text = extractArticle(fixture('feed-article.html'), 6000);
  assert.ok(text.includes('OpenAI công bố mô hình mới chạy trên GPU ít hơn.'));
  assert.ok(text.includes('Giá & điều kiện <giữ> nguyên.'));
  assert.ok(text.includes('Điểm hai'));
  assert.ok(!text.includes('Menu điều hướng'));
  assert.ok(!text.includes('var x'));
  assert.ok(!text.includes('Chân trang'));
  assert.ok(!/<p>|<li>/.test(text));
});

test('robots.txt: Disallow dài hơn thắng, Allow cùng độ dài thắng', () => {
  const robots = 'User-agent: *\nDisallow: /private\nAllow: /private/public\nDisallow: /tmp\n';
  assert.equal(robotsAllows(robots, 'https://example.com/private/a'), false);
  assert.equal(robotsAllows(robots, 'https://example.com/private/public/a'), true);
  assert.equal(robotsAllows(robots, 'https://example.com/news'), true);
  assert.equal(robotsAllows(robots, 'https://example.com/tmp/x'), false);
  assert.equal(robotsAllows('', 'https://example.com/anything'), true);
});

// ===== Chọn script theo kiểu kết nối =====
test('fetch.ts: nguồn feed dùng feed-fetch.mjs kèm mã nguồn; dòng riêng vẫn thắng', () => {
  assert.deepEqual(resolveFetchScript('openai', 'feed'), {
    script: 'scripts/feed-fetch.mjs',
    args: ['openai'],
  });
  assert.deepEqual(resolveFetchScript('thebatch', 'thebatch'), {
    script: 'scripts/thebatch-fetch.mjs',
    args: ['thebatch'],
  });
  assert.deepEqual(resolveFetchScript('hn', 'rss'), {
    script: 'scripts/hn-fetch.mjs',
    args: [],
  });
  assert.equal(resolveFetchScript('khong-co', 'unknown'), null);
});

test('fetch runner: nguồn feed gọi feed-fetch.mjs với mã nguồn làm tham số', async (t) => {
  const dataDir = tempDir(t);
  const seen: ScriptExecInput[] = [];
  const runner = createScriptFetchRunner({
    repoRoot: REPO_ROOT,
    dataDir,
    now: () => T0,
    logDir: join(dataDir, 'logs'),
    exec: async (input) => {
      seen.push(input);
      writeRunLog(dataDir, 'openai', 'feed-run-1');
      return { code: 0, stdout: 'ok', stderr: '' };
    },
  });
  await runner('openai', { maxTotalChargeUsd: null });
  assert.equal(seen.length, 1);
  assert.ok(seen[0]!.args[0]?.endsWith(join('scripts', 'feed-fetch.mjs')));
  assert.equal(seen[0]!.args[1], 'openai');
});

// ===== The Batch: sitemap, chọn link gốc, cách ly =====
test('sitemap The Batch: chỉ bài mới, mới trước, bỏ trang tag', () => {
  const entries = parseSitemap(fixture('batch-sitemap.xml'));
  const picked = pickBatchArticles(entries, {
    seen: ['https://www.deeplearning.ai/the-batch/issue-b/'],
    max: 2,
  });
  assert.deepEqual(
    picked.map((entry) => entry.loc),
    [
      'https://www.deeplearning.ai/the-batch/issue-c/',
      'https://www.deeplearning.ai/the-batch/issue-a/',
    ],
  );
});

test('chọn link gốc: ưu tiên công ty/arXiv/GitHub, bỏ x/youtube/wiki/bit.ly/trang chia sẻ', () => {
  const page = parseBatchPage(fixture('batch-page.html'), 'https://www.deeplearning.ai/the-batch/issue-a/');
  assert.equal(page.title, 'Tổng hợp tuần');
  assert.equal(page.date, '2026-12-07T08:00:00.000Z');
  assert.ok(page.text.includes('The Batch tổng hợp tin tuần này.'));

  const origins = pickOriginLinks(page.links, { max: 3 });
  assert.equal(origins.length, 3);
  assert.ok(origins.includes('https://openai.com/index/new-model/'));
  assert.ok(origins.includes('https://arxiv.org/abs/2612.00001'));
  assert.ok(origins.includes('https://github.com/example/repo'));
  for (const blocked of ['x.com', 'youtube.com', 'wikipedia.org', 'bit.ly', 'example.com/share']) {
    assert.ok(origins.every((url) => !url.includes(blocked)), `${blocked} phải bị bỏ`);
  }
});

test('bài không có trang gốc bị cách ly kèm lý do thật', () => {
  assert.deepEqual(originOutcome('https://www.deeplearning.ai/the-batch/a/', [], 0), {
    layer: 'fetch',
    reason: 'no_origin',
    url: 'https://www.deeplearning.ai/the-batch/a/',
    detail: 'bài không có link ngoài đáng tải',
  });
  assert.equal(
    originOutcome('https://www.deeplearning.ai/the-batch/a/', ['https://x.com/a'], 0)?.detail,
    'không tải được 1 link gốc',
  );
  assert.equal(originOutcome('https://www.deeplearning.ai/the-batch/a/', ['https://x.com/a'], 1), null);
});

// ===== Không chép khối ngữ cảnh =====
const CONTEXT_EN =
  'OpenAI said the new model runs faster and cheaper than the previous version on the same hardware.';
const COPIED_8 = 'the new model runs faster and cheaper than';

test('no_copy: 8 từ liền mạch trùng ngữ cảnh bị bắt, văn viết lại thì qua', () => {
  assert.ok(findCopiedWindow(COPIED_8, CONTEXT_EN));
  assert.ok(findCopiedWindow(`Theo OpenAI, ${COPIED_8} bản cũ.`, CONTEXT_EN));
  assert.equal(findCopiedWindow('Mô hình mới chạy nhanh và rẻ hơn bản trước trên cùng phần cứng.', CONTEXT_EN), null);
  assert.equal(findCopiedWindow('mô hình mới chạy nhanh hơn', CONTEXT_EN), null, '7 từ chưa đủ ngưỡng');
});

test('no_copy: bộ kiểm chặn câu chép, cho qua câu viết lại', () => {
  const check = COMPOSE_CHECKS.find((item) => item.name === 'no_copy');
  assert.ok(check);
  assert.equal(check.blocking, true);

  const sent = (text: string) => ({ text, valueRefs: [], entityRefs: [], negated: false });
  const records = [
    {
      recordId: 'r1',
      sourceId: 'thebatch',
      observedAt: T0.toISOString(),
      attrs: { context_text: CONTEXT_EN },
    },
  ];
  const context = (summary: string) =>
    ({
      output: {
        tieuDe: sent('OpenAI có mô hình mới'),
        tomTat: [sent(summary)],
        nhanDinh: [sent('Bản mới rẻ hơn cho cùng phần cứng.')],
      },
      records,
    }) as never;

  const blocked = check.run(context(`OpenAI nói ${COPIED_8} trên cùng phần cứng.`));
  assert.equal(blocked.filter((issue) => issue.warning !== true).length, 1);
  assert.equal(blocked[0]!.check, 'no_copy');

  const passed = check.run(context('Mô hình mới chạy nhanh và rẻ hơn bản trước trên cùng phần cứng.'));
  assert.deepEqual(passed.filter((issue) => issue.warning !== true), []);
});

test('prompt: thân bài The Batch nằm trong khối NGỮ CẢNH, không lọt vào DATA', () => {
  const contextText = 'CONTEXT_ONLY_TOKEN The Batch tổng hợp thông báo của OpenAI.';
  const prompt = buildComposePrompt({
    template: {
      id: 'radar',
      version: 9,
      section: 'item',
      applies_to: { event_types: [], lanes: [] },
      inputs: [],
      output: {
        tieu_de: { max_chars: 90 },
        tom_tat: { max_chars: 220 },
        nhan_dinh: { max_chars: 160 },
        y_chinh: { min_items: 3, max_items: 6, max_chars: 140 },
      },
      rules: ['Chỉ dùng dữ liệu trong DATA.'],
      voice: 'ngắn',
      examples: [],
    } as never,
    proposal: {
      id: null,
      sourceId: 'thebatch',
      runId: 'run-1',
      recordIds: ['r1'],
      entityId: 'company:openai',
      entityName: 'OpenAI',
      lane: 'product',
      tags: [],
      reason: null,
    },
    records: [
      {
        recordId: 'r1',
        sourceId: 'thebatch',
        title: 'Mô hình mới',
        text: 'OpenAI công bố mô hình mới.',
        observedAt: T0.toISOString(),
        publishedAt: '2026-12-07T00:00:00.000Z',
        attrs: { context_text: contextText, official: 1 },
      },
    ],
    genericNames: [],
  }).prompt;

  assert.ok(prompt.includes('NGỮ CẢNH'));
  assert.ok(prompt.includes('<<<CONTEXT'));
  const dataStart = prompt.indexOf('<<<DATA');
  const dataEnd = prompt.indexOf('DATA>>>');
  assert.ok(dataStart >= 0 && dataEnd > dataStart);
  const dataSection = prompt.slice(dataStart, dataEnd);
  assert.ok(!dataSection.includes('CONTEXT_ONLY_TOKEN'), 'ngữ cảnh không được nằm trong DATA');
  assert.ok(!dataSection.includes('context_text'));
  assert.ok(prompt.slice(dataEnd).includes('CONTEXT_ONLY_TOKEN'));
});

test('The Batch: chỉ lấy link trong thân bài; bản tin Data Points cắt ngữ cảnh theo từng tin', async () => {
  const batch = await import('../../scripts/lib/thebatch.mjs');
  const html = readFileSync(join(fileURLToPath(new URL('.', import.meta.url)), 'fixtures/batch-digest.html'), 'utf8');
  const page = batch.parseBatchPage(html, 'https://www.deeplearning.ai/the-batch/qwen4');
  assert.equal(page.digest, true);
  assert.ok(!page.links.some((url: string) => url.includes('technologyreview.com/nav')), 'link thanh điều hướng bị bỏ');
  assert.ok(!page.links.some((url: string) => url.includes('apps.apple.com')), 'link quảng cáo app ở chân trang bị bỏ');
  const picked = batch.pickOriginLinks(page.links, { max: 8, digest: true });
  assert.deepEqual(picked, ['https://www.marktechpost.com/qwen4', 'https://www.ft.com/content/abc', 'https://variety.com/yt-ai-music']);
  const variety = page.contexts.get(batch.normalizeUrl('https://variety.com/yt-ai-music'));
  assert.match(variety, /YouTube pulls royalties for AI music/, 'link thứ hai của tin nhận ngữ cảnh của cả tin');
  assert.doesNotMatch(variety, /Qwen/, 'không lẫn tin khác');
  const qwen = page.contexts.get(batch.normalizeUrl('https://www.marktechpost.com/qwen4'));
  assert.match(qwen, /Qwen4-35B-A3B/);
  assert.doesNotMatch(qwen, /Elevenlabs/);
  assert.doesNotMatch(page.text, /Elevenlabs/);
});
