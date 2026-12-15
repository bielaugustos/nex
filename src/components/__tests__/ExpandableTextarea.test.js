import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, Simulate } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import ExpandableTextarea from '../ExpandableTextarea.jsx';
import FinishSessionDialog from '../FinishSessionDialog.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let host;
let root;
async function mount(element) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(element));
}
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  host?.remove();
  root = null;
  host = null;
});
const h = React.createElement;

describe('ST-04.2 — campos expansíveis', () => {
  it('expande e recolhe sem alterar rascunho, seleção ou submeter formulário', async () => {
    const submit = vi.fn(e => e.preventDefault());
    const change = vi.fn();
    await mount(h('form', { onSubmit: submit }, h(ExpandableTextarea, {
      value: 'Texto original', onChange: change, 'aria-label': 'Notas',
    })));
    const field = host.querySelector('textarea');
    const toggle = host.querySelector('button');
    field.setSelectionRange(2, 5);
    expect(toggle.type).toBe('button');
    expect(toggle.getAttribute('aria-controls')).toBe(field.id);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await act(async () => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(parseInt(field.style.height)).toBeGreaterThanOrEqual(300);
    await act(async () => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(parseInt(field.style.height)).toBeLessThanOrEqual(240);
    expect(field.value).toBe('Texto original');
    expect([field.selectionStart, field.selectionEnd]).toEqual([2, 5]);
    expect(submit).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  });

  it('encaminha atributos e eventos e mantém valor controlado', async () => {
    const change = vi.fn();
    function Harness() {
      const [value, setValue] = React.useState('original');
      return h(ExpandableTextarea, { id: 'note-body', value, required: true,
        maxLength: 100, rows: 5, className: 'custom', onChange: e => {
          change(e.target.value); setValue(e.target.value);
        } });
    }
    await mount(h(Harness));
    const field = host.querySelector('textarea');
    expect(field.id).toBe('note-body');
    expect(field.required).toBe(true);
    expect(field.maxLength).toBe(100);
    expect(field.getAttribute('rows')).toBe('5');
    expect(field.classList.contains('custom')).toBe(true);
    field.value = 'edição sintética';
    await act(async () => Simulate.change(field));
    expect(change).toHaveBeenCalledWith('edição sintética');
    expect(field.value).toBe('edição sintética');
  });

  it('gera identificadores distintos para campos sem id explícito', async () => {
    await mount(h('div', null, h(ExpandableTextarea, { value: '', readOnly: true }),
      h(ExpandableTextarea, { value: '', readOnly: true })));
    const fields = [...host.querySelectorAll('textarea')];
    const buttons = [...host.querySelectorAll('button')];
    expect(fields[0].id).not.toBe(fields[1].id);
    fields.forEach((field, i) => expect(buttons[i].getAttribute('aria-controls')).toBe(field.id));
  });

  it('mantém reflexão opcional de sessão e não salva ao expandir', async () => {
    const save = vi.fn();
    const change = vi.fn();
    await mount(h(FinishSessionDialog, { notes: 'reflexão sintética', onNotesChange: change,
      onSave: save, onDiscard: vi.fn(), onRatingChange: vi.fn(), showTitle: false }));
    const field = host.querySelector('textarea.finish-session-notes-input');
    expect(field).not.toBeNull();
    expect(field.getAttribute('aria-label')).toBe('Reflexão opcional');
    await act(async () => host.querySelector('.nexo-expandable-textarea-toggle').click());
    expect(field.value).toBe('reflexão sintética');
    expect(save).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
    await act(async () => host.querySelector('.finish-session-notes-toggle').click());
    expect(host.querySelector('textarea')).toBeNull();
    await act(async () => host.querySelector('.finish-session-notes-toggle').click());
    expect(host.querySelector('textarea').value).toBe('reflexão sintética');
  });
});
