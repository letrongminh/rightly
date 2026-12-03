#!/usr/bin/env node
// llama-setup.mjs — tải llama-server dựng sẵn và model GGUF theo config/local-models.json (kien-truc/01 §8.2).
//
//   node scripts/llama-setup.mjs --dry   # in việc sẽ làm (tải gì, xoá gì), không tải, không xoá
//   node scripts/llama-setup.mjs         # tải, kiểm sha256, giải nén; xoá mọi thứ trong runtime/ không có trong bản kê
//
// Không build từ nguồn. Không commit gì trong runtime/ (gitignore).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const ROOT = path.resolve(import.meta.dirname, "..");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "config/local-models.json"), "utf8"));
const DRY = process.argv.includes("--dry");
// runtime/ có thể là symlink (worktree trỏ về repo chính): mọi thao tác xoá làm trên đường dẫn thật và phải nằm trong nó
const RT_LINK = path.join(ROOT, CFG.runtime_dir);
fs.mkdirSync(RT_LINK, { recursive: true });
const RT = fs.realpathSync(RT_LINK);
const platform = `${process.platform}-${process.arch}`;
const bin = CFG.llama.platforms[platform];
if (!bin) { console.error(`Chưa ghim bản llama.cpp cho ${platform}. Thêm vào config/local-models.json.`); process.exit(2); }

const llamaDir = path.join(RT, "llama", CFG.llama.build);
const modelDir = path.join(RT, "models");
const MARK = ".ok";   // đánh dấu bản llama.cpp đã giải nén trọn và chạy được
const keep = new Set([path.join(RT, "llama"), llamaDir, modelDir, path.join(RT, "logs"),
  ...Object.values(CFG.models).map((m) => path.join(modelDir, m.file))]);

const sha256File = (f) => new Promise((res, rej) => {
  const h = crypto.createHash("sha256"); fs.createReadStream(f).on("data", (d) => h.update(d)).on("end", () => res(h.digest("hex"))).on("error", rej);
});
async function download(url, dest, size) {
  const tmp = dest + ".part";
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(60 * 60_000) });
  if (!r.ok || !r.body) throw new Error(`Tải lỗi ${r.status}: ${url}`);
  let got = 0, last = 0;
  const src = Readable.fromWeb(r.body);
  src.on("data", (c) => { got += c.length; if (got - last > 50e6) { last = got; process.stdout.write(`  ${(got / 1e6).toFixed(0)}/${(size / 1e6).toFixed(0)} MB\r`); } });
  try { await pipeline(src, fs.createWriteStream(tmp)); }   // pipeline giữ backpressure, đóng file và huỷ luồng khi lỗi
  catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
  fs.renameSync(tmp, dest);
}
async function ensure(url, dest, sha, size, label) {
  if (fs.existsSync(dest) && (await sha256File(dest)) === sha) { console.log(`✓ ${label}: đã có, sha256 khớp`); return false; }
  if (DRY) { console.log(`↓ ${label}: sẽ tải ${(size / 1e6).toFixed(1)} MB`); return true; }
  console.log(`↓ ${label}: tải ${(size / 1e6).toFixed(1)} MB`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await download(url, dest, size);
  const got = await sha256File(dest);
  if (got !== sha) { fs.rmSync(dest); throw new Error(`${label}: sha256 không khớp (được ${got.slice(0, 12)}…), đã xoá file`); }
  console.log(`✓ ${label}: sha256 khớp`);
  return true;
}

// Xoá thứ không còn trong bản kê: bản llama cũ, model cũ, file tải dở
function prune() {
  const gone = [];
  // Đi bằng lstat, không bao giờ theo symlink: symlink bên trong runtime/ chỉ bị gỡ chính nó, không đụng đích
  const walk = (dir, depth) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir)) {
      const p = path.join(dir, e), st = fs.lstatSync(p);
      if (keep.has(p)) { if (!st.isSymbolicLink() && depth < 1 && st.isDirectory() && p !== llamaDir && p !== path.join(RT, "logs")) walk(p, depth + 1); continue; }   // có trong bản kê: giữ, kể cả là symlink (không đi vào)
      gone.push(p);
    }
  };
  walk(RT, 0);
  for (const p of gone) {
    if (!(p + path.sep).startsWith(RT + path.sep) || p === RT) throw new Error(`Từ chối xoá ngoài runtime/: ${p}`);
    console.log(`${DRY ? "✗ sẽ xoá" : "✗ xoá"} ${path.relative(RT, p)} trong runtime/ (không còn trong bản kê)`);
    if (!DRY) fs.rmSync(p, { recursive: true, force: true });   // rmSync không theo symlink: gỡ link, giữ đích
  }
  if (!gone.length) console.log("✓ runtime/: không có gì thừa");
}

