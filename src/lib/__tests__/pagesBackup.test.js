import { describe, expect, it } from 'vitest';
import { scopedStorage } from '../accountStorage32_3_3.js';
import { buildBackup, restoreBackup, validateBackup } from '../backup.js';

function memoryStore() {
  const values = new Map();
  return {
    get length() { return values.size; },
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

const userId = 'c0a80123-4567-489a-8abc-123456789abc';
const pages = [{ id: 'p-1', title: 'Ideias', content: '**local**', createdAt: 1, updatedAt: 2 }];

describe('backup de páginas', () => {
  it('exporta e restaura páginas no escopo local sem alterar o formato existente do backup', () => {
    const base = memoryStore();
    const account = scopedStorage(base, userId);
    account.setItem('nexo_pages-v1', JSON.stringify(pages));
    account.setItem('nexo_plan-items', JSON.stringify([{ id: 'task-1', notes: 'nota da tarefa' }]));

    const backup = buildBackup(account);
    expect(backup.version).toBe(1);
    expect(backup.data['pages-v1']).toEqual(pages);
    expect(backup.data['plan-items'][0].notes).toBe('nota da tarefa');
    expect(base.getItem(`nexo:account:${userId}:nexo_pages-v1`)).not.toBeNull();
    expect(base.getItem('nexo_pages-v1')).toBeNull();

    const restoredBase = memoryStore();
    const restoredAccount = scopedStorage(restoredBase, userId);
    restoreBackup(backup, restoredAccount);
    expect(JSON.parse(restoredAccount.getItem('nexo_pages-v1'))).toEqual(pages);
  });

  it('valida o tipo de coleção de páginas em backups', () => {
    expect(() => validateBackup({ app: 'nexo', version: 1, data: { 'pages-v1': {} } }))
      .toThrow(/Formato inválido para pages-v1/);
  });

  it.each([
    ['página inválida', [null]],
    ['identificadores repetidos', [pages[0], pages[0]]],
  ])('rejeita backup com %s sem sobrescrever páginas locais', (_label, invalidPages) => {
    const target = memoryStore();
    target.setItem('nexo_pages-v1', JSON.stringify(pages));
    const previousPages = target.getItem('nexo_pages-v1');

    expect(() => restoreBackup({
      app: 'nexo',
      version: 1,
      data: { 'pages-v1': invalidPages },
    }, target)).toThrow();
    expect(target.getItem('nexo_pages-v1')).toBe(previousPages);
  });
});
