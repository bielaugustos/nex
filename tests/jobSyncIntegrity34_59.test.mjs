import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inspectJobSync34_59,
  inspectPersistedJobs34_59,
} from '../src/lib/jobSyncIntegrity34_59.mjs';

const userId = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const localId = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const postId = '47e3191c-4638-41f6-8567-7e880dcdb8c8';
const local = {
  id: localId,
  publicPostId: postId,
  communityVisible: true,
  communityPublishState: 'published',
  privateNotes: 'preserve',
};
const remote = {
  id: postId,
  local_record_id: localId,
  visibility: 'published',
  moderation_status: 'approved',
};

test('reports healthy linkage without mutating private data', () => {
  const jobs = [{ ...local }];
  const result = inspectJobSync34_59(jobs, [remote]);
  assert.equal(result.needsReview, false);
  assert.equal(jobs[0].privateNotes, 'preserve');
});

test('detects orphan link without treating RLS invisibility as deletion', () => {
  const result = inspectJobSync34_59([local], []);
  assert.equal(result.issues[0].type, 'remote_not_visible_or_missing');
});

test('detects duplicated local IDs', () => {
  assert.ok(inspectJobSync34_59([local, local], [remote]).issues.some(
    (issue) => issue.type === 'duplicate_or_missing_local_id',
  ));
});

test('detects two locals linked to the same public ID', () => {
  assert.ok(inspectJobSync34_59([local, { ...local, id: 'another' }], [remote]).issues.some(
    (issue) => issue.type === 'duplicate_public_link',
  ));
});

test('detects mismatched public and local state', () => {
  const result = inspectJobSync34_59([local], [{ ...remote, visibility: 'archived' }]);
  assert.ok(result.issues.some((issue) => issue.type === 'archive_state_mismatch'));
});

test('detects moderation mismatch', () => {
  const result = inspectJobSync34_59([local], [{ ...remote, moderation_status: 'pending' }]);
  assert.ok(result.issues.some((issue) => issue.type === 'visibility_mismatch'));
});

test('does not infer missing account storage is an empty list', () => {
  const storage = { getItem: () => null };
  assert.equal(inspectPersistedJobs34_59(storage, userId).status, 'missing');
});

test('blocks corrupted persisted records', () => {
  const storage = { getItem: () => '{oops' };
  assert.equal(inspectPersistedJobs34_59(storage, userId).status, 'corrupt');
});

test('reads account-scoped persisted records', () => {
  const storage = {
    getItem: (key) => (key === `nexo:account:${userId}:nexo_jobs` ? '[]' : null),
  };
  assert.equal(inspectPersistedJobs34_59(storage, userId).jobs.length, 0);
});

test('rejects missing collections', () => {
  assert.throws(() => inspectJobSync34_59(null, []));
});
