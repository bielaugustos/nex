import { describe, expect, it } from 'vitest';
import { createDiaryEntry, sortedDiaryEntries, updateDiaryEntry } from '../diaryEntries.js';

describe('entradas do Diário', () => {
  it('cria entradas normalizadas e valida limites', () => {
    expect(createDiaryEntry({ title: '  Ideia  ', body: '  Texto  ' }, 100, 'entry-1')).toEqual({
      id: 'entry-1',
      title: 'Ideia',
      body: 'Texto',
      createdAt: 100,
      updatedAt: 100,
    });
    expect(() => createDiaryEntry({ title: '', body: 'Texto' })).toThrow();
    expect(() => createDiaryEntry({ title: 'Título', body: '' })).toThrow();
  });

  it('cria entradas sem depender de globalThis no Safari legado', () => {
    const root = globalThis;
    const descriptor = Object.getOwnPropertyDescriptor(root, 'globalThis');
    delete root.globalThis;
    let entry;

    try {
      entry = createDiaryEntry({ title: 'Ideia', body: 'Texto' }, 100);
    } finally {
      Object.defineProperty(root, 'globalThis', descriptor);
    }

    expect(entry.id).toMatch(/^100-/);
  });

  it('atualiza apenas a entrada solicitada', () => {
    const entries = [
      createDiaryEntry({ title: 'A', body: 'Um' }, 100, 'a'),
      createDiaryEntry({ title: 'B', body: 'Dois' }, 200, 'b'),
    ];
    expect(updateDiaryEntry(entries, 'a', { body: 'Atualizado' }, 300)).toEqual([
      { ...entries[0], body: 'Atualizado', updatedAt: 300 },
      entries[1],
    ]);
  });

  it('ordena por data de criação sem mutar a lista', () => {
    const entries = [
      { id: 'a', title: 'A', body: 'A', createdAt: 100 },
      { id: 'b', title: 'B', body: 'B', createdAt: 200 },
    ];
    expect(sortedDiaryEntries(entries).map((entry) => entry.id)).toEqual(['b', 'a']);
    expect(entries[0].id).toBe('a');
  });
});
