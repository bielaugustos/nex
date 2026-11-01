import { describe, expect, it } from 'vitest';
import {
  applyFilters, createPlanItem, filterAndSortPlan, planProgress, summarizePlan, weekDates,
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

  it('aplica filtros de período, status, prioridade, busca e tempo', () => {
    const items = [
      createPlanItem({ id: 'a', title: 'Reunião Médica', date: '2026-10-19', targetMinutes: 15, priority: 'alta' }),
      createPlanItem({ id: 'b', title: 'Ler relatório', date: '2026-10-20', targetMinutes: 30, priority: 'baixa' }),
      createPlanItem({ id: 'c', title: 'Concluído', date: '2026-10-20', targetMinutes: 10, priority: 'media', completed: true }),
    ];

    expect(applyFilters(items, {
      date: '2026-10-20',
      period: 'semana',
      status: 'pendentes',
      priority: [],
      maxMinutes: 20,
      q: 'medica',
      sort: { key: 'prioridade', dir: 'asc' },
    }).map((item) => item.id)).toEqual(['a']);
    expect(applyFilters(items, {
      date: '2026-10-19',
      period: 'semana',
      status: 'pendentes',
      priority: ['alta', 'media'],
      maxMinutes: null,
      q: 'medica',
      sort: { key: 'nome', dir: 'asc' },
    }).map((item) => item.id)).toEqual(['a']);
  });

  it('filtra todas as atividades vinculadas ao foco', () => {
    const items = [
    createPlanItem({ id: 'a', title: 'A', date: '2026-10-20', targetMinutes: 15, priority: 'alta' }),
    createPlanItem({ id: 'b', title: 'B', date: '2026-10-20', targetMinutes: 15, priority: 'media' }),
    createPlanItem({ id: 'c', title: 'C', date: '2026-10-20', targetMinutes: 15, priority: 'baixa' }),
    ];

    expect(applyFilters(items, {
    date: '2026-10-20',
    status: 'vinculadas',
    linkedIds: ['a', 'c'],
    }).map((item) => item.id)).toEqual(['a', 'c']);
  });

  it('ordena de forma estável e considera a semana iniciando na segunda', () => {
    const items = [
      createPlanItem({ id: 'a', title: 'Álgebra', date: '2026-10-17', targetMinutes: 20, priority: 'media' }),
      createPlanItem({ id: 'b', title: 'Algebra', date: '2026-10-18', targetMinutes: 20, priority: 'media' }),
    ];
    expect(applyFilters(items, {
      date: '2026-10-17',
      period: 'semana',
      status: 'todas',
      priority: [],
      maxMinutes: null,
      q: '',
      sort: { key: 'nome', dir: 'asc' },
    }).map((item) => item.id)).toEqual(['a', 'b']);
  });
});
