import { describe, expect, it } from 'vitest';
import { readOperations, stageOperation, transitionOperation } from '../syncQueue32_4_5.mjs';
import {
  inspectQueuedConflict,
  reviewInterruptedQueue,
} from '../queueRecovery32_4_8.mjs';

const ACCOUNT = '123e4567-e89b-42d3-a456-426614174000';
const OTHER_ACCOUNT = '123e4567-e89b-42d3-a456-426614174001';

function makeStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

function makeClient(userId = ACCOUNT, remote = null) {
  return {
    auth: {
      getUser: async () => ({ data: { user: { id: userId } }, error: null }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: remote, error: null }),
          }),
        }),
      }),
    }),
  };
}

function stageInterrupted(storage, operation = 'upsert', baseRevision = null) {
  stageOperation(storage, {
    userId: ACCOUNT,
    category: 'notes',
    recordId: 'note-1',
    operation,
    baseRevision,
  });
  transitionOperation(storage, ACCOUNT, 'notes', 'note-1', 'awaiting_connection');
}

function makePreview(existingIds = [], newRows = [{ id: 'note-1', user_id: ACCOUNT }]) {
  return async () => ({
    userId: ACCOUNT,
    table: 'nexo_diary_entries',
    existingIds,
    newRows,
  });
}

describe('queueRecovery32_4_8', () => {
  it('reopens only a missing insert without sending', async () => {
    const storage = makeStorage();
    stageInterrupted(storage);
    const result = await reviewInterruptedQueue({
      client: makeClient(),
      storage,
      userId: ACCOUNT,
      preview: makePreview(),
    });
    expect(result.results[0].status).toBe('pending');
    expect(readOperations(storage, ACCOUNT)[0].status).toBe('pending');
  });

  it('moves an ambiguous insert already present remotely to review', async () => {
    const storage = makeStorage();
    stageInterrupted(storage);
    const result = await reviewInterruptedQueue({
      client: makeClient(),
      storage,
      userId: ACCOUNT,
      preview: makePreview(['note-1'], []),
    });
    expect(result.results[0].status).toBe('needs_review');
  });

  it('does not reopen an interrupted edit for new sending', async () => {
    const storage = makeStorage();
    stageInterrupted(storage, 'upsert', 2);
    await reviewInterruptedQueue({
      client: makeClient(),
      storage,
      userId: ACCOUNT,
      preview: makePreview(),
    });
    expect(readOperations(storage, ACCOUNT)[0].status).toBe('needs_review');
  });

  it('does not send interrupted deletions', async () => {
    const storage = makeStorage();
    stageInterrupted(storage, 'delete');
    await reviewInterruptedQueue({
      client: makeClient(),
      storage,
      userId: ACCOUNT,
      preview: makePreview(),
    });
    expect(readOperations(storage, ACCOUNT)[0].status).toBe('needs_review');
  });

  it('keeps the queue intact when remote reading fails', async () => {
    const storage = makeStorage();
    stageInterrupted(storage);
    const result = await reviewInterruptedQueue({
      client: makeClient(),
      storage,
      userId: ACCOUNT,
      preview: async () => { throw new Error('offline'); },
    });
    expect(result.results[0].status).toBe('awaiting_connection');
    expect(readOperations(storage, ACCOUNT)[0].status).toBe('awaiting_connection');
  });

  it('rejects review from another account', async () => {
    const storage = makeStorage();
    stageInterrupted(storage);
    await expect(reviewInterruptedQueue({
      client: makeClient(OTHER_ACCOUNT),
      storage,
      userId: ACCOUNT,
      preview: makePreview(),
    })).rejects.toThrow(/sessão mudou/i);
  });

  it('returns metadata only for a queued conflict', async () => {
    const storage = makeStorage();
    stageInterrupted(storage);
    transitionOperation(storage, ACCOUNT, 'notes', 'note-1', 'needs_review');
    const result = await inspectQueuedConflict({
      client: makeClient(ACCOUNT, {
        id: 'note-1',
        user_id: ACCOUNT,
        revision: 3,
        deleted_at: null,
        updated_at: '2026-10-21',
      }),
      storage,
      userId: ACCOUNT,
      category: 'notes',
      recordId: 'note-1',
    });
    expect(result.remoteRevision).toBe(3);
    expect(result).not.toHaveProperty('record_data');
  });

  it('rejects conflict inspection from another account', async () => {
    const storage = makeStorage();
    stageInterrupted(storage);
    transitionOperation(storage, ACCOUNT, 'notes', 'note-1', 'needs_review');
    await expect(inspectQueuedConflict({
      client: makeClient(OTHER_ACCOUNT),
      storage,
      userId: ACCOUNT,
      category: 'notes',
      recordId: 'note-1',
    })).rejects.toThrow(/sessão mudou/i);
  });
});
