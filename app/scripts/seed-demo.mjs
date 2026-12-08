#!/usr/bin/env node
// seed-demo — đổ dữ liệu THẬT của pipeline vào DB cục bộ để xem app đọc (B2a).
//
// Dùng:
//   RIGHTLY_DB=/tmp/rightly-b2a.db node app/scripts/seed-demo.mjs
//   RIGHTLY_DB=... RIGHTLY_DATA_ROOT=/duong/dan/repo-chinh node app/scripts/seed-demo.mjs --force
//
// - DB lấy từ RIGHTLY_DB; từ chối file đã có trừ khi --force.
// - Dữ liệu nguồn lấy từ RIGHTLY_DATA_ROOT (mặc định ../LeadGenTools cạnh repo
//   này). Chỉ ĐỌC `data/`, `config/`, `schemas/`; không sửa gì.
// - Thẻ dựng đúng như scripts/feed-build.mjs: cùng bản chọn, cùng
//   groupStories/renderCard, không viết thêm chữ nào. `consequence_vi` để NULL
//   vì pipeline hiện chưa sinh "Nhận định" (thuộc compose/B1d) — in ra ở cuối.
// - Chỉ dùng cho máy dev. Không chạy trên môi trường thật.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { openDb } from '../src/db/connect.ts';
import { migrate } from '../src/db/migrate.ts';
import { upsertSource, upsertSourceRecord } from '../src/db/repo.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, '..');
const REPO_ROOT = path.resolve(APP_ROOT, '..');
const PIPELINE = path.resolve(REPO_ROOT, 'scripts/lib/pipeline.mjs');
const pipeline = await import(PIPELINE);

const { ROOT, SOURCES, loadSource, loadConfigs, groupStories, renderCard, matchRules } = pipeline;

const DB_PATH = process.env.RIGHTLY_DB;
if (!DB_PATH) {
  console.error('Thiếu RIGHTLY_DB. Ví dụ: RIGHTLY_DB=/tmp/rightly-b2a.db node app/scripts/seed-demo.mjs');
  process.exit(2);
}

const DATA_ROOT = path.resolve(
  process.env.RIGHTLY_DATA_ROOT ?? path.resolve(REPO_ROOT, '..', 'LeadGenTools'),
);
if (!fs.existsSync(path.join(DATA_ROOT, 'data'))) {
  console.error(
    `${DATA_ROOT}/data không có. Trỏ RIGHTLY_DATA_ROOT vào repo có dữ liệu chạy thật (data/<nguồn>/).`,
  );
  process.exit(2);
}

const FORCE = process.argv.includes('--force');
const LLM = process.argv.includes('--llm');
const FAKE = process.argv.includes('--fake');
function intOption(name, fallback) {
  const inline = process.argv.find((arg) => arg.startsWith(`--${name}=`));
  const index = process.argv.indexOf(`--${name}`);
  const raw = inline !== undefined ? inline.slice(name.length + 3) : index >= 0 ? process.argv[index + 1] : undefined;
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    console.error(`--${name} phải là số nguyên > 0, nhận ${raw}`);
    process.exit(2);
  }
  return value;
}
const LIMIT = intOption('limit', 20);
if (fs.existsSync(DB_PATH)) {
  if (!FORCE) {
    console.error(`${DB_PATH} đã có. Thêm --force để xoá và dựng lại (chỉ dùng cho DB demo).`);
    process.exit(2);
  }
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rmSync(DB_PATH + suffix, { force: true });
  }
}

const nowIso = () => new Date().toISOString();
const vnDay = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
};
const shortHash = (text) => createHash('sha256').update(text).digest('hex');
const clip = (text, max) => (String(text).length > max ? `${String(text).slice(0, max - 1)}…` : String(text));

const problems = [];
const problem = (message) => problems.push(message);

