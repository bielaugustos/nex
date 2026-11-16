import { describe, expect, it } from 'vitest';
import { deriveProductivityInsights } from './productivityInsights.js';

const now = Date.parse('2026-11-14T12:00:00-03:00');
const session = (daysAgo, rating = null) => ({ timestamp: now - daysAgo * 24 * 60 * 60 * 1000, actualSeconds: 900, rating });

describe('deriveProductivityInsights', () => {
  it('distingue ausência de dados de amostra insuficiente', () => {
    expect(deriveProductivityInsights([], { now }).status).toBe('empty');
    expect(deriveProductivityInsights([session(0)], { now }).status).toBe('insufficientSample');
  });

  it('não produz insight com dados fora do período', () => {
    const result = deriveProductivityInsights([session(20), session(21), session(22)], { now });
    expect(result.status).toBe('insufficientSample');
    expect(result.insights).toEqual([]);
  });

  it('explica baixa consistência com evidência local', () => {
    const result = deriveProductivityInsights([session(0), session(0), session(1)], { now });
    expect(result.status).toBe('ready');
    expect(result.insights[0]).toMatchObject({ id: 'focus-consistency', confidence: 'medium' });
    expect(result.insights[0].evidence).toContain('2 de 7 dias');
  });

  it('não transforma rating ausente em avaliação', () => {
    const result = deriveProductivityInsights([session(0), session(1), session(2)], { now });
    expect(result.insights.some(({ id }) => id === 'focus-reflection')).toBe(false);
  });
});
