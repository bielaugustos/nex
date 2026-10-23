import test from 'node:test';
import assert from 'node:assert/strict';
import {
  reviewOwnJobSync34_61,
  summarizeOwnJobSync34_61,
} from '../src/lib/jobSyncReview34_61.mjs';

const id = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const post = '91e3891c-4638-41f6-8567-7e880dcdb8c8';

function storage(value = '[]') {
  return {
    getItem: (key) => (key === `nexo:account:${id}:nexo_jobs` ? value : null),
  };
}

function api({ uid = id, rows = [], error = null } = {}) {
  const query = { limit: async () => ({ data: rows, error }) };
  query.eq = () => query;
  return {
    auth: {
      getUser: async () => ({ data: { user: { id: uid } }, error: null }),
    },
    from: () => ({ select: () => query }),
  };
}

test('read-only inspection does not mutate jobs', async () => {
  const jobs = JSON.stringify([{ id: 'local', publicPostId: post, communityVisible: true }]);
  const result = await reviewOwnJobSync34_61({
    supabase: api({
      rows: [{ id: post, owner_id: id, visibility: 'published', moderation_status: 'approved' }],
    }),
    storage: storage(jobs),
  });
  assert.equal(result.total, 0);
  assert.equal(result.status, 'reviewed');
});

test('missing storage is blocked rather than empty', async () => {
  const result = await reviewOwnJobSync34_61({ supabase: api(), storage: storage(null) });
  assert.equal(result.status, 'blocked');
});

test('remote row not visible yields review, not automatic deletion', async () => {
  const result = await reviewOwnJobSync34_61({
    supabase: api(),
    storage: storage(JSON.stringify([{ id: 'local', publicPostId: post, communityVisible: true }])),
  });
  assert.equal(result.total, 1);
  assert.match(summarizeOwnJobSync34_61(result), /nada foi alterado/);
});

test('server failure is not interpreted as empty', async () => {
  await assert.rejects(
    reviewOwnJobSync34_61({ supabase: api({ error: { message: 'offline' } }), storage: storage() }),
    /Não foi possível/,
  );
});

test('requires valid auth', async () => {
  await assert.rejects(
    reviewOwnJobSync34_61({ supabase: api({ uid: null }), storage: storage() }),
    /Autenticação/,
  );
});

test('rejects invalid limits', async () => {
  await assert.rejects(
    reviewOwnJobSync34_61({ supabase: api(), storage: storage(), limit: 501 }),
    /Limite/,
  );
});

test('partial result explicitly flagged', async () => {
  const result = await reviewOwnJobSync34_61({
    supabase: api({ rows: [{ id: post, owner_id: id, visibility: 'published' }] }),
    storage: storage(),
    limit: 1,
  });
  assert.equal(result.mayBePartial, true);
});
