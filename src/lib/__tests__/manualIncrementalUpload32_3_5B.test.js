import { describe, expect, it } from 'vitest';
import { previewNewRecords, uploadNewRecords } from '../manualIncrementalUpload32_3_5B.js';

const id = '11111111-1111-4111-8111-111111111111';
const map = new Map([[
  `nexo:account:${id}:nexo_diary-entries`,
  JSON.stringify([{ id: 'n1', title: 'Nota', body: 'Teste', createdAt: '2026-10-20T12:00:00Z' }]),
]]);
const storage = { getItem: (key) => map.get(key) ?? null };

function client(existing = []) {
  const calls = [];
  return {
    calls,
    auth: { getUser: async () => ({ data: { user: { id } }, error: null }) },
    from(table) {
      return {
        select() {
          return {
            eq() {
              return {
                order() {
                  return {
                    range: async () => ({ data: existing.map((existingId) => ({ id: existingId })), error: null }),
                  };
                },
              };
            },
          };
        },
        async insert(row) {
          calls.push({ table, row });
          return { error: null };
        },
      };
    },
  };
}

describe('32.3.5B manual insert only', () => {
  it('previews new notes without writes', async () => {
    const current = client();
    const result = await previewNewRecords({ client: current, storage, userId: id, category: 'notes' });
    expect(result.newRows).toHaveLength(1);
    expect(current.calls).toHaveLength(0);
  });

  it('requires explicit confirmation', async () => {
    const current = client();
    await expect(uploadNewRecords({
      client: current,
      storage,
      userId: id,
      category: 'notes',
    })).rejects.toThrow('Confirmação');
    expect(current.calls).toHaveLength(0);
  });

  it('skips IDs that already exist', async () => {
    const current = client(['n1']);
    const result = await uploadNewRecords({
      client: current,
      storage,
      userId: id,
      category: 'notes',
      confirm: 'ENVIAR_NOVOS',
    });
    expect(result.inserted).toBe(0);
    expect(current.calls).toHaveLength(0);
  });

  it('inserts new records without upsert', async () => {
    const current = client();
    const result = await uploadNewRecords({
      client: current,
      storage,
      userId: id,
      category: 'notes',
      confirm: 'ENVIAR_NOVOS',
    });
    expect(result.inserted).toBe(1);
    expect(current.calls[0].row.user_id).toBe(id);
  });
});
