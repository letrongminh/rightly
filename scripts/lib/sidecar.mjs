// sidecar.mjs — chạy llama-server thành tiến trình sidecar riêng cho từng vai trò (embed, rerank), có watchdog,
// và gọi chúng qua HTTP (kien-truc/01-nen-tang.md §8.2). Cấu hình: config/local-models.json; tải bằng scripts/llama-setup.mjs.
//
//   const sc = await startSidecars(["embed", "rerank"]);
//   const vecs = await sc.embed(["task: … | query: …"]); const logits = await sc.rerank("query", ["doc1", "doc2"]);
//   Thường không gọi trực tiếp: dùng scripts/lib/ai.mjs (chọn tại chỗ hay online, lắp prompt, đổi thang điểm).
//   await sc.stop();
//
// Watchdog: tiến trình chết ngoài ý muốn → khởi động lại sau 1–30 giây (lùi dần); /health lỗi liên tiếp → giết và
// khởi động lại; quá MAX_RESTARTS lần trong 10 phút thì bỏ, báo lỗi cho lời gọi kế tiếp. Tiến trình cha thoát
// (bình thường, Ctrl+C, SIGTERM) thì giết mọi sidecar. Chỉ nghe 127.0.0.1.
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn, execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "../..");
export const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "config/local-models.json"), "utf8"));
// runtime/ có thể là symlink (worktree trỏ về repo chính): dùng đường dẫn thật để mọi worktree nhận ra cùng một sidecar
// Máy chỉ dùng LLM online (linux-box) không có runtime/: không được làm hỏng việc
// nạp module. Thiếu thư mục thì giữ đường dẫn thô; chỉ lúc khởi động sidecar mới báo lỗi.
const RT_RAW = path.join(ROOT, CFG.runtime_dir);
const RT = fs.existsSync(RT_RAW) ? fs.realpathSync(RT_RAW) : RT_RAW;
const SERVER = path.join(RT, "llama", CFG.llama.build, "llama-server");
const LOGS = path.join(RT, "logs");
const HEALTH_EVERY_MS = 10_000, HEALTH_FAILS = 3, START_TIMEOUT_MS = 120_000, MAX_RESTARTS = 5, RESTART_WINDOW_MS = 10 * 60_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const live = new Set();   // mọi sidecar đang chạy, để dọn khi tiến trình cha thoát
let hooked = false;
function hookExit() {
  if (hooked) return; hooked = true;
  const killAll = () => { for (const s of live) { try { s.kill("SIGKILL"); } catch {} } };
  process.on("exit", killAll);
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { killAll(); process.exit(130); });
}
// Cổng có ai nghe không (kể cả server đang nạp model, /health trả 503)
const portBusy = (port) => new Promise((res) => {
  const s = net.connect({ host: "127.0.0.1", port }); s.setTimeout(1000);
  s.once("connect", () => { s.destroy(); res(true); }); s.once("error", () => res(false)); s.once("timeout", () => { s.destroy(); res(false); });
});
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const cmdOf = (pid) => { try { return execFileSync("ps", ["-p", String(pid), "-o", "command="]).toString().trim(); } catch { return ""; } };
class Stopped extends Error {}

