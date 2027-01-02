import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { activateStorageScope } from '../../../lib/accountStorage32_3_3.js';
import BookLibrarySheet from '../BookLibrarySheet.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const book = { id: 'synthetic-book', title: 'Livro sintético', author: 'Autor de teste', status: 'reading', totalPages: 100, currentPage: 10, progress: 10 };
const otherBook = { ...book, id: 'other-book', title: 'Outro livro' };
const notes = Array.from({ length: 25 }, (_, i) => ({
  id: `synthetic-note-${i}`, title: `Sessão sintética ${i}`, bookTitle: book.title,
  note: `Reflexão sintética ${i} — 😀`, timestamp: Date.UTC(2026, 11, 30) - i * 60000, rating: 4,
}));
const originalSessions = [
  ...notes.slice().reverse(),
  { id: 'other', title: 'Sessão de outro livro', bookTitle: otherBook.title, note: 'Não pertence ao livro', timestamp: Date.UTC(2026, 11, 31) },
  { id: 'empty', title: book.title, bookTitle: book.title, note: '   ', timestamp: Date.UTC(2026, 11, 31) },
];

let host;
let root;

function button(label) {
  const element = host.querySelector(`button[aria-label="${label}"]`);
  expect(element).toBeTruthy();
  return element;
}

async function click(label) {
  await act(async () => button(label).click());
}

function articles() {
  return [...(host.querySelector('[aria-label="Notas da leitura"]')?.querySelectorAll('article') || [])];
}

beforeEach(() => {
  localStorage.clear();
  activateStorageScope('guest');
  localStorage.setItem('nexo_books-library', JSON.stringify([book, otherBook]));
  localStorage.setItem('nexo_sessions', JSON.stringify(originalSessions));
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  localStorage.clear();
  activateStorageScope('guest');
});

describe('BookLibrarySheet — histórico sintético de leitura', () => {
  it.each(['modal', 'drawer'])('preserva todas as notas, ordena e expande em %s', async (presentation) => {
    localStorage.setItem('nexo_new-focus-presentation', JSON.stringify(presentation));
    await act(async () => root.render(React.createElement(BookLibrarySheet, { open: true, onClose: () => {} })));
    expect(host.querySelector('[role="dialog"]').classList.contains('dialog-drawer')).toBe(presentation === 'drawer');
    expect(host.querySelector('[role="dialog"]').classList.contains('book-library-modal')).toBe(true);
    await click('Abrir notas de Livro sintético');
    expect(articles()).toHaveLength(notes.length);
    expect(articles().map((el) => el.querySelector('p').textContent)).toEqual(notes.map((n) => n.note));
    expect(host.textContent).not.toContain('Não pertence ao livro');
    await click('Minimizar notas da leitura');
    expect(articles()).toHaveLength(0);
    await click('Expandir notas da leitura');
    expect(articles()).toHaveLength(notes.length);
    await click('Abrir notas de Outro livro');
    expect(articles()).toHaveLength(1);
    expect(articles()[0].querySelector('p').textContent).toBe('Não pertence ao livro');
    await click('Abrir notas de Outro livro');
    expect(host.querySelector('[aria-label="Notas da leitura"]')).toBeNull();
    expect(JSON.parse(localStorage.getItem('nexo_sessions'))).toEqual(originalSessions);
  });
});
