import test from 'node:test';
import assert from 'node:assert/strict';
import { saveJob34_55 } from '../src/lib/jobSave34_55.mjs';

const edit = (job, values) => ({ ...job, ...values });
const base = { id: 'a', title: 'Original' };

test('private edits do not call remote', async () => {
  const result = await saveJob34_55({
    original: base,
    values: { title: 'Nova' },
    edit,
    publish: () => { throw new Error('called'); },
  });
  assert.equal(result.job.title, 'Nova');
  assert.equal(result.remote, false);
});

test('public edit only succeeds with same remote ID', async () => {
  const old = { ...base, publicPostId: 'p' };
  const result = await saveJob34_55({
    original: old,
    values: { title: 'Novo' },
    edit,
    publish: async () => ({ id: 'p', visibility: 'published', moderationStatus: 'approved' }),
  });
  assert.equal(result.job.title, 'Novo');
  assert.equal(result.job.communityVisible, true);
});

test('edit sent to moderation does not claim publication', async () => {
  const old = { ...base, publicPostId: 'p' };
  const result = await saveJob34_55({
    original: old,
    values: { title: 'Novo' },
    edit,
    publish: async () => ({ id: 'p', visibility: 'draft', moderationStatus: 'pending' }),
  });
  assert.equal(result.job.communityVisible, false);
  assert.equal(result.job.communityPublishState, 'pending');
});

test('remote failure rejects instead of local success', async () => {
  const old = { ...base, publicPostId: 'p' };
  await assert.rejects(saveJob34_55({
    original: old,
    values: { title: 'Novo' },
    edit,
    publish: async () => { throw new Error('offline'); },
  }), /offline/);
  assert.equal(old.title, 'Original');
});

test('wrong remote identity is rejected', async () => {
  const old = { ...base, publicPostId: 'p' };
  await assert.rejects(saveJob34_55({
    original: old,
    values: { title: 'Novo' },
    edit,
    publish: async () => ({ id: 'other', visibility: 'published' }),
  }), /original/);
});

test('cannot overwrite publication identity', async () => {
  const old = { ...base, publicPostId: 'p' };
  await assert.rejects(saveJob34_55({
    original: old,
    values: { publicPostId: 'other' },
    edit,
    publish: async () => null,
  }), /Identidade/);
});
