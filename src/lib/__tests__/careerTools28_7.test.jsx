import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CareerToolsSection from '../../features/jobs/CareerToolsSection.jsx';

describe('Etapa 28.7 — painéis de carreira', () => {
  it('mantém o resumo visível quando recolhido', () => {
    const html = renderToStaticMarkup(
      <CareerToolsSection title="Minha organização" subtitle="2 salvas">
        <button type="button">Ver salvas</button>
      </CareerToolsSection>,
    );
    expect(html).toContain('<details');
    expect(html).toContain('Minha organização');
    expect(html).toContain('2 salvas');
    expect(html).not.toContain(' open=""');
  });

  it('abre descoberta por padrão e aceita painéis aninhados', () => {
    const html = renderToStaticMarkup(
      <CareerToolsSection title="Descoberta" defaultOpen>
        <CareerToolsSection title="Adicionar vaga" compact>
          <input aria-label="Texto da vaga" />
        </CareerToolsSection>
      </CareerToolsSection>,
    );
    expect(html).toContain('open=""');
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Texto da vaga"');
  });
});
