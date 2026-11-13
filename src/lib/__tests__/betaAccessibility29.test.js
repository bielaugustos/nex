import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BottomNav from '../../components/BottomNav.jsx';
import Toast from '../../components/Toast.jsx';

describe('Etapa 29 — acessibilidade básica', () => {
  it('identifica navegação e página ativa', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomNav, { tab: 'Foco', setTab: () => {} }),
    );
    expect(html).toContain('aria-label="Navegação principal"');
    expect(html).toContain('aria-current="page"');
    expect((html.match(/aria-current="page"/g) || [])).toHaveLength(1);
    expect((html.match(/type="button"/g) || [])).toHaveLength(6);
  });

  it('fornece botão acessível para fechar avisos', () => {
    const html = renderToStaticMarkup(
      React.createElement(Toast, { notice: 'Salvo', onDismiss: () => {} }),
    );
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-label="Fechar aviso"');
    expect(html).toContain('Salvo');
  });

  it('não renderiza aviso vazio', () => {
    expect(renderToStaticMarkup(
      React.createElement(Toast, { notice: '', onDismiss: () => {} }),
    )).toBe('');
  });
});
