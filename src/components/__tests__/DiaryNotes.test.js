import React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DiaryNotes from '../../features/diary/DiaryNotes.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root;
let container;

const entry = {
  id: 'entry-1',
  title: 'Planejamento',
  body: 'Organizar o próximo ciclo.',
  timestamp: 1_700_000_000_000,
};

async function renderNotes(props) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(React.createElement(DiaryNotes, props));
  });
}

afterEach(async () => {
  if (root) {
    await act(async () => root.unmount());
  }
  container?.remove();
  root = undefined;
  container = undefined;
});

describe('DiaryNotes', () => {
  it('saves an edited note and signals the calendar return flow', async () => {
    const setEntries = vi.fn();
    const onEditingChange = vi.fn();
    const onSaved = vi.fn();

    await renderNotes({
      entries: [entry],
      setEntries,
      editingEntry: entry,
      onEditingChange,
      onSaved,
    });

    await act(async () => {
      const textarea = container.querySelector('textarea');
      textarea.value = 'Mensagem editada.';
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      container.querySelector('form').dispatchEvent(new Event('submit', {
        bubbles: true,
        cancelable: true,
      }));
    });

    expect(setEntries).toHaveBeenCalledOnce();
    expect(setEntries.mock.calls[0][0]([entry])).toEqual([{
      ...entry,
      updatedAt: expect.any(Number),
    }]);
    expect(onEditingChange).toHaveBeenCalledWith(null);
    expect(onSaved).toHaveBeenCalledOnce();
    expect(container.querySelector('textarea')).not.toBeNull();
  });

  it('signals the calendar return flow when editing is cancelled', async () => {
    const onEditingChange = vi.fn();
    const onEditingCancelled = vi.fn();

    await renderNotes({
      entries: [entry],
      setEntries: vi.fn(),
      editingEntry: entry,
      onEditingChange,
      onEditingCancelled,
    });

    await act(async () => {
      [...container.querySelectorAll('button')]
        .find((button) => button.textContent === 'cancelar edição')
        .click();
    });

    expect(onEditingChange).toHaveBeenCalledWith(null);
    expect(onEditingCancelled).toHaveBeenCalledOnce();
    expect(container.querySelector('textarea')).not.toBeNull();
  });
});
