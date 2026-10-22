import test from 'node:test';
import assert from 'node:assert/strict';
import {
  previewOwnReconciliation34_27,
  confirmLocalReconciliation34_27,
  withdrawOwnedPost34_27,
  preservePrivateApplication34_27,
} from '../src/lib/communityManagement34_27.mjs';
import {
  publicFeed34_28,
  candidateSnapshot34_28,
  acceptanceMatrix34_28,
} from '../src/lib/communityAcceptance34_28.mjs';

const A = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const B = '16e3891c-4638-41f6-8567-7e880dcdb8c8';
const L = '26e3891c-4638-41d1-98e9-2c811a935e5e';
const P = '36e3891c-4638-41f6-8567-7e880dcdb8c8';

function mock({
  user = A,
  post = {
    id: P,
    owner_id: A,
    local_record_id: L,
    visibility: 'published',
    moderation_status: 'approved',
    published_at: '2026-10-22T12:00:00Z',
  },
} = {}) {
  let writes = 0;
  let current = user;
  const chain = {
    select() { return this; },
    eq() { return this; },
    limit() { return Promise.resolve({ data: [post], error: null }); },
    maybeSingle() { return Promise.resolve({ data: post.owner_id === current ? post : null, error: null }); },
    update(value) {
      writes += 1;
      post = { ...post, ...value };
      return this;
    },
  };
  return {
    client: {
      auth: { getUser: async () => ({ data: { user: { id: current } }, error: null }) },
      from() { return chain; },
    },
    switchUser: (id) => { current = id; },
    writes: () => writes,
    post: () => post,
  };
}

test('preview verified link never writes', async () => {
  const m = mock();
  const result = await previewOwnReconciliation34_27(m.client, [{ id: L }]);
  assert.equal(result.links.length, 1);
  assert.equal(m.writes(), 0);
});

test('confirmation persists only verified local link', async () => {
  const m = mock();
  let saved;
  await confirmLocalReconciliation34_27(
    m.client,
    [{ id: L }],
    { localId: L, publicPostId: P },
    async (jobs) => { saved = jobs; },
  );
  assert.equal(saved[0].publicPostId, P);
  assert.equal(m.writes(), 0);
});

test('cannot reconcile another account', async () => {
  const m = mock({ user: B });
  await assert.rejects(() => confirmLocalReconciliation34_27(
    m.client,
    [{ id: L }],
    { localId: L, publicPostId: P },
    () => {},
  ));
  assert.equal(m.writes(), 0);
});

test('withdraw requires confirmation', async () => {
  const m = mock();
  await assert.rejects(() => withdrawOwnedPost34_27(m.client, { postId: P, confirmed: false }));
  assert.equal(m.writes(), 0);
});

test('withdraw owner archives and checks response', async () => {
  const m = mock();
  const result = await withdrawOwnedPost34_27(m.client, { postId: P, confirmed: true });
  assert.equal(result.post.visibility, 'archived');
  assert.equal(m.writes(), 1);
});

test('foreign owner cannot withdraw', async () => {
  const m = mock({ user: B });
  await assert.rejects(() => withdrawOwnedPost34_27(m.client, { postId: P, confirmed: true }));
  assert.equal(m.writes(), 0);
});

test('private tracking survives remote withdrawal', () => {
  const tracked = { status: 'entrevista', notes: 'privado', applicationUrl: 'https://example.com' };
  const result = preservePrivateApplication34_27(tracked, null);
  assert.equal(result.notes, 'privado');
  assert.equal(result.status, 'entrevista');
  assert.equal(result.applicationUrl, null);
});

test('public feed shows only approved published', () => {
  assert.equal(publicFeed34_28([
    { visibility: 'published', moderation_status: 'approved', published_at: 'now' },
    { visibility: 'draft', moderation_status: 'pending', published_at: null },
  ]).length, 1);
});

test('candidate history preserves private notes', () => {
  assert.equal(candidateSnapshot34_28({ notes: 'segredo', status: 'triagem' }, null).notes, 'segredo');
});

test('acceptance scenarios explicit', () => assert.equal(acceptanceMatrix34_28().length, 8));
