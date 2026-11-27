import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import NoteEditor from '../NoteEditor.jsx';
import { createPlanItem } from '../../models/plan.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let host;

async function renderNoteEditor(onClose = () => {}) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root.render(React.createElement(NoteEditor, { taskId: 'plan-1', onClose }));
  });
}

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  host?.remove();
  localStorage.clear();
  root = undefined;
  host = undefined;
});

describe('NoteEditor block style persistence', () => {
  it('saves block colors locally and restores them when reopening the editor', async () => {
    const task = createPlanItem({
      id: 'plan-1',
      title: 'Notas',
      notes: '**texto**',
      date: '',
      targetMinutes: null,
      priority: 'media',
    });
    const onClose = vi.fn();
    localStorage.setItem('nexo_plan-items', JSON.stringify([task]));
    await renderNoteEditor(onClose);

    await act(async () => {
      host.querySelector("button[aria-label^='Escolher estilo para']").click();
    });
    await act(async () => {
      host.querySelector("button[aria-label='Cor do texto Vermelho']").click();
    });
    await act(async () => {
      host.querySelector("button[aria-label='Cor de fundo Azul escuro']").click();
    });
    await act(async () => {
      host.querySelector("button[aria-label='Fechar editor']").click();
    });

    expect(onClose).toHaveBeenCalledOnce();
    const savedItems = JSON.parse(localStorage.getItem('nexo_plan-items'));
    expect(savedItems[0].noteBlockStyles[0]).toMatchObject({
      type: 'p',
      content: '**texto**',
      textColor: '#ef4444',
      backgroundColor: '#1d3040',
    });

    await act(async () => root.unmount());
    root = undefined;
    host.remove();
    host = undefined;
    await renderNoteEditor();

    const block = host.querySelector('[data-block-type="p"]');
    expect(block.style.backgroundColor).toBe('#1d3040');
    expect(block.querySelector('strong').parentElement.style.color).toBe('#ef4444');
  });
});
