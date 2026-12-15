import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LinkSimple } from '@phosphor-icons/react';
import BottomNav, { GlassLinksIcon as LegacyGlassLinksIcon } from '../BottomNav.jsx';
import { GlassLinksIcon } from '../GlassLinksIcon.jsx';

describe('ST-03 — contrato GlassLinksIcon', () => {
  it('preserva o export legado como a mesma função', () => {
    expect(LegacyGlassLinksIcon).toBe(GlassLinksIcon);
  });

  it('preserva classes, tamanho, peso e semântica decorativa', () => {
    const expected = renderToStaticMarkup(React.createElement('span', {
      className: 'top-nav-glass-icon top-nav-glass-links-icon',
      'aria-hidden': 'true',
    }, React.createElement(LinkSimple, { size: 22, weight: 'bold', 'aria-hidden': 'true' })));
    expect(renderToStaticMarkup(React.createElement(GlassLinksIcon))).toBe(expected);
  });

  it('mantém o ícone dentro do botão Links e o rótulo acessível', () => {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(React.createElement(BottomNav, {
      tab: 'Links', setTab: () => {},
    }));
    const button = host.querySelector('button.glass-links-nav-item');
    expect(button).not.toBeNull();
    expect(button.getAttribute('aria-current')).toBe('page');
    expect(button.querySelector('.nav-label').textContent).toBe('Links');
    const icon = button.querySelector('.top-nav-glass-links-icon');
    expect(icon).not.toBeNull();
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelector('svg')).not.toBeNull();
  });
});
