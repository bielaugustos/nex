import { describe, expect, it } from 'vitest';
import { planTimeMetrics, summarizeTimeGoals } from '../plan.js';

const task = { id: 'a', targetMinutes: 30 };

describe('metas de tempo por atividade', () => {
  it('separa planejado, realizado e restante', () => {
    expect(planTimeMetrics(task, [{ planItemId: 'a', actualSeconds: 600 }])).toMatchObject({
      targetSeconds: 1800,
      recordedSeconds: 600,
      remainingSeconds: 1200,
      percent: 33,
      reached: false,
    });
  });

  it('não contabiliza sessões de outra atividade', () => {
    expect(planTimeMetrics(task, [{ planItemId: 'b', actualSeconds: 999 }]).recordedSeconds).toBe(0);
  });

  it('informa tempo excedente sem superar 100% na barra', () => {
    expect(planTimeMetrics(task, [{ planItemId: 'a', actualSeconds: 2400 }])).toMatchObject({
      percent: 100,
      rawPercent: 133,
      extraSeconds: 600,
      reached: true,
    });
  });

  it('ignora durações inválidas e negativas', () => {
    expect(planTimeMetrics(task, [
      { planItemId: 'a', actualSeconds: -30 },
      { planItemId: 'a', actualSeconds: 'invalido' },
    ]).recordedSeconds).toBe(0);
  });

  it('soma metas no período sem misturar atividades', () => {
    expect(summarizeTimeGoals(
      [task, { id: 'b', targetMinutes: 10 }],
      [{ planItemId: 'a', actualSeconds: 1800 }],
    )).toMatchObject({
      plannedSeconds: 2400,
      recordedSeconds: 1800,
      remainingSeconds: 600,
      reachedCount: 1,
      totalCount: 2,
    });
  });
});
