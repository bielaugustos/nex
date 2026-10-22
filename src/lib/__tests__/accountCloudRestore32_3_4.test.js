import { describe, expect, it } from 'vitest';
import { inspectRemoteSnapshots, restoreSelectedCategories } from '../accountCloudRestore32_3_4.js';

const A = '11111111-1111-4111-8111-111111111111';

function memory() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    key: (index) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  };
}

const row = {
  storage_key: 'account-import-v1:sessions',
  singleton_id: 'default',
  data: { schemaVersion: 1, value: [{ id: 's1' }] },
};
const client = {
  auth: { getUser: async () => ({ data: { user: { id: A } }, error: null }) },
  from: () => ({
    select: () => ({
      eq: () => ({
        eq: () => ({
          in: async () => ({ data: [row], error: null }),
        }),
      }),
    }),
  }),
};

describe('cloud restore 32.3.4', () => {
  it('lists ready cloud categories without writing local data', () => {
    const storage = memory();
    const result = inspectRemoteSnapshots([row], storage, A);
    expect(result.find((item) => item.key === 'sessions').status).toBe('ready');
    expect(storage.getItem('nexo_sessions')).toBeNull();
  });

  it('preserves local conflicts', () => {
    const storage = memory();
    storage.setItem(`nexo:account:${A}:nexo_sessions`, '[{"id":"local"}]');
    expect(inspectRemoteSnapshots([row], storage, A).find((item) => item.key === 'sessions').status).toBe('conflict');
  });

  it('restores into account namespace', async () => {
    const storage = memory();
    await expect(restoreSelectedCategories({
      client,
      userId: A,
      storage,
      keys: ['sessions'],
    })).resolves.toBe(1);
    expect(storage.getItem(`nexo:account:${A}:nexo_sessions`)).toBe('[{"id":"s1"}]');
    expect(storage.getItem('nexo_sessions')).toBeNull();
  });

  it('refuses overwriting an existing local category', async () => {
    const storage = memory();
    storage.setItem(`nexo:account:${A}:nexo_sessions`, '[{"id":"local"}]');
    await expect(restoreSelectedCategories({
      client,
      userId: A,
      storage,
      keys: ['sessions'],
    })).rejects.toThrow();
  });

  it('rejects wrong identity', async () => {
    const storage = memory();
    await expect(restoreSelectedCategories({
      client,
      userId: '22222222-2222-4222-8222-222222222222',
      storage,
      keys: ['sessions'],
    })).rejects.toThrow();
  });
});
