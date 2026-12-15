import { describe, expect, it } from 'vitest';
import { buildBackup, restoreBackup, serializeBackup } from '../backup.js';
import { scopedStorage } from '../accountStorage32_3_3.js';

const backup = data => ({ app: 'nexo', version: 1, data });
const fixture = {
  'books-library': [{ id: 'book-1', title: 'Livro sintético', currentPage: 12, totalPages: 100, legacy: { retained: true } }],
  sessions: [{ id: 'session-1', bookTitle: 'Livro sintético', note: '  Dados 😀 e ética.\n', minutes: 25 }],
  flashcards: [{ id: 'card-1', front: 'Dados', back: 'Informação', deckId: 'deck-1' }],
  'flashcard-decks': [{ id: 'deck-1', name: 'Teste' }],
};
function memory() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: k => data.get(k) ?? null,
    setItem: (k,v) => { data.set(k,String(v)); },
    removeItem: k => { data.delete(k); },
  };
}
describe('NX-02.1: integridade de leitura', () => {
  it('preserva nota exata, campos legados e coleções em round-trip JSON', () => {
    const source = memory(), target = memory();
    restoreBackup(backup(fixture), source);
    restoreBackup(JSON.parse(serializeBackup(buildBackup(source))), target);
    expect(buildBackup(target).data).toEqual(fixture);
    expect(buildBackup(source).data).toEqual(fixture);
  });
  it('reimporta sem duplicar livros, sessões ou flashcards', () => {
    const store = memory();
    restoreBackup(backup(fixture), store);
    restoreBackup(backup(fixture), store);
    expect(buildBackup(store).data).toEqual(fixture);
  });
  it('isola biblioteca e notas entre duas contas e convidado', () => {
    const raw = memory();
    const a = scopedStorage(raw,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    const b = scopedStorage(raw,'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
    const guest = scopedStorage(raw,'guest');
    restoreBackup(backup(fixture),a);
    restoreBackup(backup({'books-library':[{id:'other'}]}),b);
    expect(buildBackup(a).data).toEqual(fixture);
    expect(buildBackup(b).data).toEqual({'books-library':[{id:'other'}]});
    expect(buildBackup(guest).data).toEqual({});
  });
  it('reverte biblioteca e sessões quando escrita de flashcards falha', () => {
    const store = memory();
    const previous = {'books-library':[{id:'old'}],sessions:[{id:'old-session',note:'  anterior 😀 '} ]};
    restoreBackup(backup(previous),store);
    const wrapper = {...store,setItem(k,v) {
      if(k==='nexo_flashcards') throw new Error('QuotaExceeded');
      store.setItem(k,v);
    }};
    expect(()=>restoreBackup(backup(fixture),wrapper)).toThrow('QuotaExceeded');
    expect(buildBackup(store).data).toEqual(previous);
  });
  it('rejeita coleção inválida antes de escrever qualquer nota', () => {
    const store = memory();
    restoreBackup(backup(fixture),store);
    expect(()=>restoreBackup(backup({sessions:[], 'books-library':{}}),store)).toThrow(/Formato inválido/);
    expect(buildBackup(store).data).toEqual(fixture);
  });
});