const all = loadConfigs(REPO_ROOT);
const packId = process.env.PACK || all.packs.default;
const pack = all.packs.packs[packId];
if (!pack) {
  console.error(`Không có gói "${packId}" trong config/packs.json`);
  process.exit(2);
}
const enabled = new Set(pack.enabled_event_types);
const latest = (src) => fs.readFileSync(path.join(DATA_ROOT, `data/${src}/latest.txt`), 'utf8').trim();

// ---------- nạp nguồn đúng như feed-build ----------

const S = {};
for (const src of SOURCES) {
  const run = latest(src);
  const loaded = loadSource(src, run, DATA_ROOT);
  const sel = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, `config/selection/${src}.json`), 'utf8'));
  if (sel.run !== run) {
    console.error(`${src}: bản chọn dành cho ${sel.run}, lần chạy mới nhất là ${run}.`);
    process.exit(2);
  }
  const recByExt = new Map(loaded.records.map((record) => [record.external_id, record]));
  const evByRecord = new Map();
  for (const event of loaded.events) {
    for (const evidence of event.evidence) {
      if (!evByRecord.has(evidence.record_id)) evByRecord.set(evidence.record_id, []);
      evByRecord.get(evidence.record_id).push(event);
    }
  }
  S[src] = { ...loaded, run, sel, recByExt, evByRecord, cards: [] };
}

// ---------- gom mục chọn theo thực thể, y như feed-build ----------

const groups = new Map();
for (const src of SOURCES) {
  (S[src].sel.entries || []).forEach((entry) => {
    if (!groups.has(entry.entity)) groups.set(entry.entity, []);
    groups.get(entry.entity).push({ src, entry });
  });
}

const accepted = [];
let colorIndex = 0;

for (const [slug, allMembers] of groups) {
  const onFeed = allMembers.filter((member) => S[member.src].cfg.feed !== false);
  const members = onFeed.length ? onFeed : allMembers;
  const srcOfEvent = new Map();
  const recs = [];
  const evMap = new Map();
  for (const member of members) {
    const state = S[member.src];
    for (const id of member.entry.ids) {
      const record = state.recByExt.get(id);
      if (!record) throw new Error(`${member.src}: không thấy bản ghi ${id} trong lần chạy ${state.run}`);
      recs.push(record);
      for (const event of state.evByRecord.get(record.record_id) || []) {
        if (enabled.has(event.event_type)) {
          evMap.set(event.event_id, event);
          srcOfEvent.set(event.event_id, member.src);
        }
      }
    }
  }
  const events = [...evMap.values()];
  const first = members[0];
  if (!events.length) {
    problem(`${slug}: gói ${packId} không bật kiểu sự kiện của mục này`);
    continue;
  }
  const tags = [...new Set(members.flatMap((member) => member.entry.tags || []))];
  const name = first.entry.name;
  const recordsById = new Map(recs.map((record) => [record.record_id, record]));
  const matchedFor = (list) => [
    ...new Map(
      list.flatMap((event) => matchRules(pack, all.eventTypes, tags, event.event_type)).map((match) => [match.id, match]),
    ).values(),
  ];
  const stories = groupStories(events, all.feed, all.eventTypes, {
    subjectOf: () => slug,
    subjectObject: () => events[0].subject,
    sourceOf: (event) => srcOfEvent.get(event.event_id),
    tier: S[first.src].cfg.spec.tier,
    relevanceOf: (chain) => (matchedFor(chain).length ? 1 : 0),
  });
  const story = stories[0];
  if (!story) {
    problem(`${slug}: không gom được câu chuyện`);
    continue;
  }
  const storyEvents = events.filter((event) => story.occurrence_ids.includes(event.event_id));
  const lead = storyEvents.find((event) => event.event_id === story.lead_occurrence_id) ?? storyEvents[0];
  const leadSrc = srcOfEvent.get(lead.event_id);
  const owner = members.find((member) => member.src === leadSrc) ?? first;
  const cfg = S[leadSrc].cfg;
  const storyRecs = recs.filter((record) =>
    storyEvents.some((event) => event.evidence.some((item) => item.record_id === record.record_id)),
  );
  const color = pipeline.COLORS[colorIndex++ % pipeline.COLORS.length];

  const { item, errors } = renderCard(story, {
    sourceCfg: cfg,
    eventTypes: all.eventTypes,
    recordsById,
    events,
    entity: { slug, name },
    matched: matchedFor(storyEvents),
    overrides: members.flatMap((member) => member.entry.overrides || []),
    extraLinks: [],
    observedAt: S[leadSrc].log.finished,
    voiceLint: all.voiceLint,
    color,
    linkRecords: storyRecs,
    cardFor: (record) => S[srcOfEvent.get(record.record_id)]?.cfg.card ?? cfg.card,
  });
  if (!item) {
    problem(`${slug}: ${(errors || []).join('; ')}`);
    continue;
  }
  for (const record of storyRecs) {
    if (!record.url || !(record.dates.published_at || record.dates.starts_at)) {
      errors.push(`bản ghi ${record.external_id} thiếu link hoặc ngày (điều #2)`);
    }
  }
  if (errors.length) {
    problem(`${leadSrc}/${slug}: ${errors.join('; ')}`);
    continue;
  }

  if (!lead.occurred_at) {
    problem(`${slug}: sự kiện chủ không có ngày`);
    continue;
  }

  accepted.push({
    slug,
    name,
    source: leadSrc,
    cfg,
    story,
    item,
    records: storyRecs,
    tags,
    lane: owner.entry.lane || item.lane || null,
    leadAt: lead.occurred_at,
  });
}

