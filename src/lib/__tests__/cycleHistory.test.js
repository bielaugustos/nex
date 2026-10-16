import { describe, expect, it } from 'vitest';
import {
  appendCycleEvent, createCycleEvent, cycleHistorySummary, normalizeCycleHistory,
} from '../cycleHistory.js';

describe('histórico de ciclos', () => {
  it('mantém descansos separados dos focos e contabiliza interrupções', () => {
    const events = [
      createCycleEvent({ id: 'f1', type: 'focus', status: 'completed', actualSeconds: 1500, plannedSeconds: 1500 }),
      createCycleEvent({ id: 'b1', type: 'break', status: 'completed', actualSeconds: 300, plannedSeconds: 300 }),
      createCycleEvent({ id: 'b2', type: 'break', status: 'interrupted', actualSeconds: 80, plannedSeconds: 300 }),
    ];

    expect(cycleHistorySummary(events)).toMatchObject({
      focusCount: 1,
      completedBreaks: 1,
      interruptedBreaks: 1,
      breakSeconds: 380,
    });
  });

  it('não duplica evento da mesma sessão', () => {
    const event = createCycleEvent({ id: 'b1', type: 'break', status: 'completed', actualSeconds: 300 });
    expect(appendCycleEvent([event], event)).toHaveLength(1);
  });

  it('normaliza, remove eventos inválidos e limita o histórico', () => {
    const history = normalizeCycleHistory([
      { id: 'valid', type: 'focus', status: 'completed', actualSeconds: 10 },
      { id: 'valid', type: 'break', status: 'completed', actualSeconds: 20 },
      { id: 'invalid', type: 'other', status: 'completed' },
    ]);

    expect(history).toHaveLength(1);
    expect(history[0].actualSeconds).toBe(10);
  });

  it('rejeita estados desconhecidos', () => {
    expect(() => createCycleEvent({ id: 'x', type: 'break', status: 'unknown' })).toThrow();
  });
});