class Sidecar {
  constructor(role) {
    const m = CFG.models[role], sc = CFG.sidecars[role];
    if (!m || !sc || !Array.isArray(sc.args)) throw new Error(`Không có vai trò "${role}" trong config/local-models.json`);
    this.role = role; this.model = m; this.port = Number(process.env[`RIGHTLY_${role.toUpperCase()}_PORT`] || sc.port);
    this.url = `http://127.0.0.1:${this.port}`;
    this.pidfile = path.join(LOGS, `${role}.pid`);
    this.args = ["-m", path.join(RT, "models", m.file), "--host", "127.0.0.1", "--port", String(this.port), "--no-webui", ...sc.args];
    this.proc = null; this.stopping = false; this.restarts = []; this.failed = null; this.fails = 0; this.timer = null; this.ready = null; this.backoff = null;
  }
  // Sidecar mồ côi của chính mình (lần chạy trước bị SIGKILL) thì giết; tiến trình lạ trên cổng thì báo lỗi
  // Kiểm pidfile TRƯỚC cổng: sidecar mồ côi đang nạp model chưa mở cổng nhưng sẽ chiếm nó ngay sau đó
  async freePort() {
    const pid = Number(fs.existsSync(this.pidfile) ? fs.readFileSync(this.pidfile, "utf8").trim() : 0);
    const cmd = pid && alive(pid) ? cmdOf(pid) : "";
    if (cmd.includes(SERVER) && cmd.includes(`--port ${this.port}`)) {
      console.error(`  ${this.role}: dừng sidecar mồ côi pid ${pid} của lần chạy trước`);
      try { process.kill(pid, "SIGTERM"); } catch {}
      for (let k = 0; k < 50 && alive(pid); k++) await sleep(100);
      if (alive(pid)) { try { process.kill(pid, "SIGKILL"); } catch {} await sleep(300); }
    }
    if (!(await portBusy(this.port))) return;
    throw new Error(`Cổng ${this.port} đang có tiến trình khác nghe (${this.role}); dừng nó hoặc đặt RIGHTLY_${this.role.toUpperCase()}_PORT`);
  }
  async start() {
    if (!fs.existsSync(SERVER)) throw new Error("Chưa có llama-server. Chạy: node scripts/llama-setup.mjs");
    if (!fs.existsSync(this.args[1])) throw new Error(`Chưa có model ${this.model.file}. Chạy: node scripts/llama-setup.mjs`);
    fs.mkdirSync(LOGS, { recursive: true });
    await this.freePort();
    hookExit();
    this.spawn();
    this.timer = setInterval(() => { this.watch().catch((e) => console.error(`  watchdog ${this.role}: ${e.message}`)); }, HEALTH_EVERY_MS); this.timer.unref();
    await this.ready;
    return this;
  }
  spawn() {
    const log = fs.openSync(path.join(LOGS, `${this.role}.log`), "a");
    fs.writeSync(log, `\n--- ${new Date().toISOString()} start ${this.role} :${this.port}\n`);
    let p;
    try { p = spawn(SERVER, this.args, { stdio: ["ignore", log, log], cwd: path.dirname(SERVER) }); }
    finally { fs.closeSync(log); }
    this.proc = p; live.add(p); this.fails = 0; this.starting = true;
    if (p.pid) fs.writeFileSync(this.pidfile, String(p.pid));
    let gone = false;
    const lost = (why) => {
      if (gone) return; gone = true;
      live.delete(p);
      if (this.proc !== p || this.stopping) return;
      this.proc = null;
      this.restart(why);
    };
    p.on("error", (e) => lost(`không chạy được (${e.code || e.message})`));   // vd EACCES: mất quyền chạy
    p.on("exit", (code, sig) => lost(`thoát (code ${code}, signal ${sig})`));
    this.ready = this.waitHealthy(p);
    this.ready.then(() => { if (this.proc === p) this.starting = false; }, () => {});
  }
  async waitHealthy(p) {
    const t0 = Date.now();
    while (Date.now() - t0 < START_TIMEOUT_MS) {
      if (this.stopping) throw new Stopped(`${this.role}: đã dừng`);
      if (this.failed) throw this.failed;
      if (this.proc === p && (await this.healthy())) return true;
      if (this.proc !== p && this.proc) return this.ready;   // watchdog đã thay tiến trình: đợi bản mới
      await sleep(300);
    }
    throw new Error(`${this.role}: llama-server không sẵn sàng sau ${START_TIMEOUT_MS / 1000} giây (xem runtime/logs/${this.role}.log)`);
  }
  async healthy() {
    try { const r = await fetch(`${this.url}/health`, { signal: AbortSignal.timeout(2000) }); return r.ok; } catch { return false; }
  }
  async watch() {
    const p = this.proc;
    if (this.stopping || !p || this.starting) return;   // đang nạp model: waitHealthy lo hạn khởi động
    const ok = await this.healthy();
    if (this.proc !== p || this.stopping) return;       // tiến trình đã đổi trong lúc chờ
    if (ok) { this.fails = 0; return; }
    if (++this.fails >= HEALTH_FAILS) { this.proc = null; live.delete(p); try { p.kill("SIGKILL"); } catch {} this.restart(`/health lỗi ${this.fails} lần liền`); }
  }
  restart(why) {
    if (this.stopping) return;
    const now = Date.now();
    this.restarts = this.restarts.filter((t) => now - t < RESTART_WINDOW_MS);
    if (this.restarts.length >= MAX_RESTARTS) { this.failed = new Error(`${this.role}: ${why}; đã khởi động lại ${MAX_RESTARTS} lần trong 10 phút, bỏ`); console.error("  " + this.failed.message); return; }
    this.restarts.push(now);
    const wait = Math.min(30_000, 1000 * 2 ** (this.restarts.length - 1));
    console.error(`  watchdog: ${this.role} ${why}; khởi động lại sau ${wait / 1000} giây`);
    this.ready = new Promise((res, rej) => {
      this.backoff = setTimeout(() => { this.backoff = null; if (this.stopping) return rej(new Stopped(`${this.role}: đã dừng`)); this.spawn(); this.ready.then(res, rej); }, wait);
      this.cancelBackoff = () => { clearTimeout(this.backoff); this.backoff = null; rej(new Stopped(`${this.role}: đã dừng`)); };
    });
    this.ready.catch(() => {});   // lỗi được báo cho lời gọi kế tiếp, không thành unhandled rejection
  }
  async call(endpoint, body) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (this.failed) throw this.failed;
      await this.ready;
      let r;
      try { r = await fetch(`${this.url}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(120_000) }); }
      catch (e) { if (attempt === 3) throw new Error(`${this.role} ${endpoint}: ${e.message}`); await sleep(1000 * attempt); continue; }   // sidecar có thể đang được khởi động lại
      if (r.ok) return r.json();
      const t = (await r.text()).slice(0, 200);
      if (r.status < 500 || attempt === 3) throw new Error(`${this.role} ${endpoint}: ${r.status} ${t}`);   // 4xx: không thử lại
      await sleep(1000 * attempt);
    }
  }
  async stop() {
    this.stopping = true; clearInterval(this.timer); this.cancelBackoff?.();
    const p = this.proc; this.proc = null;
    if (p) {
      try { p.kill("SIGTERM"); } catch {}
      await Promise.race([new Promise((r) => p.once("exit", r)), sleep(5000)]);
      if (live.has(p)) { try { p.kill("SIGKILL"); } catch {} }
      live.delete(p);
    }
    try { if (fs.readFileSync(this.pidfile, "utf8").trim() === String(p?.pid)) fs.rmSync(this.pidfile); } catch {}
  }
}

export async function startSidecars(roles = ["embed", "rerank"]) {
  const cars = {};
  // Ghi vào cars TRƯỚC khi start: start lỗi giữa chừng (quá hạn, EACCES) vẫn được stop() dọn timer, backoff, tiến trình
  try { for (const r of roles) { cars[r] = new Sidecar(r); await cars[r].start(); } }
  catch (e) { await Promise.all(Object.values(cars).map((c) => c.stop())); throw e; }
  return {
    cars,
    // Nhúng chuỗi đã định dạng sẵn (prompt do scripts/lib/ai.mjs lắp); trả vector theo đúng thứ tự đầu vào
    async embed(inputs, { batch = 16 } = {}) {
      const out = [];
      for (let i = 0; i < inputs.length; i += batch) {
        const part = inputs.slice(i, i + batch);
        const j = await cars.embed.call("/v1/embeddings", { input: part });
        const rows = [...j.data].sort((a, b) => a.index - b.index);
        if (rows.length !== part.length) throw new Error(`embed: nhận ${rows.length} vector cho ${part.length} đầu vào`);
        rows.forEach((d) => out.push(d.embedding));
      }
      return out;
    },
    // Điểm rerank thô (logit) theo đúng thứ tự docs
    async rerank(query, docs) {
      const j = await cars.rerank.call("/v1/rerank", { query, documents: docs, top_n: docs.length });
      const scores = new Array(docs.length).fill(NaN);
      for (const r of j.results || j.data || []) scores[r.index] = r.relevance_score ?? r.score;
      if (scores.some((x) => typeof x !== "number" || Number.isNaN(x))) throw new Error(`rerank: thiếu điểm cho ${scores.filter((x) => Number.isNaN(x)).length}/${docs.length} tài liệu`);
      return scores;
    },
    async stop() { await Promise.all(Object.values(cars).map((c) => c.stop())); },
  };
}
