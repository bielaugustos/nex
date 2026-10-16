import { describe, it, expect } from 'vitest';
import { buildBackup, restoreBackup, validateBackup } from '../backup.js';

const makeStore = (entries = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
};

describe('backup NEXO', () => {
  it('exporta e importa dados compatíveis', () => {
    const original = makeStore({ nexo_sessions: JSON.stringify([{ id: 1, rating: null }]) });
    const backup = buildBackup(original);
    const target = makeStore();
    restoreBackup(backup, target);
    expect(JSON.parse(target.getItem('nexo_sessions'))[0].rating).toBeNull();
  });

  it('rejeita arquivos não reconhecidos sem escrever', () => {
    const target = makeStore();
    expect(() => restoreBackup({ app: 'outro', data: {} }, target)).toThrow();
    expect(target.getItem('nexo_sessions')).toBeNull();
  });

  it('rejeita estruturas erradas', () => {
    expect(() => validateBackup({ app: 'nexo', version: 1, data: { sessions: {} } })).toThrow();
  });
});
