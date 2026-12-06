import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { GET } from '../src/app/prototype/route.ts';

function withEnv(env: Record<string, string | undefined>, run: () => Promise<void>): Promise<void> {
  const keys = Object.keys(env);
  const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) {
    if (env[key] === undefined) delete process.env[key];
    else process.env[key] = env[key];
  }
  return run().finally(() => {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });
}

test('/prototype: chỉ phục vụ khi bản demo có mật khẩu và có tệp; bản thật trả 404', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rightly-proto-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'rightly.html');
  writeFileSync(file, '<!doctype html><title>Prototype</title>');

  await withEnv({ RIGHTLY_DEMO_PASSWORD: undefined, RIGHTLY_PROTOTYPE_FILE: file }, async () => {
    assert.equal(GET().status, 404, 'không có mật khẩu demo: không bao giờ lộ prototype');
  });
  await withEnv({ RIGHTLY_DEMO_PASSWORD: 'mk', RIGHTLY_PROTOTYPE_FILE: undefined }, async () => {
    assert.equal(GET().status, 404);
  });
  await withEnv({ RIGHTLY_DEMO_PASSWORD: 'mk', RIGHTLY_PROTOTYPE_FILE: join(dir, 'khong-co.html') }, async () => {
    assert.equal(GET().status, 404);
  });
  await withEnv({ RIGHTLY_DEMO_PASSWORD: 'mk', RIGHTLY_PROTOTYPE_FILE: file }, async () => {
    const response = GET();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/u);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.match(await response.text(), /Prototype/u);
  });
});
