import { describe, expect, it } from 'vitest';
import {
  exportPlanCsv, isOverdue, monthCounts, moveToDate, nextOccurrenceDate, normalizeCapacity, postponeDate, setCompleted, toggleCompleted, weekStrip,
  addSubtask, dayLoad, groupPlanItems, monthGrid, parseQuickTask, subtaskProgress, toggleSubtask,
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

  it('preserva níveis de recuo válidos nos estilos dos blocos da nota', () => {
    const item = createPlanItem({
      ...input,
      notes: 'texto',
      noteBlockStyles: [{ type: 'p', content: 'texto', indent: 2 }],
    });
    const invalidIndent = createPlanItem({
      ...input,
      notes: 'texto',
      noteBlockStyles: [{ type: 'p', content: 'texto', indent: 9 }],
    });

    expect(item.noteBlockStyles[0]).toMatchObject({ type: 'p', content: 'texto', indent: 2 });
    expect(invalidIndent).not.toHaveProperty('noteBlockStyles');
  });

  it('preserva opacidades de fundo dentro do intervalo permitido', () => {
    const item = createPlanItem({
      ...input,
      notes: 'texto',
      noteBlockStyles: [{
        type: 'p', content: 'texto', backgroundColor: '#f97316', backgroundColorOpacity: 35,
      }],
    });
    const invalidOpacity = createPlanItem({
      ...input,
      notes: 'texto',
      noteBlockStyles: [{
        type: 'p', content: 'texto', backgroundColor: '#f97316', backgroundColorOpacity: 101,
      }],
    });

    expect(item.noteBlockStyles[0]).toMatchObject({ backgroundColor: '#f97316', backgroundColorOpacity: 35 });
    expect(invalidOpacity.noteBlockStyles[0]).not.toHaveProperty('backgroundColorOpacity');
  });

  it('preserva preto como cor de texto e fundo nos estilos das notas', () => {
    const item = createPlanItem({
      ...input,
      notes: 'texto',
      noteBlockStyles: [{
        type: 'p', content: 'texto', textColor: '#000000', backgroundColor: '#000000',
      }],
    });

    expect(item.noteBlockStyles[0]).toMatchObject({
      textColor: '#000000',
      backgroundColor: '#000000',
    });
  });

  it('aceita duração zero como sem duração e rejeita datas inválidas', () => {
    expect(createPlanItem({ ...input, targetMinutes: 0 }).targetMinutes).toBeNull();
    expect(() => createPlanItem({ ...input, targetMinutes: -1 })).toThrow();
    expect(() => createPlanItem({ ...input, date: '2026-02-30' })).toThrow();
  });

  it('permite remover duração e preserva horário em tarefas datadas', () => {
    const item = createPlanItem({ ...input, targetMinutes: '', startTime: '14:30' });
    expect(item).toMatchObject({ targetMinutes: null, startTime: '14:30' });
    expect(planProgress(item, [{ planItemId: item.id, actualSeconds: 600 }]).percent).toBe(0);
    expect(createPlanItem({ ...item, date: '', startTime: '14:30' })).not.toHaveProperty('startTime');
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

  it('interpreta texto natural na entrada rápida', () => {
    const parsed = parseQuickTask('escrever intro amanhã 25m !! #escrita', '2026-11-08');
    expect(parsed).toMatchObject({
      title: 'escrever intro', date: '2026-11-09', targetMinutes: 25, priority: 'alta', tags: ['escrita'],
    });
    expect(parseQuickTask('revisar 1h sex', '2026-11-08')).toMatchObject({ date: '2026-11-13', targetMinutes: 60, title: 'revisar' });
    expect(parseQuickTask('pagar 15/11', '2026-11-08').date).toBe('2026-11-15');
    expect(parseQuickTask('só título', '2026-11-08')).toMatchObject({ date: '2026-11-08', priority: 'media', targetMinutes: 0 });
    expect(createPlanItem({ title: 'sem duração', date: '2026-11-08', targetMinutes: 0, priority: 'media' }).targetMinutes).toBeNull();
  });

  it('agrupa por atrasadas, hoje e próximas', () => {
    const mk = (id, date, extra = {}) => createPlanItem({ id, title: id, date, targetMinutes: 10, priority: 'media', ...extra });
    const groups = groupPlanItems([mk('a', '2026-11-07'), mk('b', '2026-11-08'), mk('c', '2026-11-09'), mk('d', '2026-11-07', { completed: true })], '2026-11-08');
    expect(groups.overdue.map((i) => i.id)).toEqual(['a']);
    expect(groups.today.map((i) => i.id)).toEqual(['b']);
    expect(groups.upcoming.map((i) => i.id)).toEqual(['c']);
  });

  it('gera grade do mês, carga do dia e subtarefas', () => {
    const grid = monthGrid('2026-11-08');
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid[0][0]).toBe('2026-10-26');
    const item = createPlanItem({ id: 'x', title: 'x', date: '2026-11-08', targetMinutes: 130, priority: 'alta' });
    expect(dayLoad([item], '2026-11-08', 120)).toMatchObject({ minutes: 130, full: true });
    const added = addSubtask(item, 'passo');
    const withSub = toggleSubtask(added, added.subtasks[0].id);
    expect(subtaskProgress(withSub)).toEqual({ done: 1, total: 1 });
  });

  it('busca ignora o período e considera etiquetas', () => {
    const tagged = createPlanItem({ title: 'Ler', date: '2026-12-20', targetMinutes: 10, priority: 'baixa', tags: ['Estudo'] });
    expect(applyFilters([tagged], { date: '2026-11-08', q: 'estudo', status: 'todas' })).toHaveLength(1);
    expect(applyFilters([tagged], { date: '2026-11-08', status: 'todas' })).toHaveLength(0);
  });

  it('aceita tarefas sem data e não as marca como atrasadas', () => {
    const item = createPlanItem({ id: 'u', title: 'algum dia', date: '', targetMinutes: 10, priority: 'baixa', repeat: 'diaria' });
    expect(item.date).toBe('');
    expect(item.repeat).toBeUndefined();
    expect(isOverdue(item, '2026-11-08')).toBe(false);
    expect(groupPlanItems([item], '2026-11-08').undated).toHaveLength(1);
    expect(moveToDate(item, '2026-11-10').date).toBe('2026-11-10');
    expect(() => createPlanItem({ ...item, date: undefined })).toThrow();
    expect(() => createPlanItem({ ...item, date: '2026-11-08', repeat: 'anual' })).toThrow('Repetição inválida');
  });

  it('concluir tarefa recorrente cria a próxima ocorrência', () => {
    const base = { title: 'treinar', targetMinutes: 30, priority: 'media' };
    const daily = createPlanItem({ ...base, id: 'd', date: '2026-11-08', repeat: 'diaria', subtasks: [{ title: 'a', done: true }] });
    const done = toggleCompleted([daily], 'd');
    expect(done).toHaveLength(2);
    expect(done[0].completed).toBe(true);
    expect(done[1]).toMatchObject({ date: '2026-11-09', completed: false });
    expect(done[1].id).not.toBe('d');
    expect(done[1].subtasks[0].done).toBe(false);
    expect(toggleCompleted(done, 'd')).toHaveLength(2);
    expect(nextOccurrenceDate('2026-01-31', 'mensal')).toBe('2026-02-28');
    expect(nextOccurrenceDate('2026-11-08', 'semanal')).toBe('2026-11-15');
    const plain = createPlanItem({ ...base, id: 'p', date: '2026-11-08' });
    expect(setCompleted([plain], (item) => item.id === 'p', true)).toHaveLength(1);
  });

  it('conclui a tarefa vinculada sem alterar o status do livro', () => {
    const book = {
      id: 'book-1',
      title: 'livro',
      status: 'reading',
      progress: 42,
      currentPage: 120,
    };
    const task = {
      ...createPlanItem({
        id: 'reading-task',
        title: 'livro',
        date: '',
        targetMinutes: null,
        priority: 'media',
      }),
      book,
    };
    const completed = toggleCompleted([task], task.id)[0];

    expect(completed.completed).toBe(true);
    expect(completed.book).toMatchObject(book);
    expect(completed.book.status).toBe('reading');
  });

  it('adia, conta por mês e exporta CSV', () => {
    expect(postponeDate('amanha', '2026-11-08')).toBe('2026-11-09');
    expect(postponeDate('semana', '2026-11-08')).toBe('2026-11-15');
    const item = createPlanItem({ id: 'c', title: 'ler "com" aspas', date: '2026-11-08', targetMinutes: 10, priority: 'alta' });
    expect(monthCounts([item], 2026)[10]).toBe(1);
    expect(weekStrip([item], '2026-11-08').find((day) => day.date === '2026-11-08').count).toBe(1);
    expect(exportPlanCsv([item])).toContain('"ler ""com"" aspas"');
    expect(normalizeCapacity(5)).toBe(30);
    expect(normalizeCapacity('abc')).toBe(120);
    expect(normalizeCapacity(9999)).toBe(720);
  });
});
