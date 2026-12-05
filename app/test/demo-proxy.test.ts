import assert from 'node:assert/strict';
import test from 'node:test';
import { NextRequest } from 'next/server.js';
import { proxy } from '../src/proxy.ts';

function request(host: string, auth?: string): NextRequest {
  const headers = new Headers({ host });
  if (auth) headers.set('authorization', `Basic ${Buffer.from(auth).toString('base64')}`);
  return new NextRequest(`http://${host}/`, { headers });
}

function withEnv(env: Record<string, string | undefined>, run: () => void): void {
  const saved = { pw: process.env.RIGHTLY_DEMO_PASSWORD, pub: process.env.RIGHTLY_DEMO_PUBLIC };
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    if (saved.pw === undefined) delete process.env.RIGHTLY_DEMO_PASSWORD;
    else process.env.RIGHTLY_DEMO_PASSWORD = saved.pw;
    if (saved.pub === undefined) delete process.env.RIGHTLY_DEMO_PUBLIC;
    else process.env.RIGHTLY_DEMO_PUBLIC = saved.pub;
  }
}

test('demo có mật khẩu: thiếu hay sai mật khẩu → 401, đúng → đi tiếp kèm noindex', () => {
  withEnv({ RIGHTLY_DEMO_PASSWORD: 'mat-khau-thu', RIGHTLY_DEMO_PUBLIC: '1' }, () => {
    assert.equal(proxy(request('x.trycloudflare.com')).status, 401);
    assert.equal(proxy(request('x.trycloudflare.com', 'rightly:sai')).status, 401);
    assert.equal(proxy(request('x.trycloudflare.com', 'khac:mat-khau-thu')).status, 401);
    const ok = proxy(request('x.trycloudflare.com', 'rightly:mat-khau-thu'));
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('x-middleware-next'), '1');
    assert.equal(ok.headers.get('x-robots-tag'), 'noindex, nofollow');
  });
});

test('demo coi mọi nguồn công khai mà chưa đặt mật khẩu: chỉ localhost, ngoài → 503', () => {
  withEnv({ RIGHTLY_DEMO_PASSWORD: undefined, RIGHTLY_DEMO_PUBLIC: '1' }, () => {
    assert.equal(proxy(request('x.trycloudflare.com')).status, 503);
    assert.equal(proxy(request('localhost:3000')).headers.get('x-middleware-next'), '1');
  });
  withEnv({ RIGHTLY_DEMO_PASSWORD: undefined, RIGHTLY_DEMO_PUBLIC: undefined }, () => {
    assert.equal(proxy(request('rightly.vn')).headers.get('x-middleware-next'), '1');
  });
});
