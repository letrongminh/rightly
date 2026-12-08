#!/usr/bin/env node
// thebatch-fetch.mjs — The Batch (deeplearning.ai) là nguồn dẫn đường, không phải
// nguồn dữ liệu: bản ghi là TRANG GỐC mà bài The Batch dẫn tới.
//
// Dùng:
//   node scripts/thebatch-fetch.mjs                 chạy thật
//   node scripts/thebatch-fetch.mjs --dry           in kế hoạch, không gọi mạng, không ghi
//   node scripts/thebatch-fetch.mjs --max-articles 3
//
// Ghi ra (data/ đã gitignore): raw-<id>.json, envelopes-<id>.json,
// normalized-<id>.json, run-<id>.json, quarantine-fetch-<id>.json, seen.json, latest.txt.
//
// Mỗi bản ghi: url/title/text của trang gốc, ngày của bài The Batch, kèm
// context_text (thân bài The Batch) và discovered_via (URL bài The Batch).
// Bài không tải được trang gốc nào bị cách ly kèm lý do.

import fs from "node:fs";
import path from "node:path";
import { envelopes } from "./lib/apify.mjs";
import {
  DEFAULT_UA,
  createRateLimiter,
  fetchArticleText,
  fetchText,
} from "./lib/feed.mjs";
import {
  hostLabel,
  normalizeUrl,
  originOutcome,
  parseBatchPage,
  parseSitemap,
  pickBatchArticles,
  pickOriginLinks,
} from "./lib/thebatch.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");

function option(name) {
  const inline = process.argv.find((arg) => arg.startsWith(`--${name}=`));
  if (inline !== undefined) return inline.slice(`--${name}=`.length);
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function positiveInt(value) {
  const n = Number.parseInt(String(value ?? ""), 10);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

function dataRoot() {
  const env = process.env.RIGHTLY_DATA_DIR;
  return env && env.trim().length > 0 ? path.resolve(env) : path.join(ROOT, "data");
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function main() {
  const configPath = path.join(ROOT, "config", "sources", "thebatch.json");
  if (!fs.existsSync(configPath)) throw new Error("Không có bản khai config/sources/thebatch.json");
  const config = readJson(configPath);
  if (config?.spec?.connector !== "thebatch") {
    throw new Error(`Nguồn thebatch phải có connector "thebatch" (là "${config?.spec?.connector ?? "?"}")`);
  }
  const spec = config?.spec?.feed ?? {};
  const sitemapUrl = String(spec.sitemapUrl ?? "https://www.deeplearning.ai/sitemap.xml");
  const maxArticles = positiveInt(option("max-articles")) ?? positiveInt(process.env.RIGHTLY_BATCH_MAX_ARTICLES) ?? positiveInt(spec.maxArticles) ?? 15;
  const maxOrigins = positiveInt(option("max-origins")) ?? positiveInt(spec.maxOrigins) ?? 3;
  const articleMaxChars = positiveInt(spec.articleMaxChars) ?? 8000;
  const outDir = path.join(dataRoot(), "thebatch");

  console.log(`The Batch · sitemap ${sitemapUrl}`);
  console.log(`  tối đa ${maxArticles} bài mỗi lần · tối đa ${maxOrigins} trang gốc mỗi bài · chữ gốc ≤ ${articleMaxChars} ký tự`);
  console.log(`  ghi: ${path.relative(ROOT, outDir) || outDir}`);
  if (DRY) return;

  return run({ config, sitemapUrl, maxArticles, maxOrigins, articleMaxChars, outDir });
}

function loadSeen(outDir) {
  const seen = new Set();
  const seenPath = path.join(outDir, "seen.json");
  if (fs.existsSync(seenPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(seenPath, "utf8"));
      if (Array.isArray(parsed)) for (const url of parsed) if (typeof url === "string") seen.add(normalizeUrl(url));
    } catch {
      // hỏng thì bỏ, coi như chưa thấy
    }
  }
  // Bổ sung từ các lần chạy trước nếu seen.json thiếu.
  if (fs.existsSync(outDir)) {
    for (const file of fs.readdirSync(outDir)) {
      if (!/^raw-.+\.json$/.test(file)) continue;
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(outDir, file), "utf8"));
        if (Array.isArray(raw)) for (const item of raw) if (item?.discovered_via) seen.add(normalizeUrl(item.discovered_via));
      } catch {
        // bỏ file hỏng
      }
    }
  }
  return seen;
}

