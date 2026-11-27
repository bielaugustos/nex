import { describe, expect, it } from 'vitest';
import {
  createTextPage, markdownFilename, searchTaskNotes, searchTextPages, tasksWithNotes, validateTextPages,
} from './textPages.js';

describe('páginas locais', () => {
  it('cria documentos sem depender de serviços remotos', () => {
    expect(createTextPage({ id: 'p-1', title: '  Ideias  ', content: '# Rascunho', now: 123 })).toMatchObject({
      id: 'p-1', title: 'Ideias', content: '# Rascunho', createdAt: 123, updatedAt: 123,
      noteBlockStyles: [], headerColor: '#09090b', titleIcon: '',
    });
  });

  it('busca títulos e conteúdo sem diferenciar acentos ou caixa', () => {
    const pages = [
      createTextPage({ id: 'p-1', title: 'Ação local', content: 'Ideias para depois' }),
      createTextPage({ id: 'p-2', title: 'Outra página', content: 'Nada aqui' }),
    ];
    expect(searchTextPages(pages, 'ACAO')).toEqual([pages[0]]);
    expect(searchTextPages(pages, 'ideias')).toEqual([pages[0]]);
    expect(searchTextPages(pages, '   ')).toEqual(pages);
  });

  it('lista notas de tarefas como vínculos e busca pelo título ou conteúdo sem cópias', () => {
    const taskWithNote = { id: 'task-1', title: 'Leitura diária', notes: 'Resumo da ação' };
    const linked = tasksWithNotes([
      taskWithNote,
      { id: 'task-2', title: 'Sem nota', notes: '' },
      { id: 'task-3', title: 'Nota em branco', notes: '  \n' },
      { title: 'Dados parciais', notes: 'nota sem id' },
      null,
    ]);

    expect(linked).toEqual([taskWithNote]);
    expect(linked[0]).toBe(taskWithNote);
    expect(searchTaskNotes(linked, 'LEITURA')).toEqual([taskWithNote]);
    expect(searchTaskNotes(linked, 'ACAO')).toEqual([taskWithNote]);
    expect(searchTaskNotes(linked, 'ausente')).toEqual([]);
  });

  it('recusa coleções ambíguas sem sobrescrever dados e cria nomes de arquivo seguros', () => {
    expect(() => validateTextPages([{ id: 'same', title: 'A', content: '' }, { id: 'same', title: 'B', content: '' }]))
      .toThrow(/identificadores repetidos/);
    expect(() => validateTextPages({ id: 'p-1' })).toThrow(/formato inválido/);
    expect(markdownFilename('Ação & notas')).toBe('acao-notas.md');
  });
});
