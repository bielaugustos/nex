import { describe, expect, it } from 'vitest';
import { reviewMetrics, reviewPeriod, saveReview } from '../periodReviews.js';

describe('revisões periódicas', () => {
  const now = new Date(2026, 9, 17, 12);

  it('semana começa segunda e termina na segunda seguinte', () => {
    const period = reviewPeriod('week', 0, now);
    expect(new Date(period.start).getDay()).toBe(1);
    expect(new Date(period.end).getDay()).toBe(1);
    expect(period.end - period.start).toBe(7 * 86400000);
  });

  it('mês anterior não inclui o atual', () => {
    const period = reviewPeriod('month', -1, now);
    expect(new Date(period.start).getMonth()).toBe(8);
    expect(new Date(period.end).getMonth()).toBe(9);
  });

  it('descanso e sessões futuras não contam', () => {
    const period = reviewPeriod('week', 0, now);
    const sessions = [
      { timestamp: period.start + 1000, actualSeconds: 1200, category: 'Estudo' },
      { timestamp: period.start + 2000, actualSeconds: 300, category: 'Descanso' },
      { timestamp: period.end + 1000, actualSeconds: 300, category: 'Estudo' },
    ];
    expect(reviewMetrics(sessions, [], period)).toMatchObject({ seconds: 1200, sessions: 1, activeDays: 1 });
  });

  it('salva edição sem duplicar e mantém revisões de outros períodos', () => {
    const period = reviewPeriod('month', 0, now);
    const first = saveReview([], period, { worked: 'Bem' }, 100);
    const second = saveReview(first, period, { worked: 'Melhor' }, 200);
    expect(second).toHaveLength(1);
    expect(second[0].worked).toBe('Melhor');
    expect(second[0].updatedAt).toBe(200);
  });

  it('rejeita texto vazio e período futuro', () => {
    expect(() => saveReview([], reviewPeriod('week', 0, now), {})).toThrow();
    expect(() => reviewPeriod('week', 1, now)).toThrow();
  });
});
