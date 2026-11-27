import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Modal from '../Modal.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

const renderModal = async () => {
  await act(async () => {
    root.render(
      React.createElement(
        Modal,
        { open: true, title: 'teste', onClose: () => {}, variant: 'drawer' },
        React.createElement('p', null, 'conteúdo'),
      ),
    );
  });
};

beforeEach(() => {
  localStorage.clear();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  localStorage.clear();
});

describe('Modal global presentation', () => {
  it('uses the centered box by default, regardless of a requested drawer variant', async () => {
    await renderModal();

    expect(host.querySelector('.overlay').classList.contains('overlay-drawer')).toBe(false);
    expect(host.querySelector('.dialog').classList.contains('dialog-drawer')).toBe(false);
  });

  it('uses the drawer when the global preference is set to drawer', async () => {
    localStorage.setItem('nexo_new-focus-presentation', JSON.stringify('drawer'));
    await renderModal();

    expect(host.querySelector('.overlay').classList.contains('overlay-drawer')).toBe(true);
    expect(host.querySelector('.dialog').classList.contains('dialog-drawer')).toBe(true);
  });
});
