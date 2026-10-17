import { describe, expect, it } from 'vitest';
import { attentionConsistency } from '../attentionConsistency.js';

const now = new Date(2026, 9, 17, 12);
const stamp = (day) => new Date(2026, 9, day, 9).getTime();

describe('attentionConsistency', () => {
  it('não trata notas ausentes como zero e ignora descansos', () => {
    const result = attentionConsistency([
      { timestamp: stamp(16), duration: 600, rating: null },
      { timestamp: stamp(17), duration: 1200, rating: 5 },
      { timestamp: stamp(17), duration: 300, rating: 1, category: 'Descanso' },
    ], 7, now);

    expect(result.activeDays).toBe(2);
    expect(result.sessionCount).toBe(2);
    expect(result.ratedSessions).toBe(1);
    expect(result.averageRating).toBe(5);
    expect(result.currentStreak).toBe(2);
  });

  it('não inclui sessões futuras e aceita período vazio', () => {
    const result = attentionConsistency([{ timestamp: stamp(18), duration: 1200 }], 7, now);

    expect(result.sessionCount).toBe(0);
    expect(result.averageRating).toBeNull();
  });

  it('rejeita períodos não suportados', () => {
    expect(() => attentionConsistency([], 1, now)).toThrow();
  });
});
