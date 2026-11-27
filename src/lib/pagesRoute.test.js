import { afterEach, describe, expect, it } from 'vitest';
import { closePagesEditor, openPagesEditor, parsePagesEditorRoute } from './pagesRoute.js';

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('rota do editor de páginas', () => {
  it('preserva a origem Foco ou Notas na rota sem converter para outra aba', () => {
    expect(parsePagesEditorRoute('#/paginas/editor/Foco')).toEqual({ sourceTab: 'Foco' });
    expect(parsePagesEditorRoute('#/paginas/editor/Notas')).toEqual({ sourceTab: 'Notas' });
    expect(parsePagesEditorRoute('#/paginas/editor/Vagas')).toBeNull();
    expect(parsePagesEditorRoute('#/notas/editor/tarefa-1')).toBeNull();
  });

  it('abre e fecha a rota sem descartar a origem', () => {
    openPagesEditor('Notas');
    expect(window.location.hash).toBe('#/paginas/editor/Notas');
    expect(window.history.state).toMatchObject({ nexoPagesEditor: true });
    expect(parsePagesEditorRoute()).toEqual({ sourceTab: 'Notas' });
    closePagesEditor({ replace: true });
    expect(window.location.hash).toBe('');
  });
});
