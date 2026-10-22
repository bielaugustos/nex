import test from 'node:test';
import assert from 'node:assert/strict';
import {
  withdrawWithJournal34_35,
  reviewWithdrawals34_36,
} from '../src/lib/withdrawalIntegration34_35.mjs';
import {
  listWithdrawals34_33,
  prepareWithdrawal34_33,
} from '../src/lib/withdrawalRecovery34_33.mjs';

const owner = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const other = '76e3891c-4638-41f6-8567-7e880dcdb8c8';
const localId = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const postId = '8ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const store = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};
const args = (storage, withdrawRemote) => ({
  storage,
  ownerId: owner,
  localId,
  postId,
  withdrawRemote,
});

test('records prepared before remote call and confirms only verified result', async () => {
  const storage = store();
  await withdrawWithJournal34_35(args(storage, async () => {
    assert.equal(listWithdrawals34_33(storage, owner)[0].phase, 'prepared');
    return { post: { id: postId, owner_id: owner, visibility: 'archived' } };
  }));
  assert.equal(listWithdrawals34_33(storage, owner)[0].phase, 'remote_confirmed');
});

test('network interruption keeps intent and prevents blind replay', async () => {
  const storage = store();
  await assert.rejects(withdrawWithJournal34_35(args(storage, async () => {
    throw new Error('offline');
  })));
  assert.equal(listWithdrawals34_33(storage, owner)[0].phase, 'prepared');
  let called = 0;
  await assert.rejects(withdrawWithJournal34_35(args(storage, async () => {
    called += 1;
  })));
  assert.equal(called, 0);
});

test('denies remote confirmation if owner differs', async () => {
  const storage = store();
  await assert.rejects(withdrawWithJournal34_35(args(storage, async () => ({
    id: postId,
    owner_id: other,
    visibility: 'archived',
  }))));
  assert.equal(listWithdrawals34_33(storage, owner)[0].phase, 'prepared');
});

test('owner journal is isolated from another account', () => {
  const storage = store();
  prepareWithdrawal34_33(storage, { ownerId: owner, localId, postId });
  assert.deepEqual(listWithdrawals34_33(storage, other), []);
});

test('existing remote confirmation is not sent twice', async () => {
  const storage = store();
  await withdrawWithJournal34_35(args(storage, async () => ({
    id: postId,
    owner_id: owner,
    visibility: 'archived',
  })));
  let called = 0;
  const result = await withdrawWithJournal34_35(args(storage, async () => {
    called += 1;
  }));
  assert.equal(result.alreadyArchived, true);
  assert.equal(called, 0);
});

test('inspection never writes remotely and uncertain missing rows need review', async () => {
  const storage = store();
  prepareWithdrawal34_33(storage, { ownerId: owner, localId, postId });
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: owner } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null }),
          }),
        }),
      }),
    }),
  };
  const rows = await reviewWithdrawals34_36({ storage, ownerId: owner, supabase: client });
  assert.equal(rows[0].next, 'manual_review');
  assert.equal(listWithdrawals34_33(storage, owner)[0].phase, 'prepared');
});

test('identity mismatch fails closed during review', async () => {
  const storage = store();
  prepareWithdrawal34_33(storage, { ownerId: owner, localId, postId });
  const rows = await reviewWithdrawals34_36({
    storage,
    ownerId: owner,
    supabase: {
      auth: { getUser: async () => ({ data: { user: { id: other } } }) },
      from: () => { throw new Error('unreachable'); },
    },
  });
  assert.equal(rows[0].next, 'manual_review');
});

test('requires confirmed result rather than successful HTTP alone', async () => {
  const storage = store();
  await assert.rejects(withdrawWithJournal34_35(args(storage, async () => ({ post: null }))));
  assert.equal(listWithdrawals34_33(storage, owner)[0].phase, 'prepared');
});
