import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearStorageIssue, getStorageIssue, readStoredValue, writeStoredValue,
} from '../storageHealth.js';
import { buildBackup, restoreBackup } from '../backup.js';

const makeStore = (entries = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
};

describe('resiliência do armazenamento', () => {
  beforeEach(() => clearStorageIssue());

  it('preserva JSON corrompido para recuperação', () => {
    const store = makeStore({ nexo_jobs: '{incompleto' });

    expect(readStoredValue(store, 'jobs', [])).toEqual({ value: [], blocked: true });
    expect(store.getItem('nexo_jobs')).toBe('{incompleto');
    expect(getStorageIssue()).toEqual({ key: 'jobs', reason: 'read' });
  });

  it('sinaliza falha de gravação em vez de afirmar sucesso', () => {
    const store = { setItem: () => { throw new Error('QuotaExceeded'); } };

    expect(writeStoredValue(store, 'sessions', [])).toBe(false);
    expect(getStorageIssue()).toEqual({ key: 'sessions', reason: 'write' });
  });

  it('inclui vagas ocultas no backup e restauração', () => {
    const source = makeStore({
      'nexo_job-hidden': JSON.stringify({ 'vaga-1': true }),
    });
    const backup = buildBackup(source);
    const target = makeStore();

    expect(backup.data['job-hidden']).toEqual({ 'vaga-1': true });
    restoreBackup(backup, target);
    expect(JSON.parse(target.getItem('nexo_job-hidden'))).toEqual({ 'vaga-1': true });
  });
});
