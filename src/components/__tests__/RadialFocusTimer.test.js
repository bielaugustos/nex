import { describe, expect, it } from 'vitest';
import { calculateRingProgress } from '../RadialFocusTimer.jsx';

describe('calculateRingProgress', () => {
  [1, 5, 25, 60].forEach((minutes) => {
    it(`completa os oito círculos para ${minutes} minutos`, () => {
      const totalSeconds = minutes * 60;
      expect(calculateRingProgress(totalSeconds, totalSeconds, 0)).toBe(1);
      expect(calculateRingProgress(totalSeconds, totalSeconds, 7)).toBe(1);
    });
  });

  it('não exibe círculos no início', () => {
    expect(calculateRingProgress(0, 1500, 0)).toBe(0);
    expect(calculateRingProgress(0, 1500, 7)).toBe(0);
  });

  it('preenche os oito anéis simultaneamente com início escalonado', () => {
    const totalSeconds = 25 * 60;
    expect(calculateRingProgress(0.06, totalSeconds, 0)).toBeGreaterThan(0);
    expect(calculateRingProgress(0.06, totalSeconds, 1)).toBe(0);
    expect(calculateRingProgress(0.83, totalSeconds, 7)).toBe(0);
    const progress = Array.from({ length: 8 }, (_, index) =>
      calculateRingProgress(totalSeconds / 8, totalSeconds, index),
    );
    for (const value of progress) {
      expect(value).toBeGreaterThan(0);
      expect(value).toBeLessThan(1);
      expect(value).toBeCloseTo(0.125, 2);
    }
    for (let i = 1; i < progress.length; i++) {
      expect(progress[i]).toBeLessThan(progress[i - 1]);
    }
  });

  it('mantém progresso monotônico, limitado e completa todos os anéis no fim', () => {
    const totalSeconds = 1500;
    for (let index = 0; index < 8; index++) {
      const progress = [-1, 0, 1, 375, 750, 1125, 1499, 1500, 1501].map(
        (elapsed) => calculateRingProgress(elapsed, totalSeconds, index),
      );
      expect(progress[0]).toBe(0);
      expect(progress[7]).toBe(1);
      expect(progress[8]).toBe(1);
      for (let i = 1; i < progress.length; i++) {
        expect(progress[i]).toBeGreaterThanOrEqual(progress[i - 1]);
        expect(progress[i]).toBeLessThanOrEqual(1);
      }
    }
  });
});
