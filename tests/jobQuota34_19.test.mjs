import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPublicationError34_19,
  fetchPublicationQuota34_19,
  normalizeQuota34_19,
  submitOnce34_19,
} from '../src/lib/jobQuota34_19.mjs';

test('identifies the daily limit only for the matching check error', () => {
  assert.equal(
    classifyPublicationError34_19({ code: '23514', message: 'Daily submission limit reached' }).kind,
    'daily_limit',
  );
  assert.equal(
    classifyPublicationError34_19({ code: '23514', message: 'visibility_check' }).kind,
    'unknown',
  );
});

test('keeps rejected posts distinct', () => {
  assert.equal(
    classifyPublicationError34_19({
      code: '23514',
      message: 'Rejected post must be edited and reviewed',
    }).kind,
    'rejected',
  );
});

test('normalizes quota safely', () => {
  assert.deepEqual(
    normalizeQuota34_19({
      used_24h: 5,
      daily_limit: 5,
      next_available_at: '2026-10-23T06:59:53Z',
    }),
    {
      used: 5,
      limit: 5,
      remaining: 0,
      nextAt: '2026-10-23T06:59:53.000Z',
    },
  );
  assert.equal(normalizeQuota34_19({ used_24h: 'abc', daily_limit: 5 }), null);
});

test('parallel calls for one local job share one submission', async () => {
  let calls = 0;
  const client = {};
  const operation = async () => {
    calls += 1;
    await Promise.resolve();
    return 'ok';
  };
  const [first, second] = await Promise.all([
    submitOnce34_19(client, 'local1', operation),
    submitOnce34_19(client, 'local1', operation),
  ]);
  assert.equal(first, 'ok');
  assert.equal(second, 'ok');
  assert.equal(calls, 1);
});

test('failed requests can retry', async () => {
  const client = {};
  await assert.rejects(submitOnce34_19(client, 'job', () => Promise.reject(new Error('fail'))));
  assert.equal(await submitOnce34_19(client, 'job', () => Promise.resolve(5)), 5);
});

test('quota RPC requires a verified session', async () => {
  await assert.rejects(fetchPublicationQuota34_19({
    auth: { getUser: async () => ({ data: { user: null } }) },
  }));
});

test('quota RPC reads data for a signed-in user', async () => {
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'x' } } }) },
    rpc: async (name) => {
      assert.equal(name, 'nexo_job_quota_34_19');
      return { data: { used_24h: 2, daily_limit: 5, next_available_at: null } };
    },
  };
  assert.equal((await fetchPublicationQuota34_19(client)).remaining, 3);
});
