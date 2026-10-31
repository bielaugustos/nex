import { describe, it, expect } from 'vitest';
import {
  breakSeconds,
  canBeginPlannedBreak,
  nextCycleAfterFocus,
  normalizeRoutine,
  plannedBreakMinutes,
  ROUTINE_PRESETS,
} from '../focusCycle.js';

describe('ciclos de foco e descanso', () => {
  it('converte minutos válidos para segundos', () => {
    expect(breakSeconds(5)).toBe(300);
  });

  it('rejeita descanso inválido', () => {
    expect(() => breakSeconds(0)).toThrow();
    expect(() => breakSeconds(61)).toThrow();
  });

  it('conta apenas foco registrado', () => {
    const cycle = { enabled: true, phase: 'focus', completedFocus: 0 };
    expect(nextCycleAfterFocus(cycle, 0).completedFocus).toBe(0);
    expect(nextCycleAfterFocus(cycle, 90).completedFocus).toBe(1);
    expect(nextCycleAfterFocus(cycle, 90).pendingBreak).toBe(true);
  });

  it('fecha a sequência e permite iniciar uma nova após a pausa longa', () => {
    const cycle = {
      enabled: true,
      phase: 'focus',
      completedFocus: 3,
      routine: ROUTINE_PRESETS.classic,
    };

    expect(nextCycleAfterFocus(cycle, 90)).toMatchObject({
      completedFocus: 4,
      pendingBreak: true,
    });
  });

  it('reinicia a contagem ao fechar sequência sem pausa longa', () => {
    const cycle = {
      enabled: true,
      phase: 'focus',
      completedFocus: 2,
      routine: { ...ROUTINE_PRESETS.regular, longBreakMinutes: 0 },
    };

    expect(nextCycleAfterFocus(cycle, 90)).toMatchObject({
      completedFocus: 0,
      pendingBreak: false,
    });
  });

  it('calcula descansos curtos e longos por modelo', () => {
    expect(plannedBreakMinutes({
      routine: ROUTINE_PRESETS.classic,
      completedFocus: 1,
    })).toBe(5);
    expect(plannedBreakMinutes({
      routine: ROUTINE_PRESETS.classic,
      completedFocus: 4,
    })).toBe(15);
    expect(plannedBreakMinutes({
      routine: ROUTINE_PRESETS.extended,
      completedFocus: 3,
    })).toBe(20);
  });

  it('normaliza ciclos legados sem rotina', () => {
    expect(normalizeRoutine()).toEqual({
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      focusCount: 4,
    });
  });

  it('limita a sequência a dez focos', () => {
    expect(normalizeRoutine({ ...ROUTINE_PRESETS.classic, focusCount: 10 }).focusCount).toBe(10);
    expect(() => normalizeRoutine({ ...ROUTINE_PRESETS.classic, focusCount: 11 })).toThrow();
  });

  it('permite iniciar apenas o descanso pendente e consumível', () => {
    const cycle = {
      enabled: true,
      phase: 'focus',
      pendingBreak: true,
    };
    const idleTimer = { running: false, paused: false, elapsed: 0 };
    expect(canBeginPlannedBreak(cycle, idleTimer)).toBe(true);
    expect(canBeginPlannedBreak({ ...cycle, pendingBreak: false }, idleTimer)).toBe(false);
    expect(canBeginPlannedBreak(cycle, { ...idleTimer, running: true })).toBe(false);
  });
});
