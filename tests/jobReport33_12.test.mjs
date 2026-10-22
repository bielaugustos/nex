import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allowedReportReason33_12,
  publicPostId33_12,
  submitJobReport33_12,
} from '../src/lib/jobReport33_12.mjs';

const id = '123e4567-e89b-42d3-a456-426614174000';

test('does not confuse local ID with public post ID', () => {
  assert.equal(publicPostId33_12({ id, source: 'community' }), null);
  assert.equal(publicPostId33_12({ publicPostId: id }), id);
});

test('rejects invalid identifiers and reasons', async () => {
  assert.equal(publicPostId33_12({ publicPostId: 'abc' }), null);
  assert.equal(allowedReportReason33_12('hack'), false);
  await assert.rejects(() => submitJobReport33_12({}, id, 'hack'));
});

test('requires authentication before RPC', async () => {
  let calls = 0;
  await assert.rejects(() => submitJobReport33_12({
    auth: { getUser: async () => ({ data: { user: null } }) },
    rpc: async () => { calls += 1; },
  }, id, 'spam'));
  assert.equal(calls, 0);
});

test('sends the expected RPC parameters', async () => {
  let params;
  assert.equal(await submitJobReport33_12({
    auth: { getUser: async () => ({ data: { user: { id } } }) },
    rpc: async (name, args) => {
      params = [name, args];
      return { data: true };
    },
  }, id, 'unsafe_link'), true);
  assert.deepEqual(params, [
    'nexo_report_job_33_11',
    { p_post_id: id, p_reason: 'unsafe_link' },
  ]);
});

test('does not confirm failed or unavailable reports', async () => {
  const client = {
    auth: { getUser: async () => ({ data: { user: { id } } }) },
    rpc: async () => ({ data: false }),
  };
  await assert.rejects(() => submitJobReport33_12(client, id, 'spam'));
});
