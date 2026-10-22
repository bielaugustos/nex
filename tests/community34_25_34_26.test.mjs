import test from 'node:test';
import assert from 'node:assert/strict';
import {
  previewReconcile34_25,
  attachVerifiedLocalLink34_25,
} from '../src/lib/reconcileActions34_25.mjs';
import {
  isPubliclyVisible34_26,
  reconcileTrackedJob34_26,
  decideWithdrawal34_26,
} from '../src/lib/withdrawalSafety34_26.mjs';

const user = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const other = 'd086a54f-a107-4867-8d60-e8f9c07e7f13';
const localId = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const postId = '02c7dcda-9afa-4d02-96da-901dd21fab34';
const local = [{ id: localId, title: 'Opportunity', notes: 'private notes', applicationStatus: 'interview' }];
const post = [{ id: postId, owner_id: user, local_record_id: localId }];

test('34.25 only exact owned links are suggested', () => {
  assert.equal(previewReconcile34_25(local, post, user).links.length, 1);
  assert.equal(previewReconcile34_25(local, [{ ...post[0], owner_id: other }], user).links.length, 0);
});

test('34.25 attaches verified link without mutating original', () => {
  const next = attachVerifiedLocalLink34_25(local, post, user, { localId, publicPostId: postId });
  assert.equal(next[0].publicPostId, postId);
  assert.equal(local[0].publicPostId, undefined);
  assert.equal(next[0].notes, 'private notes');
});

test('34.25 rejects speculative backfill', () => {
  assert.throws(() => attachVerifiedLocalLink34_25(
    local,
    [{ ...post[0], local_record_id: null }],
    user,
    { localId, publicPostId: postId },
  ));
});

test('34.25 rejects cross-account link', () => {
  assert.throws(() => attachVerifiedLocalLink34_25(local, post, other, { localId, publicPostId: postId }));
});

test('34.26 publicly available only approved published listings', () => {
  assert.equal(isPubliclyVisible34_26({
    visibility: 'published',
    moderation_status: 'approved',
    published_at: '2026-10-22',
  }), true);
  assert.equal(isPubliclyVisible34_26({
    visibility: 'draft',
    moderation_status: 'pending',
    published_at: null,
  }), false);
});

test('34.26 withdrawal keeps application status and private notes', () => {
  const result = reconcileTrackedJob34_26(local[0], null);
  assert.equal(result.publicListingUnavailable, true);
  assert.equal(result.applicationStatus, 'interview');
  assert.equal(result.notes, 'private notes');
  assert.equal(result.applicationUrl, null);
});

test('34.26 approved refresh leaves private history unchanged', () => {
  const result = reconcileTrackedJob34_26(local[0], {
    visibility: 'published',
    moderation_status: 'approved',
    published_at: '2026-10-22',
    title: 'Updated',
    company_name: 'Org',
    application_url: 'https://example.com',
  });
  assert.equal(result.publicTitle, 'Updated');
  assert.equal(result.notes, 'private notes');
  assert.equal(result.applicationStatus, 'interview');
});

test('34.26 withdrawal requires verified owner and confirmation', () => {
  assert.throws(() => decideWithdrawal34_26({
    ownerId: user,
    verifiedUserId: other,
    postOwnerId: user,
    postId,
    confirmed: true,
  }));
  assert.throws(() => decideWithdrawal34_26({
    ownerId: user,
    verifiedUserId: user,
    postOwnerId: user,
    postId,
    confirmed: false,
  }));
  assert.equal(decideWithdrawal34_26({
    ownerId: user,
    verifiedUserId: user,
    postOwnerId: user,
    postId,
    confirmed: true,
  }).visibility, 'archived');
});
