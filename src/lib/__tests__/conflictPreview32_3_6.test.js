import { describe, expect, it } from 'vitest';
import { classifyRecord, previewConflicts, proposeTombstone } from '../conflictPreview32_3_6.js';

const userId = '11111111-1111-4111-8111-111111111111';
const note = {
  id: 'n1',
  title: 'Olá',
  body: 'texto',
  createdAt: '2026-10-20T10:00:00Z',
};

function fake(rows, currentId = userId) {
  let writes = 0;
  return {
    get writes() { return writes; },
    auth: { getUser: async () => ({ data: { user: { id: currentId } }, error: null }) },
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                order() {
                  return {
                    range: async (from, to) => ({
                      data: rows.slice(from, to + 1),
                      error: null,
                    }),
                  };
                },
              };
            },
          };
        },
      };
    },
  };
}

describe('32.3.6 read-only conflict audit', () => {
  it('recognizes identical content and conflicting changes', () => {
    expect(classifyRecord({ local: note, remote: { ...note }, category: 'notes' })).toBe('identical');
    expect(classifyRecord({
      local: note,
      remote: { ...note, body: 'mudou' },
      category: 'notes',
    })).toBe('conflict');
  });

  it('does not interpret missing remote record as deletion permission', () => {
    expect(classifyRecord({ local: note, category: 'notes' })).toBe('local-only');
    expect(() => proposeTombstone({ id: 'n1' })).toThrow();
  });

  it('produces readonly preview without changing storage or database', async () => {
    const key = `nexo:account:${userId}:nexo_diary-entries`;
    const storage = {
      getItem: (currentKey) => (currentKey === key ? JSON.stringify([note]) : null),
      setItem: () => { throw new Error('WRITE'); },
    };
    const client = fake([
      { id: 'n1', record_data: { ...note, body: 'modificado no servidor' } },
      { id: 'n2', record_data: { id: 'n2' } },
    ]);
    const result = await previewConflicts({
      client,
      storage,
      userId,
      category: 'notes',
    });
    expect(result.readonly).toBe(true);
    expect(result.totals.conflict).toBe(1);
    expect(result.totals['remote-only']).toBe(1);
    expect(client.writes).toBe(0);
  });

  it('rejects unexpected account', async () => {
    const client = fake([], '22222222-2222-4222-8222-222222222222');
    await expect(previewConflicts({
      client,
      storage: { getItem: () => null },
      userId,
      category: 'notes',
    })).rejects.toThrow('Sessão');
  });
});
