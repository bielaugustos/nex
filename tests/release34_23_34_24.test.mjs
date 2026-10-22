import test from 'node:test';
import assert from 'node:assert/strict';
import {
  planLegacyLinks34_23,
  inspectOwnLegacyPosts34_23,
} from '../src/lib/reconcileLegacy34_23.mjs';
import { acceptedCommunityView34_24 } from '../src/lib/communityAcceptance34_24.mjs';

const owner = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const other = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const localId = '7c2a2ab1-daf4-41d1-98e9-2c811a935e5e';
const postId = '1f38a433-9c90-4654-bef2-67d374bd38b8';
const local = {
  id: localId,
  source: 'manual',
  publicPostId: postId,
  title: 'local',
  myStatus: 'entrevista',
};
const publicPost = {
  id: postId,
  publicPostId: postId,
  owner_id: owner,
  local_record_id: localId,
  title: 'atualizado',
  visibility: 'published',
  moderation_status: 'approved',
  source: 'community',
  publicReadOnly: true,
};

test('explicit local-to-remote link is recognized without writes', () => {
  const result = planLegacyLinks34_23([local], [publicPost], owner);
  assert.equal(result.links.length, 1);
  assert.equal(result.writesPerformed, 0);
  assert.equal(result.links[0].needsBackfill, false);
});

test('legacy post with explicit reference is suggested for manual backfill', () => {
  const result = planLegacyLinks34_23([local], [{ ...publicPost, local_record_id: null }], owner);
  assert.equal(result.links[0].needsBackfill, true);
});

test('unknown title match never links automatically', () => {
  const result = planLegacyLinks34_23(
    [{ id: localId, title: 'same' }],
    [{ ...publicPost, title: 'same', local_record_id: null }],
    owner,
  );
  assert.equal(result.links.length, 0);
  assert.equal(result.unmatchedLocal.length, 1);
});

test('foreign owners cannot be matched', () => {
  const result = planLegacyLinks34_23([local], [{ ...publicPost, owner_id: other }], owner);
  assert.equal(result.links.length, 0);
});

test('conflicting references are flagged', () => {
  const result = planLegacyLinks34_23([local], [
    { ...publicPost, id: postId, local_record_id: null },
    { ...publicPost, id: other, local_record_id: localId },
  ], owner);
  assert.equal(result.ambiguous.length, 1);
});

test('anonymous visitor sees approved posts in both public filters', () => {
  for (const source of ['Todas', 'Vagas da comunidade']) {
    assert.equal(acceptedCommunityView34_24([], [publicPost], source).length, 1);
  }
});

test('pending and archived posts are not visible to visitors', () => {
  const result = acceptedCommunityView34_24(
    [],
    [{ ...publicPost, visibility: 'draft', moderation_status: 'pending' }],
    'Todas',
  );
  assert.equal(result.length, 0);
});

test('owner sees one card with local tracking and latest public content', () => {
  const result = acceptedCommunityView34_24([local], [publicPost], 'Todas');
  assert.equal(result.length, 1);
  assert.equal(result[0].myStatus, 'entrevista');
  assert.equal(result[0].title, 'atualizado');
});

test('owner sees original private entry in Minhas vagas', () => {
  assert.equal(acceptedCommunityView34_24([local], [publicPost], 'Minhas vagas').length, 1);
});

test('auth change during read aborts', async () => {
  let count = 0;
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: ++count === 1 ? owner : other } } }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          limit: async () => ({ data: [publicPost], error: null }),
        }),
      }),
    }),
  };
  await assert.rejects(
    () => inspectOwnLegacyPosts34_23(client, [local]),
    /conta mudou/,
  );
});
