import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Modal from '../Modal.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

const renderModal = async (variant = 'default') => {
  await act(async () => {
    root.render(
      React.createElement(
        Modal,
        { open: true, title: 'teste', onClose: () => {}, variant },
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

describe('Modal global presentation and explicit variants', () => {
  const expectDrawer = (drawer) => {
    expect(host.querySelector('.overlay').classList.contains('overlay-drawer')).toBe(drawer);
    expect(host.querySelector('.dialog').classList.contains('dialog-drawer')).toBe(drawer);
    expect(host.querySelector('[role="dialog"]').getAttribute('aria-modal')).toBe('true');
  };

  it('uses the centered box by default', async () => {
    await renderModal();
    expectDrawer(false);
  });

  it('uses the drawer when the global preference is set to drawer', async () => {
    localStorage.setItem('nexo_new-focus-presentation', JSON.stringify('drawer'));
    await renderModal();
    expectDrawer(true);
  });

  it('honors an explicit drawer even with the default centered preference', async () => {
    localStorage.setItem('nexo_new-focus-presentation', JSON.stringify('modal'));
    await renderModal('drawer');
    expectDrawer(true);
  });

  it('honors an explicit centered modal even with the drawer preference', async () => {
    localStorage.setItem('nexo_new-focus-presentation', JSON.stringify('drawer'));
    await renderModal('modal');
    expectDrawer(false);
  });
});
