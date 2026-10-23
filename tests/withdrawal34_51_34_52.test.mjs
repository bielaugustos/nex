import test from 'node:test';
import assert from 'node:assert/strict';
import { withdrawJobBeforeDelete34_51 } from '../src/lib/jobWithdrawalService34_51.mjs';

const owner = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const local = '3ddc30ad-177f-48a6-8567-7e880dcdb8c8';
const post = '47e3191c-4638-41f6-8567-7e880dcdb8c8';
const job = { id: local, publicPostId: post };

function storage() {
  const rows = new Map();
  return {
    getItem: (key) => rows.get(key) ?? null,
    setItem: (key, value) => rows.set(key, value),
    snapshot: () => [...rows.values()],
  };
}
function client(identity = () => owner) {
  return {
    auth: {
      getUser: async () => ({ data: { user: { id: identity() } }, error: null }),
    },
  };
}
const remote = async (_client, { postId, confirmed }) => {
  assert.equal(confirmed, true);
  return { post: { id: postId, owner_id: owner, visibility: 'archived' } };
};

test('confirma arquivamento antes de permitir exclusão local', async () => {
  const store = storage();
  const result = await withdrawJobBeforeDelete34_51({
    supabase: client(),
    storage: store,
    job,
    withdrawRemote: remote,
  });
  assert.equal(result.remoteConfirmed, true);
  assert.match(store.snapshot().join(''), /remote_confirmed/);
});

test('não chama API se não houver vínculo', async () => {
  let calls = 0;
  await assert.rejects(withdrawJobBeforeDelete34_51({
    supabase: client(),
    storage: storage(),
    job: { id: local },
    withdrawRemote: async () => { calls += 1; },
  }));
  assert.equal(calls, 0);
});

test('nega sessão sem usuário', async () => {
  await assert.rejects(withdrawJobBeforeDelete34_51({
    supabase: client(() => null),
    storage: storage(),
    job,
    withdrawRemote: remote,
  }), /Sessão/);
});

test('troca de conta durante envio preserva diário sem confirmação', async () => {
  let calls = 0;
  const store = storage();
  const supabase = client(() => (++calls <= 2 ? owner : 'e4ac02af-76f1-4641-a5b4-2fd7e8000001'));
  await assert.rejects(withdrawJobBeforeDelete34_51({
    supabase,
    storage: store,
    job,
    withdrawRemote: remote,
  }), /Sessão/);
  assert.match(store.snapshot().join(''), /prepared/);
});

test('resposta remota inválida não confirma', async () => {
  const store = storage();
  await assert.rejects(withdrawJobBeforeDelete34_51({
    supabase: client(),
    storage: store,
    job,
    withdrawRemote: async () => ({ post: { id: post, owner_id: owner, visibility: 'published' } }),
  }), /confirmou/);
  assert.match(store.snapshot().join(''), /prepared/);
});

test('não reenvia após journal prepared', async () => {
  const store = storage();
  let calls = 0;
  const run = () => withdrawJobBeforeDelete34_51({
    supabase: client(),
    storage: store,
    job,
    withdrawRemote: async () => {
      calls += 1;
      throw new Error('rede');
    },
  });
  await assert.rejects(run());
  await assert.rejects(run(), /anterior/);
  assert.equal(calls, 1);
});
