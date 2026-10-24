import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reconcileOwnedJob34_49 } from '../src/lib/jobReconciliationService34_49.mjs';

const owner = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const localId = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const postId = '0d7b644c-9d91-4a90-9c0b-b1f7b8acb887';
const local = [{ id: localId, title: 'Teste' }];

function client(rows = [{ id: postId, owner_id: owner, local_record_id: localId }]) {
  return {
    auth: { getUser: async () => ({ data: { user: { id: owner } }, error: null }) },
    from: () => ({
      select: () => ({
        eq: () => ({ limit: async () => ({ data: rows, error: null }) }),
      }),
    }),
  };
}

test('existing link does not query remotely', async () => {
  const result = await reconcileOwnedJob34_49(null, local[0], { ...local[0], publicPostId: postId });
  assert.equal(result.status, 'already_linked');
});

test('no proved identity means no writes', async () => {
  let persisted = false;
  const result = await reconcileOwnedJob34_49(
    client([]),
    local,
    local[0],
    { confirm: () => true, persist: () => { persisted = true; } },
  );
  assert.equal(result.status, 'unverified');
  assert.equal(persisted, false);
});

test('cancel confirmation prevents saving', async () => {
  let persisted = false;
  const result = await reconcileOwnedJob34_49(
    client(),
    local,
    local[0],
    { confirm: () => false, persist: () => { persisted = true; } },
  );
  assert.equal(result.status, 'cancelled');
  assert.equal(persisted, false);
});

test('verified link is stored without creating a post', async () => {
  let updated;
  const result = await reconcileOwnedJob34_49(
    client(),
    local,
    local[0],
    { confirm: () => true, persist: (jobs) => { updated = jobs; } },
  );
  assert.equal(result.status, 'linked');
  assert.equal(updated[0].publicPostId, postId);
});

test('wrong owner cannot link', async () => {
  let persisted = false;
  const result = await reconcileOwnedJob34_49(
    client([{ id: postId, owner_id: '0d7b644c-9d91-4a90-9c0b-b1f7b8acb887', local_record_id: localId }]),
    local,
    local[0],
    { confirm: () => true, persist: () => { persisted = true; } },
  );
  assert.equal(result.status, 'unverified');
  assert.equal(persisted, false);
});

test('account change before local persistence is blocked', async () => {
  let calls = 0;
  let persisted = false;
  const remote = client();
  remote.auth.getUser = async () => ({
    data: { user: { id: ++calls >= 3 ? postId : owner } },
    error: null,
  });
  await assert.rejects(
    reconcileOwnedJob34_49(remote, local, local[0], {
      confirm: () => true,
      persist: () => { persisted = true; },
    }),
    /A conta mudou/,
  );
  assert.equal(persisted, false);
});

test('operation requires explicit confirm and persist functions', async () => {
  await assert.rejects(reconcileOwnedJob34_49(client(), local, local[0]), /obrigatórias/);
});

test('installer targets only existing behavior, not cards or styles', () => {
  const source = readFileSync(new URL('../scripts/installers/active/install-34_49.mjs', import.meta.url), 'utf8');
  assert.match(source, /reconcileLegacyJob34_29/);
  assert.doesNotMatch(source, /jobPortal\.css|innerHTML/);
});
