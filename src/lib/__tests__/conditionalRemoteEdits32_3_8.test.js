import { describe, expect, it, vi } from 'vitest';
import {
  prepareConditionalEdit,
  prepareConditionalDelete,
  commitConditionalOperation,
} from '../conditionalRemoteEdits32_3_8.js';

const base = { id: 'abc', revision: 2, title: 'A', record_data: {}, deleted_at: null };

const mockClient = (revision = 2, error = null) => {
  const rpc = vi.fn(async () => ({ data: { revision: revision + 1 }, error }));
  const query = {
    select() { return this; },
    eq() { return this; },
    async maybeSingle() {
      return { data: { ...base, user_id: 'user-1', revision }, error: null };
    },
  };
  return {
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-1' } }, error: null })) },
    from: () => query,
    rpc,
  };
};

describe('manual revision operations', () => {
  it('prepares conditional diary RPC with expected revision', () => {
    expect(prepareConditionalEdit({
      category: 'notes',
      base,
      draft: { title: 'Nova', body: 'Texto', record_data: {} },
    }).args.p_expected_revision).toBe(2);
  });

  it('rejects updates to deleted rows', () => {
    expect(() => prepareConditionalDelete({
      category: 'notes',
      base: { ...base, deleted_at: 'now' },
    })).toThrow();
  });

  it('does not call RPC when remote revision changed', async () => {
    const client = mockClient(3);
    const result = await commitConditionalOperation({
      client,
      userId: 'user-1',
      category: 'notes',
      base,
      operation: 'delete',
      confirmation: 'EXCLUIR',
    });
    expect(result.status).toBe('conflict');
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it('refuses missing explicit confirmation', async () => {
    await expect(commitConditionalOperation({
      client: mockClient(),
      userId: 'user-1',
      category: 'notes',
      base,
      operation: 'delete',
      confirmation: '',
    })).rejects.toThrow();
  });

  it('handles SQL revision conflict without pretending it succeeded', async () => {
    const client = mockClient(2, { code: '40001', message: 'version conflict' });
    const result = await commitConditionalOperation({
      client,
      userId: 'user-1',
      category: 'notes',
      base,
      operation: 'delete',
      confirmation: 'EXCLUIR',
    });
    expect(result.status).toBe('conflict');
  });
});
