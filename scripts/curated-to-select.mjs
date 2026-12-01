#!/usr/bin/env node
// curated-to-select.mjs — đổi bản chọn của người (data/<nguồn>/curated-<run>.json) thành tệp chọn
// nằm trong repo (config/selection/<nguồn>.json) để lần dựng sau tái lập được.
//
//   node scripts/curated-to-select.mjs [nguồn…]
//
// Chỉ chuyển phần NGƯỜI quyết: thực thể nào, gộp bản ghi nào, nhãn phân khúc, chủ đề, bản dịch câu trích,
// nội dung thư mời cho Cơ hội. Không chuyển `what`, `score`, `strong` của bản chọn cũ:
// tiêu đề và điểm do pipeline tính từ sự kiện (kien-truc/04 §2.4–2.5).

import fs from "node:fs";
import path from "node:path";
import { ROOT, loadConfigs, loadSource } from "./lib/pipeline.mjs";

const sources = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const all = loadConfigs(ROOT);
const tags = JSON.parse(fs.readFileSync(path.join(ROOT, "config/tags.json"), "utf8"));
const list = sources.length ? sources : ["tender", "vnw", "ads", "reddit", "g2", "x"];
fs.mkdirSync(path.join(ROOT, "config/selection"), { recursive: true });

for (const src of list) {
  const dir = path.join(ROOT, "data", src);
  const run = fs.readFileSync(path.join(dir, "latest.txt"), "utf8").trim();
  const curatedPath = path.join(dir, `curated-${run}.json`);
  if (!fs.existsSync(curatedPath)) throw new Error(`Không thấy ${path.relative(ROOT, curatedPath)} — cần bản chọn của người cho lần chạy này.`);
  const curated = JSON.parse(fs.readFileSync(curatedPath, "utf8"));

  // Đối chiếu từng id với bản ghi đã qua cổng: bản chọn không được trỏ vào thứ không tồn tại.
  const { records, events } = loadSource(src, run, ROOT);
  const recordByExternal = new Map(records.map((r) => [r.external_id, r]));
  const eventByRecord = new Map();
  for (const e of events) for (const ev of e.evidence) eventByRecord.set(ev.record_id, e);
  const checkId = (id) => {
    const rec = recordByExternal.get(String(id));
    if (!rec) throw new Error(`${src}: id ${id} không có trong bản ghi của lần chạy ${run}`);
    if (!rec.url) throw new Error(`${src}/${id}: bản ghi thiếu link`);
    if (!eventByRecord.has(rec.record_id)) throw new Error(`${src}/${id}: bản ghi không sinh được sự kiện nào`);
    return rec;
  };
  const tagsFor = (entity) => {
    const own = tags.entities[entity] || [];
    const def = tags.defaults[src] || [];
    return [...new Set([...own, ...def])];
  };

  const out = { source: src, run, generated_from: `data/${src}/curated-${run}.json`, version: "selection@2026-12-01" };
  if (src === "reddit") {
    out.note = "Chủ đề Nỗi đau: mỗi chủ đề một thẻ. Câu trích là bản dịch do người viết, giữ span trên bài gốc.";
    out.topics = curated.map((t) => ({
      slug: t.topic,
      name: t.name,
      pain: t.pain,
      tags: tagsFor(t.topic),
      mentions: t.mentions || [],
      quotes: t.quotes.map((q) => {
        const rec = checkId(q.id);
        if (rec.lang !== "en") throw new Error(`${src}/${q.id}: bản ghi không phải tiếng Anh, bản dịch không cần`);
        return { id: String(q.id), text: q.text, needType: q.needType };
      }),
    }));
  } else {
    out.note = src === "g2"
      ? "G2 không lên feed (điều #2: link chưa mở kiểm được). Chỉ dùng cho nghiên cứu định vị nội bộ."
      : "Mỗi mục là một thẻ: gộp các bản ghi của cùng một thực thể.";
    // Gộp các mục cùng thực thể thành một mục (một chủ thể một thẻ): nối ids, giữ lane/opp của mục đầu
    const merged = [];
    for (const c of curated) {
      const prev = merged.find((m) => m.entity === c.entity);
      if (!prev) { merged.push({ ...c, ids: [...(c.ids || [c.external_id])] }); continue; }
      prev.ids.push(...(c.ids || [c.external_id]));
      if (c.extra) prev.extra = [...(prev.extra || []), ...c.extra];
      if (!prev.opp && c.opp) prev.opp = c.opp;
    }
    out.entries = merged.map((c) => {
      const ids = (c.ids || [c.external_id]).map((id) => { checkId(id); return String(id); });   // X: mỗi mục một tweet (external_id)
      const entry = { entity: c.entity, name: c.name, lane: c.lane || all.sources[src].source.lane, ids, tags: tagsFor(c.entity) };
      if (c.extra?.length) {
        entry.extra = c.extra.map((x) => {
          const d = path.join(ROOT, "data", x.src);
          const rid = fs.readFileSync(path.join(d, "latest.txt"), "utf8").trim();
          const rec = JSON.parse(fs.readFileSync(path.join(d, `normalized-${rid}.json`), "utf8")).find((y) => y.external_id === x.id);
          if (!rec?.url) throw new Error(`Link chéo ${x.src}/${x.id} không có trong lần chạy ${rid}`);
          return { src: x.src, id: String(x.id) };
        });
      }
      if (c.opp) {
        // Chỉ giữ phần người quyết: thư mời (bản nháp soạn lời) và số ước lượng của người biên tập.
        // Văn xuôi who/role/eventText/fitWhy bị bỏ: dựng lại từ thực thể, mẫu tiêu đề và luật đã khớp (prd/07 §4).
        const { draft, fit, confidence } = c.opp;
        if (!draft) throw new Error(`${src}/${c.entity}: Cơ hội thiếu thư mời`);
        entry.opp = { draft, fit, confidence, fit_origin: "editor" };
      }
      return entry;
    });
  }
  const file = path.join(ROOT, `config/selection/${src}.json`);
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
  console.log(`config/selection/${src}.json  ·  ${out.entries ? out.entries.length + " mục" : out.topics.length + " chủ đề"}  ·  lần chạy ${run}`);
}
