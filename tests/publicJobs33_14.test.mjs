import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchApprovedPublicJobs33_14,
  mapPublicPost33_14,
} from '../src/lib/publicJobs33_14.mjs';

const id = '550e8400-e29b-41d4-a716-446655440000';
const approved = {
  id,
  title: 'Cargo',
  company_name: 'Empresa',
  visibility: 'published',
  moderation_status: 'approved',
  application_url: 'https://example.com/apply',
};

test('maps public UUID explicitly for reporting', () => {
  const row = mapPublicPost33_14(approved);
  assert.equal(row.publicPostId, id);
  assert.equal(row.id, `public:${id}`);
});

test('never maps draft or unapproved ads', () => {
  assert.equal(mapPublicPost33_14({ ...approved, visibility: 'draft' }), null);
  assert.equal(mapPublicPost33_14({ ...approved, moderation_status: 'pending' }), null);
});

test('rejects malformed IDs and unsafe URLs', () => {
  assert.equal(mapPublicPost33_14({ ...approved, id: 'local-123' }), null);
  assert.equal(
    mapPublicPost33_14({ ...approved, application_url: 'javascript:alert(1)' }).applicationUrl,
    null,
  );
});

test('fetch uses server filters and pagination cap', async () => {
  const calls = [];
  const api = {
    from(table) { calls.push(['from', table]); return this; },
    select(value) { calls.push(['select', value]); return this; },
    eq(key, value) { calls.push(['eq', key, value]); return this; },
    order(key, value) { calls.push(['order', key, value]); return this; },
    async limit(value) {
      calls.push(['limit', value]);
      return { data: [approved, { ...approved, visibility: 'draft' }], error: null };
    },
  };
  const rows = await fetchApprovedPublicJobs33_14(api, { limit: 900 });
  assert.equal(rows.length, 1);
  assert.deepEqual(calls.filter((entry) => entry[0] === 'eq'), [
    ['eq', 'visibility', 'published'],
    ['eq', 'moderation_status', 'approved'],
  ]);
  assert.deepEqual(calls.at(-1), ['limit', 50]);
});

test('does not surface backend error details', async () => {
  const api = {
    from() { return this; },
    select() { return this; },
    eq() { return this; },
    order() { return this; },
    async limit() { return { error: { message: 'secret internal error' } }; },
  };
  await assert.rejects(fetchApprovedPublicJobs33_14(api), /Não foi possível/);
});
