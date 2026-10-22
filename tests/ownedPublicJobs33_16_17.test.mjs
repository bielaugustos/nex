import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDraft33_16,
  listMine33_17,
  publishApproved33_17,
  validatePost33_16,
} from '../src/lib/ownedPublicJobs33_16_17.mjs';

const owner = 'f8d6ec34-7cc2-4fb2-8b67-5472c10bf7c5';
const postId = '14b907d0-5c8f-4c52-83cd-17a21379c943';
const form = {
  title: 'Designer junior',
  company_name: 'Empresa Exemplo',
  description: 'Vaga para pessoas em início de carreira',
  application_url: 'https://example.org/job',
};

test('validation rejects empty text and HTTP URLs', () => {
  assert.equal(validatePost33_16(form).valid, true);
  assert.equal(validatePost33_16({ ...form, application_url: 'http://example.org' }).valid, false);
  assert.equal(validatePost33_16({ ...form, title: 'x' }).valid, false);
});

test('draft forces identity, state and pending moderation', async () => {
  let payload;
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: owner } } }) },
    from: () => ({
      insert(value) {
        payload = value;
        return { select: () => ({ single: async () => ({ data: { ...value, id: postId }, error: null }) }) };
      },
    }),
  };
  await createDraft33_16(client, form);
  assert.equal(payload.owner_id, owner);
  assert.equal(payload.visibility, 'draft');
  assert.equal(payload.moderation_status, 'pending');
});

test('does not write without a session', async () => {
  const client = {
    auth: { getUser: async () => ({ data: { user: null } }) },
    from: () => { throw new Error('should not write'); },
  };
  await assert.rejects(createDraft33_16(client, form));
});

test('listing filters by owner and caps results', async () => {
  const sequence = [];
  const query = {
    select: () => { sequence.push('select'); return query; },
    eq: (key, value) => { sequence.push([key, value]); return query; },
    order: () => query,
    limit: async () => ({ data: [{ owner_id: owner }], error: null }),
  };
  await listMine33_17({
    auth: { getUser: async () => ({ data: { user: { id: owner } } }) },
    from: () => query,
  });
  assert.deepEqual(sequence[1], ['owner_id', owner]);
});

test('publishing requires moderator approval and ownership', async () => {
  const filters = [];
  const query = {
    update: () => query,
    eq: (key, value) => { filters.push([key, value]); return query; },
    select: () => query,
    maybeSingle: async () => ({ data: { id: postId, owner_id: owner }, error: null }),
  };
  await publishApproved33_17({
    auth: { getUser: async () => ({ data: { user: { id: owner } } }) },
    from: () => query,
  }, postId);
  assert.ok(filters.some(([key, value]) => key === 'moderation_status' && value === 'approved'));
  assert.ok(filters.some(([key, value]) => key === 'owner_id' && value === owner));
});
