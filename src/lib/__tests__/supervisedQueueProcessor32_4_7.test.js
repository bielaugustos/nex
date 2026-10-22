import { describe, expect, it } from 'vitest';
import { readOperations, stageOperation } from '../syncQueue32_4_5.mjs';
import { processSupervisedQueue } from '../supervisedQueueProcessor32_4_7.mjs';

const ACCOUNT = '123e4567-e89b-42d3-a456-426614174000';

function makeStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

function makeClient(options = {}) {
  return {
    auth: {
      getUser: async () => ({ data: { user: { id: ACCOUNT } }, error: null }),
    },
    from: () => ({
      insert: (row) => ({
        select: () => ({
          single: async () => {
            options.onInsert?.();
            return { data: { id: row.id }, error: options.error ?? null };
          },
        }),
      }),
    }),
  };
}

const preview = async () => ({
  userId: ACCOUNT,
  table: 'nexo_diary_entries',
  existingIds: [],
  newRows: [{ id: 'note-1', user_id: ACCOUNT, title: 'Test', record_data: {} }],
});

function args(storage, overrides = {}) {
  return {
    storage,
    userId: ACCOUNT,
    client: makeClient(),
    confirmation: 'CONFIRMO_INSERCOES',
    preview,
    ...overrides,
  };
}

describe('supervisedQueueProcessor32_4_7', () => {
  it('does not send without authorization', async () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT, category: 'notes', recordId: 'note-1' });
    await expect(processSupervisedQueue(args(storage, { confirmation: null }))).rejects.toThrow('Confirmação');
  });

  it('inserts and confirms only after server acknowledgement', async () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT, category: 'notes', recordId: 'note-1' });
    const result = await processSupervisedQueue(args(storage));
    expect(result.results[0].status).toBe('confirmed');
    expect(readOperations(storage, ACCOUNT)[0].status).toBe('confirmed');
  });

  it('moves remotely existing records to review', async () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT, category: 'notes', recordId: 'note-1' });
    const result = await processSupervisedQueue(args(storage, {
      preview: async () => ({ ...(await preview()), newRows: [], existingIds: ['note-1'] }),
    }));
    expect(result.results[0].status).toBe('needs_review');
  });

  it('never sends deletions', async () => {
    const storage = makeStorage();
    stageOperation(storage, {
      userId: ACCOUNT,
      category: 'notes',
      recordId: 'note-1',
      operation: 'delete',
    });
    let called = false;
    const result = await processSupervisedQueue(args(storage, {
      preview: async () => {
        called = true;
        return preview();
      },
    }));
    expect(called).toBe(false);
    expect(result.results[0].status).toBe('needs_review');
  });

  it('keeps connection failures awaiting manual review', async () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT, category: 'notes', recordId: 'note-1' });
    const result = await processSupervisedQueue(args(storage, {
      client: makeClient({ error: { message: 'Failed to fetch' } }),
    }));
    expect(result.results[0].status).toBe('awaiting_connection');
  });

  it('moves concurrent inserts to review', async () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT, category: 'notes', recordId: 'note-1' });
    const result = await processSupervisedQueue(args(storage, {
      client: makeClient({ error: { code: '23505', message: 'duplicate key' } }),
    }));
    expect(result.results[0].status).toBe('needs_review');
  });

  it('does not confirm a queue entry changed during sending', async () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT, category: 'notes', recordId: 'note-1' });
    const result = await processSupervisedQueue(args(storage, {
      client: makeClient({
        onInsert: () => stageOperation(storage, {
          userId: ACCOUNT,
          category: 'notes',
          recordId: 'note-1',
        }),
      }),
    }));
    expect(result.results[0].status).toBe('changed_after_send');
    expect(readOperations(storage, ACCOUNT)[0].status).toBe('pending');
  });

  it('blocks a client authenticated as another account', async () => {
    const storage = makeStorage();
    stageOperation(storage, { userId: ACCOUNT, category: 'notes', recordId: 'note-1' });
    const client = makeClient();
    client.auth.getUser = async () => ({
      data: { user: { id: '123e4567-e89b-42d3-a456-426614174001' } },
      error: null,
    });
    await expect(processSupervisedQueue(args(storage, { client }))).rejects.toThrow('Sessão');
  });
});