// ---------- đường --llm: đúng đường thật import → đề xuất → compose → đăng ----------

/**
 * Dựng DB demo bằng ĐƯỜNG THẬT của app: nhập bản ghi + sự kiện từ `data/`,
 * tạo đề xuất từ `config/selection/*.json` (toàn bộ mục, như compose-bench
 * `--set all`), rồi gọi `publishProposals` — compose bằng LLM thật (hoặc
 * `--fake` cho đường không gọi mạng) và chỉ đăng thẻ đã đạt kiểm.
 * Sau đó chốt số #1 từ các thẻ đã đăng (khẳng định #1 của seed-demo).
 */
async function seedLlmMode(db) {
  const { listPublishCandidates, publishProposals } = await import('../src/publish/index.ts');
  const { createRoleLlm, roleSpec } = await import('../src/select/llm.ts');
  const { loadWorkerConfig } = await import('../src/worker/config.ts');
  const { createFakeComposeLlm, FAKE_COMPOSE_MODEL } = await import('../src/compose/fake.ts');
  const cfg = loadWorkerConfig(path.join(REPO_ROOT, 'config', 'worker.json'));

  const counts = { sources: 0, records: 0, entities: 0, events: 0, proposals: 0 };
  const at = nowIso();

  // Gom mục chọn thành việc: bản ghi + sự kiện của mục đó.
  const jobs = [];
  for (const src of SOURCES) {
    const state = S[src];
    for (const entry of state.sel.entries || []) {
      const recs = [];
      const evMap = new Map();
      for (const id of entry.ids || []) {
        const record = state.recByExt.get(id);
        if (!record) continue;
        recs.push(record);
        for (const event of state.evByRecord.get(record.record_id) || []) {
          if (enabled.has(event.event_type)) evMap.set(event.event_id, event);
        }
      }
      if (!recs.length || !evMap.size) {
        problem(`${entry.entity}: gói ${packId} không có sự kiện bật cho mục này`);
        continue;
      }
      jobs.push({ src, entry, recs, events: [...evMap.values()] });
    }
  }

  db.transaction(() => {
    for (const src of SOURCES) {
      const cfgSrc = S[src].cfg;
      upsertSource(db, {
        id: src,
        name: cfgSrc.spec?.name ?? src,
        tier: cfgSrc.spec?.tier ?? 'grey',
        kind: cfgSrc.spec?.connector ?? 'rss',
        providerRef: null,
        config: cfgSrc,
        now: at,
      });
      const started = S[src].log?.started ?? S[src].log?.finished ?? at;
      const finished = S[src].log?.finished ?? started;
      db.prepare(
        `INSERT INTO source_run (id, source_id, started_at, finished_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           started_at = excluded.started_at, finished_at = excluded.finished_at`,
      ).run(S[src].run, src, started, finished);
      counts.sources += 1;
    }

    for (const job of jobs) {
      const slug = job.entry.entity;
      const entityId = `ent-${slug}`;
      if (!db.prepare('SELECT 1 FROM entity WHERE id = ?').get(entityId)) {
        writeEntity(db, entityId, job.entry.name, at);
        counts.entities += 1;
      }
      for (const record of job.recs) {
        writeSourceRecord(db, record, job.src, at);
        counts.records += 1;
      }
      for (const event of job.events) {
        db.prepare(
          `INSERT OR IGNORE INTO event
             (event_id, source_id, event_type, external_id, external_key, subject_entity_id,
              objects_json, fields_json, occurred_at, strength, extractor, extractor_version, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          event.event_id,
          job.src,
          event.event_type,
          event.external_id ?? event.event_id,
          event.external_key ?? event.event_id,
          entityId,
          JSON.stringify(event.objects ?? []),
          JSON.stringify(event.fields ?? {}),
          event.occurred_at,
          event.strength ?? 1,
          event.producer?.extractor ?? 'seed-demo',
          event.producer?.extractor_version ?? 'seed-demo',
          at,
        );
        db.prepare('DELETE FROM event_evidence WHERE event_id = ?').run(event.event_id);
        const evidenceStmt = db.prepare(
          'INSERT OR IGNORE INTO event_evidence (event_id, record_id) VALUES (?, ?)',
        );
        for (const evidence of event.evidence || []) {
          evidenceStmt.run(event.event_id, evidence.record_id);
        }
        counts.events += 1;
      }
      const recordIds = [...new Set(job.recs.map((record) => record.record_id))];
      const info = db
        .prepare(
          `INSERT INTO selection_proposal
             (source_id, run_id, record_ids_json, entity_id, entity_name, lane, tags_json, publish,
              reason, confidence, status, prompt_version, model_version, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL, 1.0, 'proposed', 'seed-demo', 'seed-demo', ?)
           ON CONFLICT (source_id, prompt_version, record_ids_json) DO NOTHING`,
        )
        .run(
          job.src,
          S[job.src].run,
          JSON.stringify(recordIds),
          entityId,
          job.entry.name,
          job.entry.lane ?? null,
          JSON.stringify(job.entry.tags ?? []),
          at,
        );
      if (Number(info.changes) > 0) counts.proposals += 1;
    }
  })();

  // Đề xuất mới nhất trước: `--limit n` lấy n tin còn tươi, không lấy n tin
  // đầu bảng (bảng xếp theo mã đề xuất, nguồn cũ thường đứng trước).
  const pool = listPublishCandidates(db, { limit: 100_000 });
  const newestOf = db.prepare(
    `SELECT MAX(COALESCE(published_at, observed_at, starts_at)) AS at
       FROM source_record
      WHERE record_id IN (SELECT value FROM json_each(?))`,
  );
  const candidates = pool
    .map((proposal) => ({
      proposal,
      at: newestOf.get(JSON.stringify(proposal.recordIds))?.at ?? '',
    }))
    .sort((a, b) => b.at.localeCompare(a.at) || (a.proposal.id ?? 0) - (b.proposal.id ?? 0))
    .slice(0, LIMIT)
    .map((row) => row.proposal);
  console.log(
    `[--llm] ${counts.proposals} đề xuất từ ${jobs.length} mục chọn · ${counts.records} bản ghi · ` +
      `${counts.events} sự kiện · đăng tối đa ${Math.min(LIMIT, candidates.length)} tin`,
  );
  if (!FAKE) {
    console.error(
      `[--llm] KHÔNG có --fake: vai Viết ${roleSpec('writer').model}, ` +
        `vai Auditor ${roleSpec('auditor').model} (LLM thật)`,
    );
  }
  const summary = await publishProposals(db, candidates, {
    llm: FAKE ? createFakeComposeLlm() : createRoleLlm('writer'),
    auditorLlm: FAKE ? createFakeComposeLlm() : createRoleLlm('auditor'),
    auditorModel: FAKE ? FAKE_COMPOSE_MODEL : roleSpec('auditor').model,
    modelVersion: FAKE ? FAKE_COMPOSE_MODEL : roleSpec('writer').model,
    // `--compose-tokens n`: trần token compose cho riêng lần dựng demo (mặc định theo cấu hình worker).
    compose: { ...cfg.compose, reserveTokens: intOption('compose-tokens', cfg.compose?.reserveTokens ?? 200000) },
    section: 'item',
    now: new Date(),
    log: (message) => console.error(message),
  });
  console.log(
    `[--llm] đăng ${summary.published} · gộp ${summary.deduped} · hoãn ${summary.deferred} · ` +
      `lỗi ${summary.failed} · ${summary.tokensIn + summary.tokensOut} token ` +
      `(vào ${summary.tokensIn}/ra ${summary.tokensOut})`,
  );

  // Số #1 chốt bằng ĐÚNG hàm chốt số của Publisher (B1c), không ghép tay.
  const { closeIssue } = await import('../src/publish/issue.ts');
  const closed = closeIssue(db, cfg, new Date(), { force: true, actor: 'seed-demo' });
  if (closed.status !== 'closed' && closed.status !== 'exists') {
    problem(`số #1 không chốt được (${closed.status}: ${closed.reason ?? '—'})`);
    return;
  }
  console.log(`✓ khẳng định #1: số #${closed.issueNo} có ${closed.cardIds.length} thẻ đã đăng (ngày ${closed.day})`);
  // Câu mở số do vai Publisher viết (migration 010); trượt kiểm thì số không có câu mở.
  const { createFakeIntroLlm, writeIssueIntro } = await import('../src/publish/intro.ts');
  const intro = await writeIssueIntro(db, closed.issueNo, {
    llm: FAKE ? createFakeIntroLlm() : createRoleLlm('publisher'),
    model: FAKE ? 'fake-publisher' : roleSpec('publisher').model,
  });
  console.log(
    intro.text
      ? `✓ câu mở số #${closed.issueNo}: "${intro.text}" (${intro.attempts} lượt)`
      : `! số #${closed.issueNo} chưa có câu mở (${intro.status}: ${intro.issues.join('; ') || '—'})`,
  );
  const origins = db
    .prepare(
      `SELECT text_origin, COUNT(*) AS n FROM card WHERE status = 'published'
        GROUP BY text_origin ORDER BY text_origin`,
    )
    .all();
  console.log(
    `Thẻ theo nguồn chữ: ${origins.map((row) => `${row.text_origin}=${row.n}`).join(' · ') || '—'}`,
  );
}

// ---------- ghi DB ----------

// ---------- hàm dùng chung cho hai đường ----------

/** Bản ghi nguồn: để thẻ có link nguồn và câu trích thật. */
function writeSourceRecord(db, record, src, at) {
  upsertSourceRecord(db, {
    recordId: record.record_id,
    sourceId: record.source_id,
    externalId: record.external_id,
    contentVersion: record.content_version,
    contentHash: record.content_hash,
    mappingVersion: record.mapping_version,
    recordType: record.record_type,
    url: record.url,
    linkStatus: record.link_status,
    lookupHint: record.lookup_hint,
    dates: {
      publishedAt: record.dates?.published_at ?? null,
      observedAt: record.dates?.observed_at ?? record.dates?.published_at ?? at,
      startsAt: record.dates?.starts_at ?? null,
      expiresAt: record.dates?.expires_at ?? null,
      deadlineAt: record.dates?.deadline_at ?? null,
    },
    lang: record.lang,
    title: record.title,
    text: record.text,
    quote: record.quote ? clip(record.quote, 300) : null,
    org: record.org?.name ? { name: record.org.name } : null,
    metrics: record.metrics ?? {},
    attrs: record.attrs ?? {},
    provenance: {
      providerRef: record.provenance?.provider_ref ?? null,
      runId: record.provenance?.run_id ?? null,
      origin: record.provenance?.origin ?? null,
      sourceTier: record.provenance?.source_tier ?? S[src]?.cfg.spec?.tier ?? 'grey',
      licenseNote: record.provenance?.license_note ?? null,
    },
    now: at,
  });
}

function writeEntity(db, entityId, name, at) {
  db.prepare(
    `INSERT INTO entity (id, kind, name, created_at, updated_at)
     VALUES (?, 'company', ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at`,
  ).run(entityId, name, at, at);
}

const db = openDb(DB_PATH);
migrate(db);

if (LLM) {
  await seedLlmMode(db);
  const issueCount = db.prepare('SELECT count(*) AS n FROM issue_card').get().n;
  console.log(
    `Gói: ${packId} · dữ liệu: ${DATA_ROOT} · số #1 có ${issueCount} thẻ · DB: ${DB_PATH}`,
  );
  if (problems.length) {
    console.log(`Vấn đề (${problems.length}):`);
    for (const line of problems) console.log(`  - ${line}`);
    process.exitCode = 1;
  } else {
    console.log('Không có vấn đề.');
  }
  db.close();
} else {

const counts = { sources: 0, records: 0, entities: 0, stories: 0, cards: 0, issueCards: 0 };
const sourceNames = new Map();

const insertAll = db.transaction(() => {
  // Bản khai nguồn: cần cho /sources và cờ công khai D11.
  for (const src of SOURCES) {
    const cfg = S[src].cfg;
    upsertSource(db, {
      id: src,
      name: cfg.spec?.name ?? src,
      tier: cfg.spec?.tier ?? 'grey',
      kind: cfg.spec?.connector ?? 'rss',
      providerRef: null,
      config: cfg,
      now: nowIso(),
    });
    sourceNames.set(src, cfg.spec?.name ?? src);
    counts.sources += 1;
  }

  for (const entry of accepted) {
    const { slug, name, story, item, records, tags, lane } = entry;
    const entityId = `ent-${slug}`;
    const at = nowIso();

    writeEntity(db, entityId, name, at);
    counts.entities += 1;

    db.prepare(
      `INSERT INTO story (story_id, subject_party_id, subject_entity_id, window_anchor, window_days,
         occurrence_ids_json, lead_occurrence_id, status, first_at, last_at, n_events,
         source_ids_json, score, computed_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (story_id) DO UPDATE SET
         occurrence_ids_json = excluded.occurrence_ids_json,
         lead_occurrence_id = excluded.lead_occurrence_id,
         status = excluded.status,
         first_at = excluded.first_at,
         last_at = excluded.last_at,
         n_events = excluded.n_events,
         source_ids_json = excluded.source_ids_json,
         score = excluded.score,
         computed_at = excluded.computed_at`,
    ).run(
      story.story_id,
      entityId,
      story.window_anchor,
      story.window_days,
      JSON.stringify(story.occurrence_ids),
      story.lead_occurrence_id,
      story.status,
      story.first_at,
      story.last_at,
      story.n_events,
      JSON.stringify(story.source_ids),
      story.score,
      at,
    );
    counts.stories += 1;

    // Bản ghi nguồn: để thẻ có link nguồn và câu trích thật.
    for (const record of records) {
      writeSourceRecord(db, record, entry.source, at);
      counts.records += 1;
    }

    const body = item.detail?.desc?.trim() ? item.detail.desc.trim() : item.quote?.text ?? null;
    if (!item.detail?.desc?.trim()) {
      problem(`${slug}: không có tóm tắt từ dữ kiện, body_vi lấy câu trích nguồn`);
    }
    const headline = item.what ?? null;
    const cardVersion = shortHash(
      [headline, body, item.quote?.text, ...(item.records || [])].filter(Boolean).join('\n'),
    );
    const info = db
      .prepare(
        `INSERT INTO card (entity_id, story_id, headline_vi, body_vi, consequence_vi,
           record_ids_json, lane, tags_json, score, card_version, selected_by, status,
           published_at, created_at, updated_at, text_origin, template_id, template_version)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, 'human', 'published', ?, ?, ?, 'template', ?, 1)
         ON CONFLICT (entity_id, story_id, owner_key) DO UPDATE SET
           headline_vi = excluded.headline_vi,
           body_vi = excluded.body_vi,
           record_ids_json = excluded.record_ids_json,
           lane = excluded.lane,
           tags_json = excluded.tags_json,
           score = excluded.score,
           card_version = excluded.card_version,
           published_at = excluded.published_at,
           updated_at = excluded.updated_at`,
      )
      .run(
        entityId,
        story.story_id,
        headline,
        body,
        JSON.stringify(item.records ?? records.map((record) => record.record_id)),
        lane,
        JSON.stringify(tags),
        story.score,
        cardVersion,
        entry.leadAt,
        at,
        at,
        item.event_type ?? null,
      );
    const cardId =
      info.lastInsertRowid && Number(info.lastInsertRowid) > 0
        ? Number(info.lastInsertRowid)
        : db
            .prepare('SELECT id FROM card WHERE entity_id = ? AND story_id = ?')
            .get(entityId, story.story_id).id;
    counts.cards += 1;
    entry.cardId = cardId;
    entry.publishedAt = entry.leadAt;
  }

  // Một số đã chốt #1, tối đa 10 thẻ điểm cao nhất.
  const top = [...accepted]
    .filter((entry) => entry.cardId)
    .sort((a, b) => (b.story.score ?? 0) - (a.story.score ?? 0) || String(b.publishedAt).localeCompare(String(a.publishedAt)))
    .slice(0, 10);
  if (top.length) {
    const day = vnDay(top[0].publishedAt) || vnDay(nowIso());
    db.prepare(
      `INSERT INTO issue (issue_no, day_vn, closed_at, sent_at, created_at)
       VALUES (1, ?, ?, NULL, ?)`,
    ).run(day, nowIso(), nowIso());
    top.forEach((entry, index) => {
      db.prepare('INSERT INTO issue_card (issue_no, card_id, position) VALUES (1, ?, ?)').run(
        entry.cardId,
        index + 1,
      );
      counts.issueCards += 1;
    });
  }
});

insertAll();

const issueCount = db.prepare('SELECT count(*) AS n FROM issue_card').get().n;
const readCount = db.prepare('SELECT count(*) AS n FROM read_event').get().n;

console.log(`Gói: ${packId} · dữ liệu: ${DATA_ROOT}`);
console.log(
  `Đã ghi: ${counts.sources} nguồn · ${counts.records} bản ghi · ${counts.entities} thực thể · ` +
    `${counts.stories} câu chuyện · ${counts.cards} thẻ · ${counts.issueCards} thẻ trong số #1 (${issueCount} dòng) · read_event ${readCount}`,
);
if (problems.length) {
  console.log(`Vấn đề ánh xạ (${problems.length}):`);
  for (const line of problems) console.log(`  - ${line}`);
} else {
  console.log('Không có vấn đề ánh xạ.');
}
console.log(
  'Lưu ý: consequence_vi = NULL cho mọi thẻ — pipeline hiện chưa sinh "Nhận định" (thuộc compose/B1d). ' +
    'body_vi lấy từ dòng dữ kiện của mẫu (chữ Việt, giá trị nguyên văn của nguồn).',
);
console.log(`DB: ${DB_PATH}`);
db.close();
}
