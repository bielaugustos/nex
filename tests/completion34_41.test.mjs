import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPersistedJobs34_41,
  finalizeOwnWithdrawals34_41,
} from '../src/lib/withdrawalUi34_41.mjs';
import {
  prepareWithdrawal34_33,
  markRemoteWithdrawn34_33,
  listWithdrawals34_33,
} from '../src/lib/withdrawalRecovery34_33.mjs';

const A = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const B = '1a203e20-c98e-4312-81e6-7e2c44444555';
const L = '82c7b323-aeab-4874-8afb-22f1e4808fe2';
const P = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const store = () => {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
};
function client(owner = A, visibility = 'archived', missing = false) {
  const query = {
    maybeSingle: async () => ({
      data: missing ? null : { id: P, owner_id: A, visibility },
      error: null,
    }),
  };
  query.eq = () => query;
  return {
    auth: { getUser: async () => ({ data: { user: { id: owner } }, error: null }) },
    from: () => ({ select: () => query }),
  };
}
function setup(rows = []) {
  const storage = store();
  storage.setItem(`nexo:account:${A}:nexo_jobs`, JSON.stringify(rows));
  prepareWithdrawal34_33(storage, { ownerId: A, localId: L, postId: P });
  markRemoteWithdrawn34_33(storage, {
    ownerId: A,
    localId: L,
    postId: P,
    remotePost: { id: P, owner_id: A, visibility: 'archived' },
  });
  return storage;
}
const finish = (storage, options = {}) => finalizeOwnWithdrawals34_41({
  storage,
  supabase: client(options.owner || A, options.visibility || 'archived', options.missing),
  ownerId: A,
  ...options,
});

test('clears journal only if remote archived and local persisted job absent', async () => {
  const storage = setup();
  const result = await finish(storage);
  assert.equal(result.completed, 1);
  assert.equal(listWithdrawals34_33(storage, A).length, 0);
});

test('preserves journal if persisted job still exists', async () => {
  const storage = setup([{ id: L }]);
  const result = await finish(storage);
  assert.equal(result.completed, 0);
  assert.equal(listWithdrawals34_33(storage, A).length, 1);
});

test('rejects missing persisted storage', async () => {
  const storage = setup();
  storage.removeItem(`nexo:account:${A}:nexo_jobs`);
  const result = await finish(storage);
  assert.equal(result.pending, 1);
  assert.equal(listWithdrawals34_33(storage, A).length, 1);
});

test('rejects another account', async () => {
  const storage = setup();
  await assert.rejects(finish(storage, { owner: B }), /Sessão/);
});

test('remote still public does not clear', async () => {
  const storage = setup();
  const result = await finish(storage, { visibility: 'published' });
  assert.equal(result.pending, 1);
});

test('persisted reader does not fallback to unscoped guest jobs', () => {
  const storage = store();
  storage.setItem('nexo_jobs', '[]');
  assert.throws(() => readPersistedJobs34_41(storage, A), /indisponível/);
});
