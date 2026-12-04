#!/usr/bin/env node
// Smoke test S1b: next build → chạy output standalone → GET /api/health.
// Phải xanh trên máy đang chạy: DB SQLite >= 3.45, vec_version() không rỗng, 2 migration.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = fileURLToPath(new URL('..', import.meta.url));
const nextBin = join(appDir, 'node_modules', 'next', 'dist', 'bin', 'next');
const standaloneDir = join(appDir, '.next', 'standalone');
const serverEntry = join(standaloneDir, 'server.js');
const PORT = 3901;
const BASE = `http://127.0.0.1:${PORT}`;

let server = null;
let dbDir = null;

function fail(message) {
  console.error(`\n✖ smoke: ${message}`);
  process.exitCode = 1;
}

async function stopServer() {
  if (!server || server.exitCode !== null) return;
  const exited = new Promise((resolve) => server.once('exit', resolve));
  server.kill('SIGTERM');
  const timer = setTimeout(() => server.kill('SIGKILL'), 5000);
  await exited;
  clearTimeout(timer);
}

async function waitForHealth(timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE}/api/health`, { cache: 'no-store' });
      if (response.ok) return await response.json();
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`/api/health không trả lời sau ${timeoutMs}ms: ${String(lastError)}`);
}

function versionAtLeast(actual, minimum) {
  const a = String(actual).split('.').map((part) => Number.parseInt(part, 10));
  const b = String(minimum).split('.').map((part) => Number.parseInt(part, 10));
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return true;
}

async function main() {
  console.log('→ next build');
  const build = spawnSync(process.execPath, [nextBin, 'build'], {
    cwd: appDir,
    stdio: 'inherit',
    env: process.env,
  });
  if (build.status !== 0) {
    fail(`next build thoát với mã ${String(build.status)}`);
    return;
  }

  if (!existsSync(serverEntry)) {
    fail(`không thấy ${serverEntry} sau next build`);
    return;
  }

  // Next standalone không tự chép .next/static; chép để trang chạy được.
  const staticSrc = join(appDir, '.next', 'static');
  const staticDest = join(standaloneDir, '.next', 'static');
  if (existsSync(staticSrc)) cpSync(staticSrc, staticDest, { recursive: true });

  dbDir = mkdtempSync(join(tmpdir(), 'rightly-smoke-'));
  const dbPath = join(dbDir, 'smoke.db');

  console.log(`→ chạy standalone trên cổng ${PORT} (RIGHTLY_DB=${dbPath})`);
  server = spawn(process.execPath, [serverEntry], {
    cwd: standaloneDir,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(PORT),
      HOSTNAME: '127.0.0.1',
      RIGHTLY_DB: dbPath,
    },
  });

  let serverLog = '';
  server.stdout.on('data', (chunk) => {
    serverLog += chunk.toString('utf8');
  });
  server.stderr.on('data', (chunk) => {
    serverLog += chunk.toString('utf8');
  });

  const health = await waitForHealth();
  console.log(`health: ${JSON.stringify(health)}`);

  if (typeof health.sqlite !== 'string' || !versionAtLeast(health.sqlite, '3.45')) {
    fail(`sqlite phải >= 3.45, nhận ${String(health.sqlite)}`);
  }
  if (typeof health.vec !== 'string' || health.vec.length === 0) {
    fail(`vec phải không rỗng, nhận ${String(health.vec)}`);
  }
  const expectedMigrations = readdirSync(join(appDir, 'migrations')).filter((name) =>
    name.endsWith('.sql'),
  ).length;
  if (health.migrations !== expectedMigrations) {
    fail(`migrations phải bằng ${String(expectedMigrations)}, nhận ${String(health.migrations)}`);
  }

  if (process.exitCode === 1) {
    if (serverLog.length > 0) console.error(serverLog);
    return;
  }
  console.log('✔ smoke xanh');
}

try {
  await main();
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await stopServer();
  if (dbDir) rmSync(dbDir, { recursive: true, force: true });
}