async function main() {
  console.log(`llama.cpp ${CFG.llama.build} · ${platform} · runtime: ${RT}`);
  const tarball = path.join(RT, "llama", bin.asset);
  const server = path.join(llamaDir, "llama-server");
  if (fs.existsSync(path.join(llamaDir, MARK)) && fs.existsSync(server)) console.log("✓ llama-server: đã giải nén");
  else {
    await ensure(bin.url, tarball, bin.sha256, bin.size, "llama.cpp");
    if (!DRY) {
      // Giải nén vào thư mục tạm, thử chạy, rồi mới đổi tên: bị ngắt giữa chừng thì lần sau giải lại từ đầu
      const tmp = llamaDir + ".tmp";
      fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
      execFileSync("tar", ["-xzf", tarball, "-C", tmp, "--strip-components=1", "--no-same-owner"]);
      let srvDir = tmp;
      if (!fs.existsSync(path.join(tmp, "llama-server"))) {   // gói có thể lồng thêm một thư mục
        const found = execFileSync("find", [tmp, "-name", "llama-server", "-type", "f"]).toString().trim().split("\n")[0];
        if (!found) throw new Error("Không thấy llama-server trong gói");
        srvDir = path.dirname(found);
      }
      // gỡ cờ cách ly của macOS cho bản đã kiểm sha256
      if (process.platform === "darwin") { try { execFileSync("xattr", ["-dr", "com.apple.quarantine", srvDir]); } catch {} }
      // Linux: thiếu thư viện hệ thống thì báo đúng gói cần cài (bản kê: system_packages), không để lỗi nạp .so khó hiểu
      if (process.platform === "linux") {
        let missing = [];
        try { missing = execFileSync("ldd", [path.join(srvDir, "llama-server")], { cwd: srvDir }).toString().split("\n").filter((l) => /not found/.test(l)).map((l) => l.trim().split(/\s/)[0]); } catch {}
        if (missing.length) {
          const pk = bin.system_packages?.apt || [];
          throw new Error(`llama-server thiếu thư viện hệ thống: ${missing.join(", ")}.${pk.length ? ` Cài: sudo apt-get install -y ${pk.join(" ")}` : ""} Rồi chạy lại llama-setup.mjs (gói đã tải được giữ lại).`);
        }
      }
      const v = execFileSync(path.join(srvDir, "llama-server"), ["--version"], { stdio: ["ignore", "pipe", "pipe"] }).toString() + "";
      fs.writeFileSync(path.join(srvDir, MARK), new Date().toISOString() + "\n");
      fs.rmSync(llamaDir, { recursive: true, force: true });
      fs.renameSync(srvDir, llamaDir);
      if (srvDir !== tmp) fs.rmSync(tmp, { recursive: true, force: true });
      fs.rmSync(tarball);   // không giữ gói nén sau khi giải
      console.log(`✓ llama-server: đã giải nén và chạy thử được${/build \d+/.test(v) ? " (" + v.match(/build \d+/)[0] + ")" : ""}`);
    }
  }
  for (const [role, m] of Object.entries(CFG.models)) {
    const url = `https://huggingface.co/${m.repo}/resolve/${m.revision}/${m.file}`;
    await ensure(url, path.join(modelDir, m.file), m.sha256, m.size, `${role}: ${m.file}`);
  }
  prune();
  if (DRY) console.log("--dry: không tải, không xoá.");
}
main().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
