import { describe, expect, it } from 'vitest';
import {
  addCollection, addLink, collectionStats, filterLinks, moveLink, normalizeUrl, parseTags,
  removeCollection, renameCollection, searchLinks, toggleFavorite, triageQueue,
  dueReminders, extractUrl, goalLinks, isBlockedDuringFocus, linksToCsv, markSeen, purgeTrash,
  restoreLinks, sortLinks, trashLinks, updateCollection,
} from '../link.js';

describe('links', () => {
  it('normaliza e rejeita URLs inválidas', () => {
    expect(normalizeUrl('example.com/a')).toBe('https://example.com/a');
    expect(normalizeUrl('http://localhost:3000/referencia')).toBe('http://localhost:3000/referencia');
    expect(() => normalizeUrl('javascript:alert(1)')).toThrow('link válido');
    expect(() => normalizeUrl('dois palavras.com')).toThrow('link válido');
  });

  it('impede duplicados e conta a caixa de entrada', () => {
    const links = addLink(addLink([], { url: 'a.com' }), { url: 'b.com' });
    expect(() => addLink(links, { url: 'https://a.com/' })).toThrow('já foi salvo');
    expect(collectionStats(links, null)).toEqual({ total: 2, fresh: 2 });
  });

  it('move links, remove coleção devolvendo à caixa e busca', () => {
    const collections = addCollection([], { name: 'Estudo' });
    const [{ id: cid }] = collections;
    let links = addLink([], { url: 'a.com', title: 'Guia React' });
    links = moveLink(links, links[0].id, cid);
    expect(collectionStats(links, cid)).toEqual({ total: 1, fresh: 0 });
    expect(() => addCollection(collections, { name: 'estudo' })).toThrow('Já existe');
    expect(removeCollection(collections, links, cid).links[0].collectionId).toBeNull();
    expect(searchLinks(links, 'react')).toHaveLength(1);
    expect(searchLinks(links, 'xyz')).toHaveLength(0);
  });

  it('remove utm, hash e barra final', () => {
    expect(normalizeUrl('https://a.com/x/?utm_source=t&id=1#topo')).toBe('https://a.com/x?id=1');
    expect(normalizeUrl('https://a.com/')).toBe('https://a.com');
  });

  it('expõe o link duplicado, etiquetas, favoritos e busca por etiqueta', () => {
    const links = addLink([], { url: 'a.com', tags: '#React #react, estudo', note: 'ler depois' });
    expect(links[0].tags).toEqual(['react', 'estudo']);
    try {
      addLink(links, { url: 'https://a.com/?utm_medium=x' });
    } catch (error) {
      expect(error.existing.id).toBe(links[0].id);
    }
    expect(parseTags('#a #a #b')).toEqual(['a', 'b']);
    expect(searchLinks(links, 'estudo')).toHaveLength(1);
    const fav = toggleFavorite(links, links[0].id);
    expect(filterLinks(fav, 'favoritos')).toHaveLength(1);
    expect(filterLinks(fav, 'nao-lidos')).toHaveLength(1);
  });

  it('fila de triagem manda adiados para o fim e renomeia coleções', () => {
    let links = addLink(addLink([], { url: 'a.com' }), { url: 'b.com' });
    const [first, second] = links;
    expect(triageQueue(links, [first.id]).map((l) => l.id)).toEqual([second.id, first.id]);
    const collections = addCollection(addCollection([], { name: 'A' }), { name: 'B' });
    expect(renameCollection(collections, collections[0].id, 'C')[0].name).toBe('C');
    expect(() => renameCollection(collections, collections[0].id, 'b')).toThrow('Já existe');
  });
});

describe('links — evolução', () => {
  it('lixeira, restauração e purga de 30 dias', () => {
    const links = addLink([], { url: 'a.com' });
    const trashed = trashLinks(links, [links[0].id], new Date('2026-01-01'));
    expect(collectionStats(trashed, null).total).toBe(0);
    expect(purgeTrash(trashed, new Date('2026-01-20').getTime())).toHaveLength(1);
    expect(purgeTrash(trashed, new Date('2026-02-05').getTime())).toHaveLength(0);
    expect(restoreLinks(trashed, [links[0].id])[0].deletedAt).toBeUndefined();
    expect(addLink(trashed, { url: 'a.com' })).toHaveLength(1);
  });

  it('permite só um nível de subpasta e remove filhas junto', () => {
    let cols = addCollection([], { name: 'A' });
    cols = addCollection(cols, { name: 'B', parentId: cols[0].id });
    expect(() => addCollection(cols, { name: 'C', parentId: cols[1].id })).toThrow('um nível');
    let links = addLink([], { url: 'a.com', collectionId: cols[1].id });
    const result = removeCollection(cols, links, cols[0].id);
    expect(result.collections).toHaveLength(0);
    expect(result.links[0].collectionId).toBeNull();
  });

  it('ordena, extrai URL compartilhada e gera CSV', () => {
    let links = addLink(addLink([], { url: 'b.com', title: 'B' }), { url: 'a.com', title: 'A' });
    links = markSeen(links, links[1].id);
    expect(sortLinks(links, 'nome')[0].title).toBe('A');
    expect(sortLinks(links, 'abertos')[0].title).toBe('B');
    expect(extractUrl('veja https://x.com/p agora')).toBe('https://x.com/p');
    expect(linksToCsv(links, []).split('\n')).toHaveLength(3);
  });

  it('lembretes e links da atividade de foco', () => {
    const cols = addCollection([], { name: 'Estudo' });
    const withGoal = updateCollection(cols, cols[0].id, { goal: 'Estudo' });
    let links = addLink([], { url: 'a.com', collectionId: cols[0].id, remindAt: 'proximo-foco' });
    expect(dueReminders(links, withGoal, 'Estudo')).toHaveLength(1);
    expect(dueReminders(links, withGoal, 'Escrita')).toHaveLength(0);
    expect(goalLinks(links, withGoal, 'Estudo')).toHaveLength(1);
    expect(isBlockedDuringFocus(links[0], withGoal, 'Escrita', { focusLock: true })).toBe(true);
    expect(isBlockedDuringFocus(links[0], withGoal, 'Estudo', { focusLock: true })).toBe(false);
  });
});
