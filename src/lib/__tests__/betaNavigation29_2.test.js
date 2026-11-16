// @vitest-environment happy-dom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import BottomNav from '../../components/BottomNav.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root;
let host;

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  host?.remove();
  root = null;
  host = null;
});

function mount(element) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  return act(async () => root.render(element));
}

describe('Etapa 29.2 — navegação integrada por teclado', () => {
  it('mantém uma página ativa e alterna por clique', async () => {
    const onChange = vi.fn();
    await mount(React.createElement(BottomNav, { tab: 'Foco', setTab: onChange }));
    const buttons = [...host.querySelectorAll('nav button')];

    expect(buttons).toHaveLength(5);
    expect(host.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    await act(async () => buttons[2].click());
    expect(onChange).toHaveBeenCalledWith('Notas');
  });

  it('move o foco com setas, Home e End sem trocar de página', async () => {
    const onChange = vi.fn();
    await mount(React.createElement(BottomNav, { tab: 'Foco', setTab: onChange }));
    const buttons = [...host.querySelectorAll('nav button')];

    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', {
      key: 'ArrowRight', bubbles: true, cancelable: true,
    }));
    expect(document.activeElement).toBe(buttons[1]);
    expect(onChange).not.toHaveBeenCalled();

    buttons[1].dispatchEvent(new KeyboardEvent('keydown', {
      key: 'End', bubbles: true, cancelable: true,
    }));
    expect(document.activeElement).toBe(buttons[4]);

    buttons[4].dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Home', bubbles: true, cancelable: true,
    }));
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('usa o botão primário da navbar para voltar da tela de hoje', async () => {
    const onBack = vi.fn();
    await mount(React.createElement(BottomNav, {
      tab: 'Foco',
      setTab: vi.fn(),
      focusOrganizationView: 'today',
      onFocusBack: onBack,
    }));

    const backButton = host.querySelector('.top-nav-plus');
    expect(backButton.getAttribute('aria-label')).toBe('Voltar para foco');
    expect(backButton.querySelector('svg')).not.toBeNull();
    await act(async () => backButton.click());
    expect(onBack).toHaveBeenCalledOnce();
  });
});
