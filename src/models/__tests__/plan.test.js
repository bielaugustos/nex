import { describe, expect, it } from 'vitest';
import {
  createPlanItem, filterAndSortPlan, planProgress, summarizePlan, weekDates,
} from '../plan.js';

describe('planejamento diário e semanal', () => {
  const input = {
    title: 'Estudar React',
    date: '2026-10-17',
    targetMinutes: 40,
    priority: 'alta',
  };

  it('cria atividade válida', () => {
    expect(createPlanItem(input)).toMatchObject(input);
  });

  it('rejeita metas e datas inválidas', () => {
    expect(() => createPlanItem({ ...input, targetMinutes: 0 })).toThrow();
    expect(() => createPlanItem({ ...input, date: '2026-02-30' })).toThrow();
  });

  it('calcula progresso por segundos de sessões vinculadas', () => {
    const item = createPlanItem({ ...input, id: 'abc' });
    expect(planProgress(item, [
      { planItemId: 'abc', actualSeconds: 600 },
      { planItemId: 'other', actualSeconds: 300 },
    ]).percent).toBe(25);
  });

  it('calcula semana de segunda a domingo', () => {
    expect(weekDates('2026-10-17')).toEqual([
      '2026-10-12',
      '2026-10-13',
      '2026-10-14',
      '2026-10-15',
      '2026-10-16',
      '2026-10-17',
      '2026-10-18',
    ]);
  });

  it('filtra e ordena sem alterar a lista original', () => {
    const items = [
      createPlanItem({ id: 'a', title: 'Ler', date: '2026-10-14', targetMinutes: 30, priority: 'baixa' }),
      createPlanItem({ id: 'b', title: 'Estudar', date: '2026-10-17', targetMinutes: 60, priority: 'alta' }),
      createPlanItem({
        id: 'c', title: 'Revisar', date: '2026-10-15', targetMinutes: 25, priority: 'media', completed: true,
      }),
    ];

    expect(filterAndSortPlan(items).map((item) => item.id)).toEqual(['b', 'c', 'a']);
    expect(filterAndSortPlan(items, { status: 'overdue', today: '2026-10-17' }).map((item) => item.id))
      .toEqual(['a']);
    expect(items.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('resume situação e minutos registrados', () => {
    const items = [
      createPlanItem({ id: 'a', title: 'A', date: '2026-10-14', targetMinutes: 30, priority: 'baixa' }),
      createPlanItem({
        id: 'b', title: 'B', date: '2026-10-17', targetMinutes: 60, priority: 'alta', completed: true,
      }),
    ];

    expect(summarizePlan(items, [{ planItemId: 'b', actualSeconds: 900 }], '2026-10-17'))
      .toEqual({
        pending: 1,
        completed: 1,
        overdue: 1,
        recordedMinutes: 15,
      });
  });

  it('preserva identidade e progresso ao editar uma atividade', () => {
    const item = createPlanItem({
      id: 'plan-1', title: 'Estudar', date: '2026-10-17', targetMinutes: 60, priority: 'alta',
    });
    const edited = createPlanItem({ ...item, title: 'Estudar JS', targetMinutes: 30 });

    expect(edited.id).toBe(item.id);
    expect(planProgress(edited, [{ planItemId: item.id, actualSeconds: 900 }]).percent).toBe(50);
  });
});
