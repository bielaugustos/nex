import test from 'node:test';
import assert from 'node:assert/strict';
import { probe, safeBase } from '../scripts/probes/push-probe-34_7.mjs';

test('allows HTTPS or loopback HTTP only', () => {
  assert.equal(safeBase('https://test.example/'), 'https://test.example');
  assert.equal(safeBase('http://127.0.0.1:8787/'), 'http://127.0.0.1:8787');
  assert.throws(() => safeBase('http://example.com/'));
  assert.throws(() => safeBase('https://x.test/?token=x'));
});

test('passes expected HTTP security scenarios', async () => {
  const mock = async (url, options) => {
    const route = new URL(url).pathname;
    const token = options.headers.Authorization?.slice(7);
    let status = 403;
    if (route === '/devices' && (token === 'a' || token === 'b')) status = 200;
    if (route === '/admin/devices' && token === 'admin') status = 200;
    return { status, headers: { get: () => null } };
  };
  const result = await probe({
    base: 'https://test.example',
    activeToken: 'a',
    otherToken: 'b',
    revokedToken: 'r',
    adminToken: 'admin',
    fetchImpl: mock,
  });
  assert.equal(result.complete, true);
  assert.equal(result.checks.length, 8);
});

test('fails closed when test credentials are incomplete', async () => {
  const mock = async () => ({ status: 403, headers: { get: () => null } });
  const result = await probe({ base: 'https://test.example', fetchImpl: mock });
  assert.equal(result.complete, false);
  assert.equal(result.prerequisites.length, 4);
});

test('admin bearer is blocked on the user endpoint', async () => {
  const mock = async (url, options) => ({
    status: new URL(url).pathname === '/devices'
      && options.headers.Authorization === 'Bearer admin'
      ? 200
      : 403,
    headers: { get: () => null },
  });
  const result = await probe({
    base: 'https://test.example',
    adminToken: 'admin',
    fetchImpl: mock,
  });
  assert.equal(
    result.checks.find((check) => check.name === 'admin_token_cannot_access_user_devices').result,
    'BLOCK',
  );
});

test('redirects cannot count as authorized', async () => {
  const mock = async () => ({ status: 302, headers: { get: () => '/login' } });
  const result = await probe({ base: 'https://test.example', fetchImpl: mock });
  assert.equal(result.complete, false);
  assert.equal(result.checks[0].result, 'BLOCK');
});
