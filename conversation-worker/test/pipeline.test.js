// Kiểm thử toàn bộ pipeline với API giả lập (không cần mạng, không cần key thật).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { run, forget } from "../src/pipeline.js";
import { openStore } from "../src/store.js";
import { mergeV3 } from "../src/export.js";
import { similarity } from "../src/signals.js";

const now = Date.now(), iso = h => new Date(now - h * 36e5).toISOString(), unix = h => Math.floor((now - h * 36e5) / 1000);
let extraReddit = false, llmNodeCalls = 0, llmNodeItems = 0;
const J = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...headers } });
const t1 = (id, author, body, parent, h, depth, replies = "") => ({ kind: "t1", data: { id, name: `t1_${id}`, author, body, parent_id: parent, created_utc: unix(h), depth, permalink: `/r/callcentres/comments/p1/x/${id}/`, replies } });
const listing = ch => ({ kind: "Listing", data: { children: ch } });

function router(url, init = {}) {
  const u = new URL(url), p = u.pathname, q = u.searchParams;
  // ---- LLM giả: quyết định bằng từ khoá ----
  if (u.host === "llm.test") {
    const body = JSON.parse(init.body), sys = body.messages[0].content, user = body.messages[1].content;
    const lines = user.split("\n").filter(l => l.startsWith('{"i"')).map(l => JSON.parse(l));
    let out;
    if (sys.includes("lọc nhanh")) out = { items: lines.map(o => ({ i: o.i, demand: /building a platform/i.test(o.title + o.text) ? 2 : /unrelated/i.test(o.title) && !o.matched_comments.length ? 0 : 3, relation: /building a platform/i.test(o.title + o.text) ? "competitor" : "buyer", reason: "test" })) };
    else { llmNodeCalls++; llmNodeItems += lines.length;
      out = { items: lines.map(o => { const t = o.text; const comp = /we sell|our platform/i.test(t); const ask = /\?|looking for/i.test(t);
        return { i: o.i, human: !/zalo/i.test(t), promo: /zalo/i.test(t), relevant: !/weather/i.test(t), relation: comp ? "competitor" : "buyer", persona: ask ? "asker" : /hate|pricey|expensive/i.test(t) ? "complainer" : "practitioner",
          signals: ask ? ["ask"] : [], role: /QA lead/i.test(t) ? "QA lead" : "", org: /Acme Bank/i.test(t) ? "Acme Bank" : "", org_type: /bank/i.test(t) ? "bank" : "unknown", intent: ask ? 3 : 2, authority: /QA lead/i.test(t) ? 2 : 1, pain: "đau", tool: "", quote: t.slice(0, 40), angle: "góc", h: "H5" }; }) }; }
    return J({ choices: [{ message: { content: JSON.stringify(out) } }], usage: { prompt_tokens: 100, completion_tokens: 50 } });
  }
  // ---- HN ----
  if (u.host === "hn.algolia.com") {
    if (p.endsWith("/search") && q.get("tags") === "story") return J({ hits: [{ objectID: "100", title: "Ask HN: QA for bank call center transcripts?", num_comments: 4, created_at: iso(5), author: "op100" }] });
    if (p.endsWith("/search") && q.get("tags") === "comment") return J({ hits: [{ objectID: "301", story_id: 300, story_title: "Unrelated thread about databases", comment_text: "we still listen to calls manually for compliance", created_at: iso(3), author: "deep1" }] });
    if (p.endsWith("/items/100")) return J({ id: 100, author: "op100", title: "Ask HN: QA for bank call center transcripts?", text: "We have 300 agents", created_at: iso(5), children: [
      { id: 101, author: "u1", text: "We use Verint at Acme Bank, I'm the QA lead, pricey", created_at: iso(4), children: [{ id: 102, author: "u2", text: "same here", created_at: iso(3), children: [] }] },
      { id: 103, author: null, text: null, created_at: iso(4), children: [{ id: 104, author: "u4", text: "orphan: we tried Whisper but accents fail badly", created_at: iso(2), children: [] }] } ] });
    if (p.endsWith("/items/300")) return J({ id: 300, author: "op300", title: "Unrelated thread about databases", text: "", created_at: iso(10), children: [{ id: 301, author: "deep1", text: "we still listen to calls manually for compliance, looking for something better?", created_at: iso(3), children: [] }] });
  }
  // ---- Reddit ----
  if (u.host === "www.reddit.com" && p === "/api/v1/access_token") return J({ access_token: "tok", expires_in: 3600 });
  if (u.host === "oauth.reddit.com") {
    if (p === "/r/callcentres/search") return J(listing([
      { kind: "t3", data: { id: "p1", subreddit: "callcentres", title: "How do you QA calls in Vietnamese and Tagalog?", selftext: "Our bank call center listens to 5% manually", author: "opA", created_utc: unix(30), num_comments: 40, permalink: "/r/callcentres/comments/p1/x/" } },
      { kind: "t3", data: { id: "p2", subreddit: "callcentres", title: "Feedback wanted", selftext: "So I am building a platform for call QA", author: "seller", created_utc: unix(20), num_comments: 9, permalink: "/r/callcentres/comments/p2/x/" } } ]));
    if (p === "/r/callcentres/comments/p1" && !q.get("comment")) return J([listing([{ kind: "t3", data: { id: "p1", title: "How do you QA calls in Vietnamese and Tagalog?", selftext: "Our bank call center listens to 5% manually", author: "opA", created_utc: unix(30), permalink: "/r/callcentres/comments/p1/x/" } }]),
      listing([ t1("a", "asker1", "Anyone looking for a tool that handles Taglish accents? we are", "t3_p1", 2, 0),
        t1("b", "lead2", "I'm QA lead at a BPO, accuracy on accents is our pain, we hate our current vendor", "t3_p1", 10, 0, listing([ t1("c", "m1", "same here", "t1_b", 5, 1), t1("d", "m2", "+1", "t1_b", 4, 1), { kind: "more", data: { id: "_", children: [], count: 0, parent_id: "t1_b", depth: 1 } } ])),
        t1("z", "spam", "inbox zalo for discount", "t3_p1", 3, 0),
        ...(extraReddit ? [t1("n1", "newbie", "We just got budget approved for call QA, looking for options?", "t3_p1", 1, 0)] : []),
        { kind: "more", data: { id: "m", children: ["e", "f"], count: 2, parent_id: "t3_p1", depth: 0 } } ])]);
    if (p === "/r/callcentres/comments/p1" && q.get("comment") === "b") return J([listing([]), listing([t1("b", "lead2", "dup", "t3_p1", 10, 0, listing([t1("g", "deep", "Continue-thread reply: we built Whisper pipeline ourselves, painful", "t1_b", 6, 1)]))])]);
    if (p === "/api/morechildren") return J({ json: { data: { things: [ t1("e", "hidden1", "Hidden comment: our insurer needs on-prem transcription?", "t3_p1", 8, 0), t1("f", "hidden2", "reply under hidden: we sell our platform for this", "t1_e", 7, 1) ] } } });
    if (p === "/r/callcentres/about/rules") return J({ rules: [{ short_name: "No Vendor Spam", description: "No self-promotion" }] });
  }
  // ---- X ----
  if (u.host === "api.x.com") {
    const users = { users: [{ id: "u1", username: "cx_head", description: "Head of CX at a digital bank" }, { id: "u2", username: "ops_ph", description: "BPO ops" }, { id: "u3", username: "quoter", description: "" }] };
    const tw = (id, a, text, h, rep, conv = "c1") => ({ id, author_id: a, text, created_at: iso(h), conversation_id: conv, referenced_tweets: rep ? [{ type: "replied_to", id: rep }] : undefined, public_metrics: { reply_count: 2, quote_count: 1 } });
    if (p === "/2/tweets/search/recent" && /conversation_id:c1/.test(q.get("query"))) return J({ data: [tw("t2", "u1", "Our speech analytics vendor can't handle Taglish, looking for alternatives?", 3, "c1"), tw("t3", "u2", "Same pain, we transcribe manually", 2, "t2")], includes: users, meta: {} });
    if (p === "/2/tweets/search/recent") return J({ data: [tw("t2", "u1", "Our speech analytics vendor can't handle Taglish, looking for alternatives?", 3, "c1")], includes: users, meta: {} });
    if (p === "/2/tweets/c1") return J({ data: tw("c1", "u3", "Hot take: call QA is broken", 6), includes: users });
    if (p === "/2/tweets/c1/quote_tweets") return J({ data: [tw("q1", "u3", "This. Our insurer pays a fortune for manual QA", 1, null, "q1")], includes: users, meta: {} });
  }
  return J({ error: `no route ${url}` }, 404);
}

