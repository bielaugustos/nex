import { describe, expect, it, vi } from 'vitest';
import { getImportPreview, importToAccount, prepareImport } from '../localAccountImport.js';
import { scopedKey } from '../accountStorage32_3_3.js';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

function store(values) {
  const data = new Map(Object.entries(values));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
    key: (index) => [...data.keys()][index] ?? null,
    get length() { return data.size; },
  };
}

describe('importacao voluntaria 32.2.3', () => {
  it('exibe apenas contagens e nao altera armazenamento', () => {
    const local = store({ [scopedKey('nexo_sessions', USER)]: '[{"id":"a"}]' });
    const preview = getImportPreview(local, USER);
    expect(preview.find((item) => item.key === 'sessions').count).toBe(1);
    expect(local.getItem(scopedKey('nexo_sessions', USER))).toContain('"id":"a"');
  });

  it('exclui vagas compartilhadas e copias da comunidade', () => {
    const local = store({
      [scopedKey('nexo_jobs', USER)]: JSON.stringify([
        { id: 'manual-private', source: 'manual', communityVisible: false },
        { id: 'manual-shared', source: 'manual', communityVisible: true },
        {
          id: 'manual-published',
          source: 'manual',
          communityVisible: false,
          publicPostId: 'published-post',
          communityPublishState: 'published',
        },
        {
          id: 'manual-withdrawn',
          source: 'manual',
          communityVisible: false,
          publicPostId: 'withdrawn-post',
          communityPublishState: 'withdrawn',
        },
        { id: 'community-copy', source: 'community', communityVisible: true },
      ]),
    });

    expect(getImportPreview(local, USER).find((item) => item.key === 'private-jobs').count).toBe(2);
  });

  it('rejeita categorias nao autorizadas e formatos invalidos', () => {
    expect(() => prepareImport(store({ nexo_private: '[]' }), ['private'], USER)).toThrow();
    expect(() => prepareImport(store({ [scopedKey('nexo_sessions', USER)]: '{}' }), ['sessions'], USER)).toThrow();
  });

  it('rejeita dados acima do limite', () => {
    expect(() => prepareImport(
      store({ [scopedKey('nexo_sessions', USER)]: JSON.stringify(['x'.repeat(350001)]) }),
      ['sessions'],
      USER,
    )).toThrow();
  });

  it('insere em user_id verificado e nao regrava item existente', async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    const select = vi.fn().mockReturnValue({
      eq: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }),
    });
    const client = {
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: USER } }, error: null })) },
      from: () => ({ select, insert }),
    };
    const local = store({ [scopedKey('nexo_sessions', USER)]: '[{"id":"a"}]' });

    await expect(importToAccount({
      client,
      userId: USER,
      storage: local,
      selectedKeys: ['sessions'],
    })).resolves.toEqual([{ key: 'sessions', status: 'imported' }]);

    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      user_id: USER,
      storage_key: 'account-import-v1:sessions',
    }));
    expect(local.getItem(scopedKey('nexo_sessions', USER))).toBe('[{"id":"a"}]');
  });

  it('ignora dados do visitante e de outras contas', () => {
    const local = store({
      nexo_sessions: '[{"id":"guest"}]',
      [scopedKey('nexo_sessions', OTHER)]: '[{"id":"other"}]',
    });
    expect(getImportPreview(local, USER).find((item) => item.key === 'sessions').count).toBe(0);
    expect(() => prepareImport(local, ['sessions'], USER)).toThrow('Sem dados locais');
  });

  it('bloqueia importacao com identidade divergente', async () => {
    const client = { auth: { getUser: async () => ({ data: { user: { id: OTHER } }, error: null }) } };
    await expect(importToAccount({
      client,
      userId: USER,
      storage: store({ [scopedKey('nexo_rules', USER)]: '[]' }),
      selectedKeys: ['rules'],
    })).rejects.toThrow('Sessao nao confirmada');
  });
});
