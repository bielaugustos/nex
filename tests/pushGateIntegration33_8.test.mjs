import test from 'node:test';
import assert from 'node:assert/strict';
import { createPushGate } from '../server/supabasePushGate33_2.mjs';

const a = 'a1234567-1234-4234-8234-123456789012';
const b = 'b1234567-1234-4234-8234-123456789012';
const request = (token) => ({ headers: { authorization: `Bearer ${token}` } });

function createFakeGate(statusById = {}) {
  let queried = 0;
  const gate = createPushGate({
    url: 'https://staging.supabase.co',
    publishableKey: 'public-test',
    fetchImpl: async (url, options) => {
      queried += 1;
      const token = options.headers.Authorization.slice(7);
      const id = token === 'tokenA' ? a : token === 'tokenB' ? b : null;
      if (!id) return { ok: false };
      if (url.endsWith('/auth/v1/user')) {
        return { ok: true, json: async () => ({ id, aud: 'authenticated', role: 'authenticated' }) };
      }
      if (!url.includes(`user_id=eq.${id}`)) throw new Error('cross-account query');
      return {
        ok: true,
        json: async () => (statusById[id] ? [{ status: statusById[id] }] : []),
      };
    },
  });
  return { gate, count: () => queried };
}

test('active owner comes from token, not request body', async () => {
  const { gate } = createFakeGate({ [a]: 'active' });
  assert.deepEqual(await gate({ ...request('tokenA'), body: { ownerId: b } }), {
    status: 200,
    ownerId: a,
  });
});

test('invited owner is accepted', async () => {
  const { gate } = createFakeGate({ [b]: 'invited' });
  assert.deepEqual(await gate(request('tokenB')), { status: 200, ownerId: b });
});

test('revoked and absent memberships fail closed', async () => {
  const { gate } = createFakeGate({ [a]: 'revoked' });
  assert.equal((await gate(request('tokenA'))).status, 403);
  assert.equal((await gate(request('tokenB'))).status, 403);
});

test('missing bearer does not call upstream', async () => {
  const { gate, count } = createFakeGate({ [a]: 'active' });
  assert.equal((await gate({ headers: {} })).status, 401);
  assert.equal(count(), 0);
});

test('bad bearer fails', async () => {
  const { gate } = createFakeGate({ [a]: 'active' });
  assert.equal((await gate(request('bad'))).status, 401);
});

test('upstream failure fails closed', async () => {
  const gate = createPushGate({
    url: 'https://staging.supabase.co',
    publishableKey: 'public',
    fetchImpl: async () => { throw new Error('offline'); },
  });
  assert.equal((await gate(request('tokenA'))).status, 401);
});