const cfg = JSON.parse(fs.readFileSync(new URL("../config.example.json", import.meta.url)));
cfg.llm.endpoint = "https://llm.test/v1/chat/completions";
cfg.platforms.reddit.enabled = true; cfg.platforms.reddit.subreddits = ["callcentres"]; cfg.platforms.reddit.queries = [{ q: "call QA", market: "global" }];
cfg.platforms.x.enabled = true; cfg.platforms.x.queries = [{ q: "speech analytics", market: "global" }];
cfg.platforms.hn.queries = [{ q: "call center QA", market: "global" }];
cfg.limits.minExpand = 10;
process.env.FPT_API_KEY = "k"; process.env.REDDIT_CLIENT_ID = "i"; process.env.REDDIT_CLIENT_SECRET = "s"; process.env.X_BEARER_TOKEN = "b";
globalThis.fetch = async (url, init) => router(String(url), init);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dlw-")), dataDir = path.join(tmp, "data"), outDir = path.join(tmp, "out");
const quiet = { dataDir, outDir, log: () => {} };

test("lần chạy đầu: bung đủ cây, lọc người bán, tín hiệu cấu trúc, hàng đợi", async () => {
  const { queue: Q } = await run(cfg, quiet);
  const S = openStore(dataDir, cfg.project).state;
  // Reddit: cây gồm cả nhánh ẩn (morechildren) và "continue this thread"
  for (const id of ["rd:t1_a", "rd:t1_b", "rd:t1_c", "rd:t1_e", "rd:t1_f", "rd:t1_g"]) assert.ok(S.nodes[id], `thiếu ${id}`);
  assert.equal(S.nodes["rd:t1_f"].parent, "rd:t1_e");
  assert.equal(S.nodes["rd:t1_g"].parent, "rd:t1_b");
  // Bài của người bán đội lốt không được bung
  assert.ok(!S.threads["rd:p2"]); assert.match(S.seeds["rd:p2"].skipped, /competitor/);
  // HN: điểm vào từ bình luận trong luồng không liên quan; con của bình luận đã xoá nối lên cấp trên
  assert.ok(S.threads["hn:300"]); assert.equal(S.nodes["hn:104"].parent, "hn:100");
  // X: cây theo replied_to + quote post
  assert.equal(S.nodes["x:t3"].parent, "x:t2"); assert.ok(S.nodes["x:q1"].quote);
  // Tín hiệu cấu trúc
  assert.equal(S.nodes["rd:t1_a"].unanswered, true);
  assert.equal(S.nodes["rd:t1_b"].metoo, 2);
  assert.equal(S.threads["rd:p1"].rulesRisk, "high");
  // Hàng đợi
  const h = r => Q.find(x => x.handle === r);
  assert.ok(h("asker1") && h("asker1").unanswered, "người hỏi chưa ai trả lời phải có mặt");
  assert.match(h("asker1").action, /không nhắc sản phẩm/);
  assert.ok(h("m1"), "người 'same here' thừa hưởng nhu cầu");
  assert.ok(!h("hidden2"), "đối thủ trong bình luận bị loại"); assert.ok(!h("spam"), "spam bị loại");
  assert.ok(h("cx_head") && /Head of CX/.test(S.nodes["x:t2"].roleHint));
  assert.ok(h("deep1"), "điểm vào sâu trong luồng HN không liên quan");
  assert.ok(fs.existsSync(path.join(outDir, `${cfg.project}.queue.csv`)));
});

