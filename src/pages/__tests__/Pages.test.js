import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Pages from '../Pages.jsx';
import { createEditorGuideTask } from '../../lib/editorGuide.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let host;

async function renderPages(props = {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root.render(React.createElement(Pages, props)));
}

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  host?.remove();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  root = undefined;
  host = undefined;
});

describe('espaço de páginas', () => {
  it('abre notas de tarefa vinculadas no canvas e salva no campo canônico sem criar páginas duplicadas', async () => {
    const originalOverflow = document.body.style.overflow;
    const task = {
      id: 'task-linked-1', title: 'Leitura diária', notes: 'Nota canônica inicial', date: '',
      targetMinutes: null, priority: 'media', completed: false, createdAt: 123,
      tags: ['leitura', 'diario'],
    };
    const emptyTask = {
      id: 'task-empty-1', title: 'Sem nota', notes: '  ', date: '',
      targetMinutes: null, priority: 'media', completed: false, createdAt: 124,
    };
    localStorage.setItem('nexo_plan-items', JSON.stringify([task, emptyTask]));
    await renderPages({ routeMode: true });

    const workspace = host.querySelector('[aria-label="Páginas locais"]');
    expect(workspace.className).toContain('routeOverlay');
    expect(document.body.style.overflow).toBe('hidden');
    expect(host.textContent).toContain('Notas de tarefas');
    expect(host.textContent).not.toContain('Sem nota');
    expect(JSON.parse(localStorage.getItem('nexo_pages-v1') || '[]')).toEqual([]);

    const linkedItem = host.querySelector('[aria-label="Abrir nota vinculada da tarefa Leitura diária"]');
    await act(async () => linkedItem.click());
    expect(workspace.className).toContain('editorOpen');
    expect(document.body.style.overflow).toBe('hidden');
    expect(host.querySelector('[aria-label="Título da tarefa"]')?.value).toBe('Leitura diária');
    expect(host.textContent).toContain('#leitura');
    expect(host.textContent).toContain('#diario');
    const editable = host.querySelector('[contenteditable="true"][data-block-id]');
    const handle = host.querySelector("button[aria-label^='Estilizar bloco']");
    const toggleHandles = host.querySelector("button[aria-label='ocultar seis pontos']");
    expect(toggleHandles).not.toBeNull();
    await act(async () => toggleHandles.click());
    expect(toggleHandles.getAttribute('aria-pressed')).toBe('true');
    expect(handle.className).toContain('handleHidden');
    expect(editable.textContent).toBe('Nota canônica inicial');

    await act(async () => {
      editable.textContent = 'Nota atualizada pelo espaço pessoal';
      editable.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => host.querySelector('[aria-label="Voltar para páginas"]').click());

    const savedItems = JSON.parse(localStorage.getItem('nexo_plan-items'));
    expect(savedItems[0]).toMatchObject({ id: task.id, title: task.title, notes: 'Nota atualizada pelo espaço pessoal' });
    expect(savedItems[1].notes).toBe('  ');
    expect(JSON.parse(localStorage.getItem('nexo_pages-v1') || '[]')).toEqual([]);
    expect(document.body.style.overflow).toBe('hidden');
    await act(async () => root.unmount());
    root = undefined;
    expect(document.body.style.overflow).toBe(originalOverflow);
  });
  it('cria páginas offline e mantém as notas das tarefas intactas', async () => {
    const taskNotes = JSON.stringify([{ id: 'task-1', notes: 'nota existente' }]);
    localStorage.setItem('nexo_plan-items', taskNotes);
    await renderPages();

    await act(async () => host.querySelector('button').click());

    const savedPages = JSON.parse(localStorage.getItem('nexo_pages-v1'));
    expect(savedPages).toHaveLength(1);
    expect(savedPages[0]).toMatchObject({ title: 'Sem título', content: '' });
    expect(localStorage.getItem('nexo_plan-items')).toBe(taskNotes);
    expect(host.querySelector('[aria-label="Título da página"]')).not.toBeNull();

    await act(async () => host.querySelector('[aria-label="Voltar para páginas"]').click());
    const search = host.querySelector('[aria-label="Buscar documentos pessoais"]');
    await act(async () => {
      search.value = 'sem título';
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.textContent).toContain('Sem título');
  });

  it('aplica corpo 10px à lista do guia existente ao abrir o espaço pessoal', async () => {
    const guideTask = createEditorGuideTask();
    delete guideTask.noteBlockStyles;
    localStorage.setItem('nexo_plan-items', JSON.stringify([guideTask]));
    await renderPages({ routeMode: true });

    await act(async () => host.querySelector('[aria-label^="Abrir nota vinculada da tarefa"]').click());

    const firstBullet = host.querySelector("[data-block-type='bullet'] [contenteditable='true'][data-block-id]");
    expect(firstBullet?.style.fontSize).toBe('10px');
  });

  it('importa Markdown como nova página sem substituir páginas existentes', async () => {
    localStorage.setItem('nexo_pages-v1', JSON.stringify([
      { id: 'existing', title: 'Minha página', content: 'preservado' },
    ]));
    await renderPages();
    const input = host.querySelector('input[type="file"]');
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [{ name: 'rascunho-local.md', size: 12, text: async () => '# Uma ideia' }],
    });

    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const savedPages = JSON.parse(localStorage.getItem('nexo_pages-v1'));
    expect(savedPages).toHaveLength(2);
    expect(savedPages[0]).toMatchObject({ title: 'Minha página', content: 'preservado' });
    expect(savedPages[1]).toMatchObject({ title: 'rascunho local', content: '# Uma ideia' });
    expect(host.textContent).toContain('Arquivo Markdown importado como uma nova página.');
  });

  it('exporta o título atual do rascunho antes do autosave', async () => {
    localStorage.setItem('nexo_pages-v1', JSON.stringify([
      { id: 'page-1', title: 'Original', content: '# Conteúdo', noteBlockStyles: [] },
    ]));
    const urlApi = { createObjectURL: vi.fn(() => 'blob:nexo-page'), revokeObjectURL: vi.fn() };
    vi.stubGlobal('URL', urlApi);
    let downloadedName = '';
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function mockClick() {
      downloadedName = this.download;
    });
    await renderPages();
    await act(async () => host.querySelector('nav[aria-label="Documentos pessoais"] button').click());

    const title = host.querySelector('[aria-label="Título da página"]');
    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    await act(async () => {
      setValue.call(title, 'Título em edição');
      title.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => host.querySelector('[aria-label="Exportar página como Markdown"]').click());

    expect(downloadedName).toBe('titulo-em-edicao.md');
    expect(urlApi.createObjectURL).toHaveBeenCalledOnce();
    expect(urlApi.createObjectURL.mock.calls[0][0].type).toBe('text/markdown;charset=utf-8');
    click.mockRestore();
    vi.unstubAllGlobals();
  });

});
