import { describe, expect, it } from 'vitest';
import { readOperations, stageOperation, transitionOperation } from '../syncQueue32_4_5.mjs';
import { resolveQueuedConflict } from '../resolveConflict32_4_10.mjs';

const USER_ID = '12345678-1234-4123-8123-123456789012';
const RECORD_ID = '12345678-1234-4123-8123-123456789013';

function fixture() {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const scopedStorage = () => ({
    getItem: (key) => values.get(`local:${key}`) ?? null,
  });
  values.set('local:nexo_diary-entries', JSON.stringify([
    { id: RECORD_ID, title: 'Nota', body: 'Texto' },
  ]));
  stageOperation(storage, {
    userId: USER_ID,
    category: 'notes',
    recordId: RECORD_ID,
    baseRevision: 1,
  });
  transitionOperation(storage, USER_ID, 'notes', RECORD_ID, 'needs_review');
  const remote = {
    id: RECORD_ID,
    user_id: USER_ID,
    record_data: { id: RECORD_ID, title: 'Nuvem', body: 'Texto' },
    revision: 1,
    deleted_at: null,
  };
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: USER_ID } }, error: null }),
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
    rpc: async () => ({ data: { id: RECORD_ID, revision: 2 }, error: null }),
  };
  return {
    args: {
      client,
      storage,
      userId: USER_ID,
      category: 'notes',
      recordId: RECORD_ID,
      scopedStorage,
      accountScope: (value) => value,
    },
    values,
    storage,
    remote,
  };
}

describe('resolveConflict32_4_10', () => {
  it('requires explicit confirmation', async () => {
    const environment = fixture();
    await expect(resolveQueuedConflict({
      ...environment.args,
      decision: 'keep_remote',
      confirmation: '',
    })).rejects.toThrow('Confirmação');
  });

  it('discards only the queue entry and retains the local record', async () => {
    const environment = fixture();
    const result = await resolveQueuedConflict({
      ...environment.args,
      decision: 'keep_remote',
      confirmation: 'DESCARTAR PENDENCIA',
    });
    expect(result.status).toBe('pending_discarded');
    expect(readOperations(environment.storage, USER_ID)).toHaveLength(0);
    expect(environment.values.get('local:nexo_diary-entries')).toContain('Texto');
  });

  it('applies a CAS update and confirms a valid revision', async () => {
    const environment = fixture();
    const result = await resolveQueuedConflict({
      ...environment.args,
      decision: 'apply_local',
      confirmation: 'ENVIAR VERSAO LOCAL',
    });
    expect(result.status).toBe('applied');
    expect(readOperations(environment.storage, USER_ID)[0].status).toBe('confirmed');
  });

  it('blocks a revision mismatch without overwrite', async () => {
    const environment = fixture();
    environment.remote.revision = 2;
    const result = await resolveQueuedConflict({
      ...environment.args,
      decision: 'apply_local',
      confirmation: 'ENVIAR VERSAO LOCAL',
    });
    expect(result.status).toBe('conflict');
    expect(readOperations(environment.storage, USER_ID)[0].status).toBe('needs_review');
  });

  it('does not use the shortcut for deletions', async () => {
    const environment = fixture();
    stageOperation(environment.storage, {
      userId: USER_ID,
      category: 'notes',
      recordId: RECORD_ID,
      operation: 'delete',
    });
    transitionOperation(environment.storage, USER_ID, 'notes', RECORD_ID, 'needs_review');
    await expect(resolveQueuedConflict({
      ...environment.args,
      decision: 'keep_remote',
      confirmation: 'DESCARTAR PENDENCIA',
    })).rejects.toThrow('Somente edições');
  });
});
