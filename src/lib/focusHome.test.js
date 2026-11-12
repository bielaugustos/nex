import { describe, expect, it } from 'vitest';
import { countUnreviewedSessions, firstName, formatFocusHours, goalProgress, greetingForHour, normalizeDailyGoalMinutes, recentSessions, summarizeActivities } from './focusHome.js';

describe('focusHome', () => {
  it('escolhe a saudação pela hora', () => {
    expect(greetingForHour(3)).toBe('boa madrugada');
    expect(greetingForHour(9)).toBe('bom dia');
    expect(greetingForHour(15)).toBe('boa tarde');
    expect(greetingForHour(21)).toBe('boa noite');
  });

  it('conta sessões recentes sem nota e sem avaliação', () => {
    const now = Date.UTC(2026, 0, 10);
    const day = 24 * 60 * 60 * 1000;
    const sessions = [
      { timestamp: now - day, note: '', rating: null },
      { timestamp: now - day, note: 'ok', rating: null },
      { timestamp: now - day, note: '', rating: 4 },
      { timestamp: now - 10 * day, note: '', rating: null },
    ];
    expect(countUnreviewedSessions(sessions, 7, now)).toBe(1);
    expect(countUnreviewedSessions([{ timestamp: now, note: '', rating: null, reviewedAt: now }], 7, now)).toBe(0);
    expect(countUnreviewedSessions(undefined)).toBe(0);
  });

  it('limita o progresso da meta entre 0 e 1', () => {
    expect(goalProgress(2, 4)).toBe(0.5);
    expect(goalProgress(9, 4)).toBe(1);
    expect(goalProgress(-1, 4)).toBe(0);
    expect(goalProgress(NaN, 4)).toBe(0);
  });

  it('resume atividades por categoria com selo', () => {
    const now = new Date(2026, 0, 10, 12);
    const sessions = [
      { category: 'Estudo', timestamp: new Date(2026, 0, 10, 9).getTime(), actualSeconds: 1800 },
      { category: 'Estudo', timestamp: new Date(2026, 0, 8).getTime(), minutes: 30 },
      { category: 'Escrita', timestamp: new Date(2026, 0, 8).getTime(), minutes: 15 },
    ];
    const goals = [{ name: 'Estudo', color: '#3b82f6' }, { name: 'Escrita' }, { name: 'Fundação' }];
    const [estudo, escrita, fundacao] = summarizeActivities(sessions, goals, now);
    expect(estudo).toMatchObject({ count: 2, hours: 1, badge: 'HOJE' });
    expect(escrita).toMatchObject({ count: 1, badge: '' });
    expect(fundacao).toMatchObject({ count: 0, badge: 'NOVO' });
    expect(summarizeActivities(null, null)).toEqual([]);
    expect(summarizeActivities([], goals)[0].badge).toBe('');
  });

  it('lista as sessões mais recentes', () => {
    const sessions = [{ id: 1, timestamp: 10 }, { id: 2, timestamp: 30 }, { id: 3, timestamp: 20 }, { id: 4, timestamp: 5 }, null];
    expect(recentSessions(sessions, 3).map((s) => s.id)).toEqual([2, 3, 1]);
    expect(recentSessions(undefined)).toEqual([]);
  });

  it('normaliza a meta diária salva', () => {
    expect(normalizeDailyGoalMinutes(undefined)).toBe(240);
    expect(normalizeDailyGoalMinutes('abc')).toBe(240);
    expect(normalizeDailyGoalMinutes(10)).toBe(30);
    expect(normalizeDailyGoalMinutes(5000)).toBe(720);
    expect(normalizeDailyGoalMinutes(90)).toBe(90);
  });

  it('usa só o primeiro nome do perfil', () => {
    expect(firstName({ name: '  Maria Souza ' })).toBe('maria');
    expect(firstName({})).toBe('');
    expect(firstName(null)).toBe('');
  });

  it('formata horas de foco', () => {
    expect(formatFocusHours(0)).toBe('0min');
    expect(formatFocusHours(2 + 10 / 60)).toBe('2h10');
    expect(formatFocusHours(undefined)).toBe('0min');
  });

  it('suporta listas enormes e sessões malformadas sem lançar', () => {
    const now = new Date('2026-05-10T12:00:00');
    const junk = [null, undefined, 0, 'x', [], {}, { category: 'A', timestamp: NaN, actualSeconds: NaN, minutes: 'abc' },
      { category: 'A', timestamp: null, minutes: -5 }, { category: 'A', timestamp: now.getTime() + 9e12, minutes: 10 }];
    const big = Array.from({ length: 5000 }, (_, i) => ({ category: 'A', timestamp: now.getTime() - i * 1000, actualSeconds: 60 }));
    const goals = [null, undefined, 'x', { name: 'A', color: '#fff' }, { name: 'B' }];
    const result = summarizeActivities([...junk, ...big], goals, now);
    expect(result.map((item) => item.name)).toEqual(['A', 'B']);
    expect(result[0].count).toBe(5003);
    expect(Number.isFinite(result[0].hours)).toBe(true);
    expect(result[0].hours).toBeCloseTo((5000 + 10) / 60, 5);
    expect(summarizeActivities(null, null)).toEqual([]);
    expect(summarizeActivities('x', [{ name: 'A' }], 'lixo')[0].count).toBe(0);
  });

  it('recentSessions ignora timestamps inválidos e mantém as mais novas primeiro', () => {
    const list = [null, { id: 'a', timestamp: null }, { id: 'b', timestamp: '' }, { id: 'c', timestamp: NaN },
      { id: 'd', timestamp: 100 }, { id: 'e', timestamp: '300' }, { id: 'f', timestamp: 200 }];
    expect(recentSessions(list).map((item) => item.id)).toEqual(['e', 'f', 'd']);
    expect(recentSessions(list, -1)).toEqual([]);
    expect(recentSessions(list, NaN)).toHaveLength(3);
    expect(recentSessions({ length: 3 })).toEqual([]);
  });

  it('contagem de não revisadas tolera itens quebrados e datas futuras', () => {
    const now = Date.now();
    const list = [null, undefined, {}, { timestamp: NaN }, { timestamp: now - 1000, note: { x: 1 } },
      { timestamp: now + 1e12 }, { timestamp: now - 1000, rating: 0 }, { timestamp: now - 1000, reviewedAt: 5 }];
    expect(countUnreviewedSessions(list, 7, now)).toBe(1);
    expect(countUnreviewedSessions(Array.from({ length: 5000 }, () => ({ timestamp: now })), 7, now)).toBe(5000);
    expect(normalizeDailyGoalMinutes(NaN)).toBe(240);
    expect(goalProgress(Infinity)).toBe(0);
  });
});
