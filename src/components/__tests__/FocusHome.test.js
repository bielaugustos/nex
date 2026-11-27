import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FocusHome from '../FocusHome.jsx';
import FocusHomeMetrics from '../FocusHomeMetrics.jsx';
import { localDate } from '../../models/plan.js';
import { EDITOR_GUIDE_NOTES } from '../../lib/editorGuide.js';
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

async function renderFocusMetrics(sessions = [], props = {}) {
  host = host || document.createElement('div');
  if (!host.isConnected) document.body.appendChild(host);
  root = root || createRoot(host);
  await act(async () => {
    root.render(React.createElement(FocusHomeMetrics, { sessions, planItems: [], ...props }));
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
    expect(tasks[0].notes).toContain('guia completo do editor de texto');
    expect(tasks[0].notes).toContain('mais ações');
    expect(tasks[0].notes).toContain('redimensionar');
    expect(tasks[0].notes).toContain('exportar .md');
    expect(tasks[0].notes).toBe(tasks[0].notes.toLocaleLowerCase('pt-BR'));
    const bulletStyles = tasks[0].noteBlockStyles.filter((style) => style.type === 'bullet');
    expect(bulletStyles.length).toBeGreaterThan(0);
    expect(bulletStyles.every((style) => style.textStyle === 'p' && style.fontSize === 10)).toBe(true);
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

  describe('FocusHomeMetrics', () => {
    it('shows the active daily goal and updates it when a quick preset is tapped repeatedly', async () => {
      localStorage.setItem('nexo_focus-daily-goal', '60');
      localStorage.setItem('nexo_focus-daily-goal-confirmed', 'true');
      await renderFocusMetrics([{ timestamp: Date.now(), actualSeconds: 780 }]);

      const goalLabel = () => host.querySelector('.focus-home-goal-heading small')?.textContent;
      expect(goalLabel()).toBe('meta de hoje · 1h00');

      await act(async () => host.querySelector('.focus-home-goal-edit').click());
      const summary = () => host.querySelector('.focus-home-goal-modal .focus-home-metric-time');
      expect(summary().textContent).toContain('1h00');
      expect(summary().textContent).toContain('13 min');

      const click25MinutePreset = () => {
        const preset = Array.from(host.querySelectorAll('.focus-home-goal-presets button'))
          .find((button) => button.textContent.includes('25 min'));
        return act(async () => preset.click());
      };

      await click25MinutePreset();
      expect(goalLabel()).toBe('meta de hoje · 25min');
      expect(summary().textContent).toContain('25min');

      await click25MinutePreset();
      expect(goalLabel()).toBe('meta de hoje · 50min');
      expect(summary().textContent).toContain('50min');
    });

    it('reveals the focus page only from the quickstart start button', async () => {
      localStorage.setItem('nexo_focus-daily-goal', '60');
      const onQuickstartContinue = vi.fn();
      await renderFocusMetrics([], { onQuickstartContinue });

      const clickPreset = async () => {
        const preset = Array.from(host.querySelectorAll('.focus-home-goal-presets button'))
          .find((button) => button.textContent.includes('25 min'));
        await act(async () => preset.click());
      };
      await clickPreset();

      const setGoalButton = Array.from(host.querySelectorAll('.focus-home-goal-modal button'))
        .find((button) => button.textContent.includes('definir meta'));
      await act(async () => setGoalButton.click());
      expect(host.querySelector('.focus-home-quickstart-modal')).not.toBeNull();
      expect(onQuickstartContinue).not.toHaveBeenCalled();

      const startButton = Array.from(host.querySelectorAll('.focus-home-quickstart-modal button'))
        .find((button) => button.textContent.trim() === 'começar');
      await act(async () => startButton.click());

      expect(onQuickstartContinue).toHaveBeenCalledOnce();
    });

    it('reopens the required quickstart when the first reveal is still pending', async () => {
      localStorage.setItem('nexo_focus-daily-goal-confirmed', 'true');
      await renderFocusMetrics([], { quickstartRequired: true });

      expect(host.querySelector('.focus-home-quickstart-modal')).not.toBeNull();
      expect(host.querySelector('.focus-home-quickstart-modal .close')).toBeNull();
    });
  });

  it('replaces the previous default guide with the current editor tutorial', async () => {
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
    expect(tasks[0].notes).toBe(EDITOR_GUIDE_NOTES);
    expect(tasks[0].notes).toContain('redimensionar');
    expect(tasks[0].notes).toContain('até seis colunas');
    expect(tasks[0].noteBlockStyles.filter((style) => style.type === 'bullet')
      .every((style) => style.textStyle === 'p' && style.fontSize === 10)).toBe(true);
    expect(markdownToBlocks(tasks[0].notes, tasks[0].noteBlockStyles)
      .filter((block) => block.type === 'bullet')
      .every((block) => block.textStyle === 'p' && block.fontSize === 10)).toBe(true);
  });
});
