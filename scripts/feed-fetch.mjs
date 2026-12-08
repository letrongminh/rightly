#!/usr/bin/env node
// feed-fetch.mjs — đọc một nguồn RSS/Atom đã khai trong config/sources/<id>.json.
//
// Dùng:
//   node scripts/feed-fetch.mjs openai            chạy thật
//   node scripts/feed-fetch.mjs openai --dry      in kế hoạch, không gọi mạng, không ghi
//   node scripts/feed-fetch.mjs openai --max-items 2
//   RIGHTLY_DATA_DIR=/tmp/rightly-feed node scripts/feed-fetch.mjs openai --max-items 2
//
// Ghi ra (data/ đã gitignore): raw-<id>.json, envelopes-<id>.json,
// normalized-<id>.json, run-<id>.json, latest.txt. Cùng hình dạng với các nguồn
// khác để `scripts/records.mjs` và `worker import-data` nhận được.

import fs from "node:fs";
import path from "node:path";
import { envelopes } from "./lib/apify.mjs";
import {
  DEFAULT_UA,
  createRateLimiter,
  fetchArticleText,
  fetchFeed,
  selectItems,
} from "./lib/feed.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DRY = process.argv.includes("--dry");
const NO_ARTICLES = process.argv.includes("--no-articles");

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