async function loadSitemapEntries(sitemapUrl, limiter) {
  await limiter.wait(sitemapUrl);
  const xml = await fetchText(sitemapUrl, { ua: DEFAULT_UA, timeoutMs: 30_000 });
  let entries = parseSitemap(xml);
  let batch = entries.filter((entry) => /\/the-batch\//i.test(entry.loc));
  if (batch.length > 0) return { entries, loaded: [sitemapUrl] };

  // Sitemap index: tải các sitemap con có tên the-batch (tối đa 10).
  const children = entries
    .map((entry) => entry.loc)
    .filter((loc) => /the-batch|post|blog/i.test(loc))
    .slice(0, 10);
  const loaded = [sitemapUrl];
  for (const child of children) {
    try {
      await limiter.wait(child);
      const childXml = await fetchText(child, { ua: DEFAULT_UA, timeoutMs: 30_000 });
      entries = entries.concat(parseSitemap(childXml));
      loaded.push(child);
    } catch {
      // sitemap con hỏng: bỏ qua
    }
  }
  batch = entries.filter((entry) => /\/the-batch\//i.test(entry.loc));
  return { entries, loaded };
}

async function run(input) {
  const { config, sitemapUrl, maxArticles, maxOrigins, articleMaxChars, outDir } = input;
  const started = Date.now();
  const startedIso = new Date(started).toISOString();
  const limiter = createRateLimiter(1_000);
  const seen = loadSeen(outDir);
  const { entries, loaded } = await loadSitemapEntries(sitemapUrl, limiter);
  const articles = pickBatchArticles(entries, { seen, max: maxArticles });

  const items = [];
  const quarantine = [];
  const originSeen = new Set();
  let originsFetched = 0;
  let originsFailed = 0;

  for (const article of articles) {
    let batchHtml = null;
    const batchResult = await fetchArticleText(article.loc, {
      ua: DEFAULT_UA,
      limiter,
      maxChars: 12_000,
      beforeExtract: (html) => {
        batchHtml = html;
      },
    });
    if (!batchResult.ok || !batchHtml) {
      quarantine.push({ layer: "fetch", reason: "batch_page_unfetchable", url: article.loc, detail: batchResult.error });
      seen.add(normalizeUrl(article.loc));
      continue;
    }
    const page = parseBatchPage(batchHtml, article.loc);
    const batchDate = page.date ?? article.lastmod ?? null;
    const batchText = page.text || batchResult.text || "";
    // Bản tin tổng hợp: mỗi link là một tin riêng nên lấy tới 8 tin.
    const originUrls = pickOriginLinks(page.links, { max: page.digest ? Math.max(maxOrigins, 8) : maxOrigins, digest: page.digest });

    let produced = 0;
    for (const originUrl of originUrls) {
      const key = normalizeUrl(originUrl);
      if (originSeen.has(key)) continue;
      let originHtml = null;
      const originResult = await fetchArticleText(originUrl, {
        ua: DEFAULT_UA,
        limiter,
        maxChars: articleMaxChars,
        beforeExtract: (html) => {
          originHtml = html;
        },
      });
      if (!originResult.ok || !originResult.text) {
        originsFailed += 1;
        continue;
      }
      originSeen.add(key);
      originsFetched += 1;
      produced += 1;
      const originTitle = originHtml ? parseBatchPage(originHtml, originUrl).title : null;
      items.push({
        external_id: originUrl,
        url: originUrl,
        date: batchDate,
        title: originTitle || page.title || originUrl,
        text: originResult.text,
        quote: originResult.text.slice(0, 300),
        org: hostLabel(originUrl),
        category: "ai",
        official: 0,
        context_text: page.contexts.get(key) ?? batchText,
        discovered_via: article.loc,
        batch_title: page.title,
        origin_host: new URL(originUrl).hostname.replace(/^www\./i, ""),
        text_source: "origin",
      });
    }
    const outcome = originOutcome(article.loc, originUrls, produced);
    if (outcome) quarantine.push(outcome);
    seen.add(normalizeUrl(article.loc));
  }

  // Cùng một trang gốc xuất hiện ở hai bài The Batch: giữ bản đầu (đã có ngữ cảnh).
  const deduped = [];
  const originIds = new Set();
  let duplicates = 0;
  for (const item of items) {
    if (originIds.has(item.external_id)) {
      duplicates += 1;
      continue;
    }
    originIds.add(item.external_id);
    deduped.push(item);
  }

  const finishedIso = new Date().toISOString();
  const runId = `thebatch-${startedIso.replace(/[-:]/g, "").slice(0, 13)}`;
  const log = {
    run_id: runId,
    connector: "thebatch",
    origin: sitemapUrl,
    status: "SUCCEEDED",
    started: startedIso,
    finished: finishedIso,
    input: {
      sitemapUrl,
      sitemaps: loaded,
      maxArticles,
      maxOrigins,
      articleMaxChars,
      seen: seen.size,
    },
    runs: [
      {
        sitemap: sitemapUrl,
        entries: entries.length,
        batch_articles: entries.filter((entry) => /\/the-batch\//i.test(entry.loc)).length,
        new_articles: articles.length,
        origins_fetched: originsFetched,
        origins_failed: originsFailed,
        quarantined: quarantine.length,
      },
    ],
    fetched: articles.length,
    unique: deduped.length,
    valid: deduped.length,
    duplicates,
    filtered: 0,
    quarantined: quarantine.length,
    cost_usd: 0,
    provider_cleanup: "Không dùng bên trung gian",
  };

  fs.mkdirSync(outDir, { recursive: true });
  const envs = envelopes("thebatch", runId, deduped, {
    kind: config?.mapping?.provider?.kind ?? "html_list_detail",
    ref: sitemapUrl,
    log,
    fetchedAt: finishedIso,
  });
  fs.writeFileSync(path.join(outDir, `raw-${runId}.json`), JSON.stringify(deduped, null, 1));
  fs.writeFileSync(path.join(outDir, `envelopes-${runId}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(outDir, `normalized-${runId}.json`), JSON.stringify(deduped, null, 1));
  fs.writeFileSync(path.join(outDir, `run-${runId}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(outDir, `quarantine-fetch-${runId}.json`), JSON.stringify(quarantine, null, 1));
  fs.writeFileSync(path.join(outDir, "seen.json"), JSON.stringify([...seen].sort(), null, 1));
  fs.writeFileSync(path.join(outDir, "latest.txt"), runId);

  console.log(
    `Bài mới ${articles.length} · trang gốc tải được ${originsFetched} · bản ghi ${deduped.length} · ` +
      `cách ly ${quarantine.length} · ${envs.length} phong bì · data/thebatch/`,
  );
}

Promise.resolve()
  .then(main)
  .catch((error) => {
    console.error("Lỗi:", error && error.message ? error.message : String(error));
    process.exit(1);
  });
