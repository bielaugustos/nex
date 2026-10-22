import { describe, expect, it } from 'vitest';
import {
  previewDefinitiveRestore,
  restoreDefinitiveToEmpty,
} from '../restoreDefinitive32_4_1.js';

const USER_ID = 'f7da52a4-292e-4d8d-8ec4-87818b10b6c3';
const OTHER_ID = 'b40c0ea0-5997-4485-b0ca-7074e6eb37bb';
const ITEM = {
  id: 'b825ca4f-2677-4873-8e0b-7195c5a91db8',
  title: 'Nota',
  body: 'Teste',
};

function makeEnvironment({
  records = [{ id: ITEM.id, record_data: ITEM, deleted_at: null }],
  identity = USER_ID,
} = {}) {
  const contents = new Map();
  let current = identity;
  let queries = 0;
  const storage = {
    getItem: (key) => (contents.has(key) ? contents.get(key) : null),
    setItem: (key, value) => contents.set(key, value),
    removeItem: (key) => contents.delete(key),
    key: (index) => [...contents.keys()][index] ?? null,
    get length() {
      return contents.size;
    },
  };
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: current } }, error: null }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            range: async () => {
              queries += 1;
              return { data: records, error: null };
            },
          }),
        }),
      }),
    }),
  };
  return {
    client,
    storage,
    contents,
    setIdentity: (value) => { current = value; },
    get queries() { return queries; },
  };
}

describe('restoreDefinitive32_4_1', () => {
  it('previews without writes', async () => {
    const environment = makeEnvironment();
    const preview = await previewDefinitiveRestore({
      ...environment,
      userId: USER_ID,
      category: 'notes',
    });

    expect(preview.remoteCount).toBe(1);
    expect(environment.contents.size).toBe(0);
  });

  it('requires explicit confirmation', async () => {
    const environment = makeEnvironment();

    await expect(restoreDefinitiveToEmpty({
      ...environment,
      userId: USER_ID,
      category: 'notes',
    })).rejects.toThrow('Confirmação');
  });

  it('restores only into an empty account-scoped category', async () => {
    const environment = makeEnvironment();
    const result = await restoreDefinitiveToEmpty({
      ...environment,
      userId: USER_ID,
      category: 'notes',
      confirm: 'RESTAURAR_CATEGORIA_VAZIA',
    });

    expect(result.restored).toBe(1);
    expect([...environment.contents.keys()][0]).toContain(USER_ID);
    await expect(restoreDefinitiveToEmpty({
      ...environment,
      userId: USER_ID,
      category: 'notes',
      confirm: 'RESTAURAR_CATEGORIA_VAZIA',
    })).rejects.toThrow('contém dados');
  });

  it('rejects a switched account', async () => {
    const environment = makeEnvironment({ identity: OTHER_ID });

    await expect(previewDefinitiveRestore({
      ...environment,
      userId: USER_ID,
      category: 'notes',
    })).rejects.toThrow('sessão mudou');
  });

  it('omits tombstoned rows', async () => {
    const environment = makeEnvironment({
      records: [{ id: ITEM.id, record_data: ITEM, deleted_at: '2026-10-21T00:00:00Z' }],
    });
    const preview = await previewDefinitiveRestore({
      ...environment,
      userId: USER_ID,
      category: 'notes',
    });

    expect(preview.remoteCount).toBe(0);
  });

  it('fails closed on malformed remote rows', async () => {
    const environment = makeEnvironment({
      records: [{ id: 'x', record_data: ITEM, deleted_at: null }],
    });

    await expect(previewDefinitiveRestore({
      ...environment,
      userId: USER_ID,
      category: 'notes',
    })).rejects.toThrow('inconsistente');
  });
});
