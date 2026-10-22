import test from 'node:test';
import assert from 'node:assert/strict';
import {
  prepareWithdrawal34_33,
  listWithdrawals34_33,
  markRemoteWithdrawn34_33,
  completeLocalWithdrawal34_33,
  withdrawalNextAction34_33,
  inspectPendingWithdrawal34_33,
} from '../src/lib/withdrawalRecovery34_33.mjs';

const A = '06e3891c-4638-41f6-8567-7e880dcdb8c8';
const B = '76e3891c-4638-41f6-8567-7e880dcdb8c8';
const L = '3ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const P = '8ddc30ad-177f-48a6-8a2d-f6da41ce8e81';
const storage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) || null, setItem: (key, value) => data.set(key, value) };
};

test('prepare persists and is idempotent', () => {
  const s = storage();
  const args = { ownerId: A, localId: L, postId: P };
  assert.deepEqual(prepareWithdrawal34_33(s, args), prepareWithdrawal34_33(s, args));
  assert.equal(listWithdrawals34_33(s, A).length, 1);
});

test('separates account journals', () => {
  const s = storage();
  prepareWithdrawal34_33(s, { ownerId: A, localId: L, postId: P });
  assert.equal(listWithdrawals34_33(s, B).length, 0);
});

test('rejects conflicting associations', () => {
  const s = storage();
  prepareWithdrawal34_33(s, { ownerId: A, localId: L, postId: P });
  assert.throws(() => prepareWithdrawal34_33(s, { ownerId: A, localId: L, postId: B }));
});

test('remote confirmation is required', () => {
  const s = storage();
  const args = { ownerId: A, localId: L, postId: P };
  prepareWithdrawal34_33(s, args);
  assert.throws(() => markRemoteWithdrawn34_33(s, {
    ...args,
    remotePost: { id: P, owner_id: A, visibility: 'published' },
  }));
  assert.equal(listWithdrawals34_33(s, A)[0].phase, 'prepared');
});

test('cannot complete before remote confirmation or local deletion', () => {
  const s = storage();
  const args = { ownerId: A, localId: L, postId: P };
  prepareWithdrawal34_33(s, args);
  assert.throws(() => completeLocalWithdrawal34_33(s, { ...args, localAbsent: true }));
  markRemoteWithdrawn34_33(s, {
    ...args,
    remotePost: { id: P, owner_id: A, visibility: 'archived' },
  });
  assert.throws(() => completeLocalWithdrawal34_33(s, { ...args, localAbsent: false }));
  assert.equal(completeLocalWithdrawal34_33(s, { ...args, localAbsent: true }), true);
  assert.equal(listWithdrawals34_33(s, A).length, 0);
});

test('guides crash recovery without remote writes', () => {
  assert.equal(withdrawalNextAction34_33({ phase: 'prepared' }), 'check_remote_read_only');
  assert.equal(withdrawalNextAction34_33({ phase: 'remote_confirmed' }), 'verify_local_then_complete');
});

test('read-only inspection confirms archived post', async () => {
  let reads = 0;
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: A } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => {
              reads += 1;
              return { data: { id: P, owner_id: A, visibility: 'archived' } };
            },
          }),
        }),
      }),
    }),
  };
  assert.equal(
    (await inspectPendingWithdrawal34_33(client, { ownerId: A, postId: P })).status,
    'archived_confirmed',
  );
  assert.equal(reads, 1);
});

test('invisible record is never considered archived', async () => {
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: A } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null }),
          }),
        }),
      }),
    }),
  };
  assert.equal(
    (await inspectPendingWithdrawal34_33(client, { ownerId: A, postId: P })).status,
    'unverified',
  );
});

test('identity mismatch blocks inspection', async () => {
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: B } } }) },
    from: () => { throw new Error('Should not fetch'); },
  };
  await assert.rejects(inspectPendingWithdrawal34_33(client, { ownerId: A, postId: P }));
});
