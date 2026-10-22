import test from 'node:test';
import assert from 'node:assert/strict';
import {
  prepareWithdrawal34_33,
  markRemoteWithdrawn34_33,
  listWithdrawals34_33,
} from '../src/lib/withdrawalRecovery34_33.mjs';
import { completeVerifiedWithdrawal34_39 } from '../src/lib/withdrawalCompletion34_39.mjs';
import { auditWithdrawalJournal34_40 } from '../src/lib/communityAudit34_40.mjs';

const OWNER = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const OTHER = '16e3891c-4638-41f6-8567-7e880dcdb8c8';
const LOCAL = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const POST = '4ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const storage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};
const client = ({ owner = OWNER, visibility = 'archived', missing = false } = {}) => ({
  auth: { getUser: async () => ({ data: { user: { id: owner } }, error: null }) },
  from: () => ({
    select: () => ({
      eq: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: missing ? null : { id: POST, owner_id: OWNER, visibility },
            error: null,
          }),
        }),
      }),
    }),
  }),
});
const setup = () => {
  const store = storage();
  prepareWithdrawal34_33(store, { ownerId: OWNER, localId: LOCAL, postId: POST });
  markRemoteWithdrawn34_33(store, {
    ownerId: OWNER,
    localId: LOCAL,
    postId: POST,
    remotePost: { id: POST, owner_id: OWNER, visibility: 'archived' },
  });
  return store;
};
const finish = (store, options = {}) => completeVerifiedWithdrawal34_39({
  storage: store,
  supabase: client(options),
  ownerId: OWNER,
  localId: LOCAL,
  readLocalJobs: async () => [],
  ...options,
});

test('completes only after archived and local absent', async () => {
  const store = setup();
  assert.equal((await finish(store)).completed, true);
  assert.equal(listWithdrawals34_33(store, OWNER).length, 0);
});

test('does not complete if local job still exists', async () => {
  const store = setup();
  const result = await finish(store, { readLocalJobs: async () => [{ id: LOCAL }] });
  assert.equal(result.completed, false);
  assert.equal(listWithdrawals34_33(store, OWNER).length, 1);
});

test('does not complete if remote is active', async () => {
  const store = setup();
  await assert.rejects(() => finish(store, { visibility: 'published' }), /Arquivamento remoto/);
  assert.equal(listWithdrawals34_33(store, OWNER).length, 1);
});

test('missing remote row is not proof of deletion', async () => {
  const store = setup();
  await assert.rejects(() => finish(store, { missing: true }), /Arquivamento remoto/);
});

test('identity change blocks completion', async () => {
  const store = setup();
  await assert.rejects(() => finish(store, { owner: OTHER }), /Sessão alterada/);
});

test('unconfirmed journal cannot complete', async () => {
  const store = storage();
  prepareWithdrawal34_33(store, { ownerId: OWNER, localId: LOCAL, postId: POST });
  await assert.rejects(() => finish(store), /Confirmação remota/);
});

test('audit reports phases without releasing', () => {
  const store = setup();
  const result = auditWithdrawalJournal34_40(store, OWNER);
  assert.deepEqual(
    [result.total, result.remoteConfirmed, result.readyForPublicRelease],
    [1, 1, false],
  );
});

test('independent accounts see independent journals', () => {
  const store = setup();
  assert.equal(auditWithdrawalJournal34_40(store, OTHER).total, 0);
});
