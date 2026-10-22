import test from 'node:test';
import assert from 'node:assert/strict';
import { createPushGate } from '../server/supabasePushGate33_2.mjs';

const id = '11111111-1111-4111-8111-111111111111';
const request = { headers: { authorization: 'Bearer user-token' } };

function gate({
  status = 'active',
  valid = true,
  authOk = true,
  cohortOk = true,
} = {}) {
  const paths = [];
  const identify = createPushGate({
    url: 'https://example.supabase.co',
    publishableKey: 'public-key',
    fetchImpl: async (url, options) => {
      paths.push(url);
      assert.equal(options.headers.Authorization, request.headers.authorization);
      if (url.includes('/auth/v1/user')) {
        return {
          ok: authOk,
          json: async () => ({
            id: valid ? id : 'invalid',
            role: 'authenticated',
            aud: 'authenticated',
          }),
        };
      }
      return { ok: cohortOk, json: async () => [{ status }] };
    },
  });
  return { identify, paths };
}

test('valid member active can authenticate', async () => {
  const value = gate();
  assert.deepEqual(await value.identify(request), { status: 200, ownerId: id });
  assert.equal(value.paths.length, 2);
});

test('invited member can authenticate', async () => {
  assert.equal((await gate({ status: 'invited' }).identify(request)).status, 200);
});

test('revoked membership denied', async () => {
  assert.equal((await gate({ status: 'revoked' }).identify(request)).status, 403);
});

test('missing cohort denied', async () => {
  assert.equal((await gate({ cohortOk: false }).identify(request)).status, 403);
});

test('bad token denied', async () => {
  assert.equal((await gate({ authOk: false }).identify(request)).status, 401);
});

test('invalid uuid denied', async () => {
  assert.equal((await gate({ valid: false }).identify(request)).status, 401);
});

test('missing bearer denied without calling service', async () => {
  const value = gate();
  assert.equal((await value.identify({ headers: {} })).status, 401);
  assert.equal(value.paths.length, 0);
});

test('supabase URL must use HTTPS', () => {
  assert.throws(() => createPushGate({
    url: 'http://localhost:54321',
    publishableKey: 'x',
  }));
});
