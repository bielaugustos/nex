import test from 'node:test';
import assert from 'node:assert/strict';
import {
  prepareWithdrawal34_33,
  markRemoteWithdrawn34_33,
  listWithdrawals34_33,
} from '../src/lib/withdrawalRecovery34_33.mjs';
import {
  reviewOwnWithdrawals34_37,
  summarizeWithdrawals34_37,
} from '../src/lib/withdrawalReview34_37.mjs';

const owner = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const other = 'bb46c36e-9c36-4265-a166-68cb3dd1bf28';
const localId = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const postId = '246772d5-435b-48bc-9f6f-7d5992396722';
const storage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};
const client = (userId, post) => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  from: () => ({
    select: () => ({
      eq: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: post, error: null }),
        }),
      }),
    }),
  }),
});

test('sem pendência retorna lista vazia', async () => {
  assert.deepEqual(
    await reviewOwnWithdrawals34_37({ storage: storage(), ownerId: owner, supabase: client(owner) }),
    [],
  );
});

test('recusa identidade diferente', async () => {
  await assert.rejects(
    reviewOwnWithdrawals34_37({ storage: storage(), ownerId: owner, supabase: client(other) }),
    /Sessão alterada/,
  );
});

test('confirmação remota nunca apaga a vaga', async () => {
  const store = storage();
  prepareWithdrawal34_33(store, { ownerId: owner, localId, postId });
  markRemoteWithdrawn34_33(store, {
    ownerId: owner,
    localId,
    postId,
    remotePost: { id: postId, owner_id: owner, visibility: 'archived' },
  });
  const result = await reviewOwnWithdrawals34_37({
    storage: store,
    ownerId: owner,
    supabase: client(owner),
  });
  assert.equal(result[0].action, 'manual_local_check');
  assert.equal(listWithdrawals34_33(store, owner).length, 1);
});

test('retirada preparada com remoto arquivado exige conferência manual', async () => {
  const store = storage();
  prepareWithdrawal34_33(store, { ownerId: owner, localId, postId });
  const result = await reviewOwnWithdrawals34_37({
    storage: store,
    ownerId: owner,
    supabase: client(owner, { id: postId, owner_id: owner, visibility: 'archived' }),
  });
  assert.equal(result[0].action, 'verify_remote_then_local');
  assert.equal(listWithdrawals34_33(store, owner)[0].phase, 'prepared');
});

test('registro remoto invisível nunca implica remoção segura', async () => {
  const store = storage();
  prepareWithdrawal34_33(store, { ownerId: owner, localId, postId });
  const result = await reviewOwnWithdrawals34_37({
    storage: store,
    ownerId: owner,
    supabase: client(owner, null),
  });
  assert.equal(result[0].action, 'manual_review');
});

test('resumo separa revisão manual', () => {
  assert.deepEqual(
    summarizeWithdrawals34_37([
      { action: 'manual_local_check' },
      { action: 'manual_review' },
    ]),
    { total: 2, archived: 1, manual: 1 },
  );
});
