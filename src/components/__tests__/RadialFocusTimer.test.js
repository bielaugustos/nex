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

  it('completa um círculo a cada 12,5% do tempo', () => {
    const totalSeconds = 25 * 60;
    const segment = totalSeconds / 8;

    expect(calculateRingProgress(segment, totalSeconds, 0)).toBe(1);
    expect(calculateRingProgress(segment, totalSeconds, 1)).toBe(0);
    expect(calculateRingProgress(segment * 2, totalSeconds, 1)).toBe(1);
    expect(calculateRingProgress(segment * 4, totalSeconds, 3)).toBe(1);
    expect(calculateRingProgress(segment * 6, totalSeconds, 5)).toBe(1);
  });
});
