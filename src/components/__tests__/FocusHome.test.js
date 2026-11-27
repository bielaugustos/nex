import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FocusHome from '../FocusHome.jsx';
import { localDate } from '../../models/plan.js';
import { markdownToBlocks } from '../MarkdownEditor.jsx';

vi.mock('../FocusTodayTasks.jsx', () => ({ default: () => null }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let host;
const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;

async function renderFocusHome(organizationView) {
  host = host || document.createElement('div');
  if (!host.isConnected) document.body.appendChild(host);
  root = root || createRoot(host);
  await act(async () => {
    root.render(React.createElement(FocusHome, { organizationView }));
  });
}

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = () => {};
});

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  host?.remove();
  localStorage.clear();
  if (originalScrollIntoView) HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  else delete HTMLElement.prototype.scrollIntoView;
  root = undefined;
  host = undefined;
});

describe('FocusHome guide task', () => {
  it('creates one editor tutorial task when opening Today and does not duplicate it', async () => {
    localStorage.setItem('nexo_plan-items', '[]');
    await renderFocusHome('week');
    expect(JSON.parse(localStorage.getItem('nexo_plan-items'))).toEqual([]);

    await renderFocusHome('today');
    const tasks = JSON.parse(localStorage.getItem('nexo_plan-items'));
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      id: 'nexo-editor-guide-v1',
      title: 'aprender a usar o editor de texto',
      date: localDate(),
      priority: 'media',
    });
    expect(tasks[0].notes).toContain('guia rápido do editor de texto');
    expect(tasks[0].notes).toContain('mais ações');
    expect(tasks[0].notes).toBe(tasks[0].notes.toLocaleLowerCase('pt-BR'));
    expect(tasks[0].noteBlockStyles.filter((style) => style.type === 'bullet').length).toBe(7);
    expect(tasks[0].noteBlockStyles.filter((style) => style.type === 'bullet')
      .every((style) => style.textStyle === 'p' && style.fontSize === 10)).toBe(true);
    expect(markdownToBlocks(tasks[0].notes, tasks[0].noteBlockStyles)
      .filter((block) => block.type === 'bullet')
      .every((block) => block.textStyle === 'p' && block.fontSize === 10)).toBe(true);

    await renderFocusHome('week');
    await renderFocusHome('today');
    expect(JSON.parse(localStorage.getItem('nexo_plan-items'))).toHaveLength(1);
  });

  it('updates the existing guide title to lowercase without creating another task', async () => {
    localStorage.setItem('nexo_plan-items', JSON.stringify([{
      id: 'nexo-editor-guide-v1',
      title: 'Aprender a usar o editor de texto',
      date: localDate(),
      notes: 'Guia já existente',
    }]));

    await renderFocusHome('today');

    const tasks = JSON.parse(localStorage.getItem('nexo_plan-items'));
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      id: 'nexo-editor-guide-v1',
      title: 'aprender a usar o editor de texto',
      notes: 'Guia já existente',
    });
  });

  it('updates the existing guide text to lowercase without replacing edited content', async () => {
    const legacyNotes = `# Guia rápido do editor de texto

Esta nota explica os principais recursos do editor.

## Editar e formatar
- Toque ou clique no texto para editar o bloco.
- Abra **Aa** para escolher Título, Cabeçalho, Subtítulo, Corpo ou Estilo fixo.
- Selecione um trecho e use negrito, itálico, sublinhado ou tachado na barra.
- Use **Alinhar texto** para alinhar o bloco à esquerda, ao centro, à direita ou justificar.

## Organizar blocos
- Use os seis pontos ao lado de um bloco para abrir suas opções.
- Em **Mais ações**, escolha Lista, Checklist ou Citação; também é possível remover o estilo.
- Use **+** para adicionar outro bloco ao documento.

## Salvar
O indicador no cabeçalho mostra o estado do salvamento. Toque nele para salvar as alterações.`;
    localStorage.setItem('nexo_plan-items', JSON.stringify([{
      id: 'nexo-editor-guide-v1',
      title: 'aprender a usar o editor de texto',
      date: localDate(),
      notes: legacyNotes,
    }]));

    await renderFocusHome('today');

    const tasks = JSON.parse(localStorage.getItem('nexo_plan-items'));
    expect(tasks).toHaveLength(1);
    expect(tasks[0].notes).toBe(legacyNotes.toLocaleLowerCase('pt-BR'));
    expect(tasks[0].noteBlockStyles.filter((style) => style.type === 'bullet')
      .every((style) => style.textStyle === 'p' && style.fontSize === 10)).toBe(true);
    expect(markdownToBlocks(tasks[0].notes, tasks[0].noteBlockStyles)
      .filter((block) => block.type === 'bullet')
      .every((block) => block.textStyle === 'p' && block.fontSize === 10)).toBe(true);
  });
});
