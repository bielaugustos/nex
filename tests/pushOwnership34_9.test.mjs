import test from 'node:test';
import assert from 'node:assert/strict';
import { allowedBase, checkOwnership } from '../scripts/probes/push-ownership-34_9.mjs';

const response = (status, devices = []) => ({
  status,
  async json() {
    return { devices };
  },
});

function make({ overlap = false, missing = false, leak = false } = {}) {
  return async (url, options) => {
    const token = options.headers.Authorization?.split(' ')[1];
    if (url.endsWith('/admin/devices')) {
      return token === 'admin'
        ? response(200, [
          { deviceId: 'a', ownerId: 'u1' },
          { deviceId: overlap ? 'a' : 'b', ownerId: 'u2' },
        ])
        : response(403);
    }
    if (!token || token === 'admin') return response(401);
    if (token === 'A') {
      return response(200, missing ? [] : [{
        deviceId: 'a',
        ...(leak ? { ownerId: 'u1' } : {}),
      }]);
    }
    if (token === 'B') return response(200, [{ deviceId: overlap ? 'a' : 'b' }]);
    return response(403);
  };
}

const args = {
  base: 'https://example.test',
  tokenA: 'A',
  tokenB: 'B',
  tokenAdmin: 'admin',
};

test('accepts HTTPS and loopback only', () => {
  assert.equal(allowedBase('https://example.test'), true);
  assert.equal(allowedBase('http://localhost:8787'), true);
  assert.equal(allowedBase('http://public.example'), false);
});

test('separate accounts with seeded devices pass', async () => {
  const result = await checkOwnership({ ...args, fetchImpl: make() });
  assert.equal(result.status, 'READ_ONLY_CHECK_PASSED');
});

test('device overlap fails', async () => {
  await assert.rejects(checkOwnership({ ...args, fetchImpl: make({ overlap: true }) }));
});

test('empty test inventory is inconclusive', async () => {
  await assert.rejects(
    checkOwnership({ ...args, fetchImpl: make({ missing: true }) }),
    /INCONCLUSIVE/,
  );
});

test('private owner fields do not leak', async () => {
  await assert.rejects(checkOwnership({ ...args, fetchImpl: make({ leak: true }) }));
});

test('missing admin credential fails closed', async () => {
  await assert.rejects(
    checkOwnership({ ...args, tokenAdmin: '', fetchImpl: make() }),
    /incompletas/,
  );
});