function shortName(name, fallback) {
  const text = String(name ?? "").trim();
  if (text.length === 0) return fallback;
  const short = text.replace(/\s*\(.*$/, "").replace(/\s+qua\s+.*$/i, "").trim();
  return short.length > 0 ? short : fallback;
}

function dataRoot() {
  const env = process.env.RIGHTLY_DATA_DIR;
  return env && env.trim().length > 0 ? path.resolve(env) : path.join(ROOT, "data");
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function main() {
  const sourceId = process.argv.slice(2).find((arg) => !arg.startsWith("--") && !/^\d+$/.test(arg));
  if (!sourceId) {
    throw new Error("Dùng: node scripts/feed-fetch.mjs <nguồn> [--dry] [--max-items N] [--no-articles]");
  }
  const configPath = path.join(ROOT, "config", "sources", `${sourceId}.json`);
  if (!fs.existsSync(configPath)) throw new Error(`Không có bản khai config/sources/${sourceId}.json`);
  const config = readJson(configPath);
  if (config?.spec?.connector !== "feed") {
    throw new Error(`Nguồn ${sourceId} không phải connector "feed" (là "${config?.spec?.connector ?? "?"}")`);
  }
  const feed = config?.spec?.feed;
  if (!feed || typeof feed.url !== "string") {
    throw new Error(`Nguồn ${sourceId} thiếu spec.feed.url`);
  }

  const maxItems = positiveInt(option("max-items")) ?? positiveInt(process.env.RIGHTLY_FEED_MAX_ITEMS) ?? positiveInt(feed.maxItems) ?? 20;
  const maxAgeDays = positiveInt(feed.maxAgeDays) ?? 30;
  const fetchArticle = feed.fetchArticle === true && !NO_ARTICLES;
  const articleMaxChars = positiveInt(feed.articleMaxChars) ?? 6000;
  const outDir = path.join(dataRoot(), sourceId);

  console.log(`Nguồn ${sourceId} · feed ${feed.url}`);
  console.log(`  tối đa ${maxItems} tin · tuổi tối đa ${maxAgeDays} ngày · tải bài gốc: ${fetchArticle ? `có (≤ ${articleMaxChars} ký tự)` : "không"}`);
  console.log(`  ghi: ${path.relative(ROOT, outDir) || outDir}`);
  if (DRY) return;

  return run({
    sourceId,
    config,
    feed,
    maxItems,
    maxAgeDays,
    fetchArticle,
    articleMaxChars,
    outDir,
  });
}

async function run(input) {
  const { sourceId, config, feed, maxItems, maxAgeDays, fetchArticle, articleMaxChars, outDir } = input;
  const started = Date.now();
  const startedIso = new Date(started).toISOString();
  const parsed = await fetchFeed(feed.url, { ua: DEFAULT_UA });
  const selected = selectItems(parsed.items, { maxItems, maxAgeDays, now: new Date(started) });

  const limiter = createRateLimiter(1_000);
  const sourceName = shortName(config?.source?.name, sourceId);
  const category = String(feed.category ?? config?.spec?.family ?? "ai");
  const items = [];
  const articleFailures = [];
  let articleFetched = 0;

  for (const item of selected.items) {
    let text = item.summary;
    let textSource = item.summary ? "summary" : "title";
    let articleError = null;
    if (fetchArticle) {
      const result = await fetchArticleText(item.link, {
        ua: DEFAULT_UA,
        limiter,
        maxChars: articleMaxChars,
      });
      if (result.ok && result.text) {
        text = result.text;
        textSource = "article";
        articleFetched += 1;
      } else {
        articleError = result.error ?? "unknown";
        articleFailures.push({ url: item.link, reason: articleError });
      }
    }
    items.push({
      external_id: item.link,
      url: item.link,
      date: item.date,
      title: item.title,
      text: text ?? null,
      summary: item.summary,
      org: sourceName,
      category,
      official: 1,
      feed_url: feed.url,
      text_source: textSource,
      article_error: articleError,
    });
  }

  const finishedIso = new Date().toISOString();
  const runId = `${sourceId}-${startedIso.replace(/[-:]/g, "").slice(0, 13)}`;
  const log = {
    run_id: runId,
    connector: "feed",
    origin: feed.url,
    status: "SUCCEEDED",
    started: startedIso,
    finished: finishedIso,
    input: {
      url: feed.url,
      maxItems,
      maxAgeDays,
      fetchArticle,
      articleMaxChars,
      category,
    },
    runs: [
      {
        url: feed.url,
        format: parsed.format,
        fetched: parsed.items.length,
        kept: selected.items.length,
        dropped_old: selected.droppedOld,
        article_fetched: articleFetched,
        article_failed: articleFailures.length,
      },
    ],
    fetched: parsed.items.length,
    unique: selected.items.length,
    valid: items.length,
    duplicates: 0,
    filtered: selected.droppedOld,
    article_failures: articleFailures.slice(0, 20),
    cost_usd: 0,
    provider_cleanup: "Không dùng bên trung gian",
  };

  fs.mkdirSync(outDir, { recursive: true });
  const envs = envelopes(sourceId, runId, items, {
    kind: config?.mapping?.provider?.kind ?? "rss",
    ref: feed.url,
    log,
    fetchedAt: finishedIso,
  });
  fs.writeFileSync(path.join(outDir, `raw-${runId}.json`), JSON.stringify(items, null, 1));
  fs.writeFileSync(path.join(outDir, `envelopes-${runId}.json`), JSON.stringify(envs, null, 1));
  fs.writeFileSync(path.join(outDir, `normalized-${runId}.json`), JSON.stringify(items, null, 1));
  fs.writeFileSync(path.join(outDir, `run-${runId}.json`), JSON.stringify(log, null, 1));
  fs.writeFileSync(path.join(outDir, "latest.txt"), runId);
  fs.writeFileSync(path.join(outDir, `quarantine-fetch-${runId}.json`), JSON.stringify(articleFailures, null, 1));

  console.log(
    `Lấy ${log.fetched} mục · giữ ${items.length} · bỏ ${log.filtered} quá cũ · ` +
      `bài gốc ${articleFetched}/${items.length} · ${envs.length} phong bì · data/${sourceId}/`,
  );
  if (articleFailures.length > 0) {
    console.log(`  ! ${articleFailures.length} bài không tải được (giữ tóm tắt): ${articleFailures.slice(0, 3).map((x) => x.reason).join(", ")}`);
  }
}

Promise.resolve()
  .then(main)
  .catch((error) => {
    console.error("Lỗi:", error && error.message ? error.message : String(error));
    process.exit(1);
  });
