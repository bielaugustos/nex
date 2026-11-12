import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import FocusHome from './FocusHome.jsx';

const render = (props) => renderToStaticMarkup(React.createElement(FocusHome, props));
const session = { id: 's1', timestamp: Date.now() - 3600000, title: 'x', category: 'Estudo', minutes: 25, rating: null };

describe('FocusHome', () => {
  it('mostra o estado vazio sem sessões', () => {
    const html = render({ sessions: [], modes: ['Leve'], mode: 'Leve' });
    expect(html).toContain('focus-home-empty');
    expect(html).not.toContain('focus-home-carousel');
  });

  it('mostra banner de revisão e métricas com sessões não revisadas', () => {
    const html = render({ sessions: [session], modes: ['Leve'], mode: 'Leve', onReview: () => {} });
    expect(html).toContain('focus-home-banner');
    expect(html).toContain('focus-home-carousel');
  });

  it('oculta o hero durante uma sessão ativa', () => {
    const html = render({ active: true, sessions: [session], modes: [], mode: '' });
    expect(html).not.toContain('focus-home-hero');
    expect(html).not.toContain('focus-home-banner');
  });

  it('renderiza com sessões e props estranhas sem lançar', () => {
    const odd = [null, undefined, {}, { timestamp: NaN }, { timestamp: Date.now() + 1e12, category: 'x' }];
    const many = Array.from({ length: 3000 }, (_, i) => ({ ...session, id: `s${i}`, timestamp: Date.now() - i * 60000 }));
    expect(() => render({ sessions: odd, modes: [], mode: '' })).not.toThrow();
    expect(() => render({ sessions: many, modes: ['Leve'], mode: 'Leve' })).not.toThrow();
    expect(() => render({ sessions: null, modes: null, mode: undefined })).not.toThrow();
  });
});