test("quét lại: chỉ thêm và chấm bình luận mới", async () => {
  const st = openStore(dataDir, cfg.project); for (const th of Object.values(st.state.threads)) th.discoveredAt = iso(7); st.save();
  extraReddit = true; const before = llmNodeItems;
  const { stats, queue: Q } = await run(cfg, quiet);
  assert.ok(stats.rechecked >= 1);
  assert.equal(stats.newNodes, 1, "chỉ 1 bình luận mới");
  assert.equal(llmNodeItems - before, 1, "chỉ chấm bình luận mới");
  assert.ok(Q.find(x => x.handle === "newbie"));
});

test("xoá người và không thu lại", async () => {
  assert.ok(forget(cfg, "reddit:asker1", { dataDir }) >= 1);
  const st = openStore(dataDir, cfg.project); for (const th of Object.values(st.state.threads)) th.checks = []; for (const th of Object.values(st.state.threads)) th.discoveredAt = iso(7); st.save();
  await run(cfg, quiet);
  const S = openStore(dataDir, cfg.project).state;
  assert.ok(!Object.values(S.nodes).some(n => n.author === "asker1"));
});

test("gộp vào file dự án v3", () => {
  const S = openStore(dataDir, cfg.project).state, proj = path.join(tmp, "p.json");
  fs.writeFileSync(proj, JSON.stringify({ version: 2, name: "x", raw: [], signals: {}, hypotheses: [], strategies: [], history: [], outcomes: {} }));
  const out = mergeV3(proj, S, path.join(tmp, "p.with-conv.json")); const P = JSON.parse(fs.readFileSync(out));
  assert.equal(P.version, 3); assert.ok(Object.keys(P.conv.nodes).length > 10);
  assert.ok(Object.values(P.conv.nodes).every(n => n.thread && P.conv.threads[n.thread]));
  process.env.DLW_TEST_TMP = tmp; fs.writeFileSync(path.join(os.tmpdir(), "dlw-last.txt"), tmp);
});

test("cảnh báo câu trả lời lặp khuôn", () => {
  assert.ok(similarity("Who did you try to message yourself last?", "Who did you try to message last?") > 0.45);
  assert.ok(similarity("Accent coverage is mostly a data problem", "Who did you try to message last?") < 0.3);
});
