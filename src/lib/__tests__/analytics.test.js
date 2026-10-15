import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  hoursToday,
  hoursThisWeek,
  hoursLastWeek,
  weeklyTrend,
  dailyBars,
  currentStreak,
} from '../analytics.js';

const BASE_DATE = new Date(2026, 9, 15, 10, 0, 0);
const BASE_TS = BASE_DATE.getTime();

const makeSession = (daysAgo, minutesAgo, minutes) => ({
  id: daysAgo * 100 + minutesAgo,
  timestamp: BASE_TS - (daysAgo * 24 * 60 + minutesAgo) * 60 * 1000,
  title: 'Sessão',
  category: 'Programação',
  note: '',
  minutes,
});

beforeEach(() => {
  vi.useFakeTimers({ now: BASE_TS });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('hoursToday', () => {
  it('soma minutos de hoje e converte para horas', () => {
    const sessions = [makeSession(0, 30, 60), makeSession(0, 120, 90)];
    expect(hoursToday(sessions)).toBe(2.5);
  });

  it('ignora sessões de outros dias', () => {
    const sessions = [makeSession(3, 0, 60), makeSession(0, 30, 60)];
    expect(hoursToday(sessions)).toBe(1);
  });
});

describe('hoursThisWeek', () => {
  it('soma todas as sessões da última semana', () => {
    const sessions = [makeSession(0, 30, 60), makeSession(3, 0, 60)];
    expect(hoursThisWeek(sessions)).toBe(2);
  });
});

describe('weeklyTrend', () => {
  it('calcula porcentagem positiva', () => {
    expect(weeklyTrend(10, 8)).toBe('+25%');
  });

  it('calcula porcentagem negativa', () => {
    expect(weeklyTrend(6, 8)).toBe('-25%');
  });

  it('retorna +100% quando semana anterior foi 0', () => {
    expect(weeklyTrend(5, 0)).toBe('+100%');
  });

  it('retorna 0% quando ambos são 0', () => {
    expect(weeklyTrend(0, 0)).toBe('0%');
  });
});

describe('dailyBars', () => {
  it('retorna 7 valores começando no domingo da semana atual', () => {
    const sessions = [makeSession(0, 30, 480)];
    const bars = dailyBars(sessions, 8);
    expect(bars).toHaveLength(7);
    expect(bars.every((h) => h >= 10 && h <= 100)).toBe(true);
    expect(bars[4]).toBe(100);
  });

  it('gera barra mais alta para dia com mais horas', () => {
    const sessions = [
      makeSession(0, 30, 480),
      makeSession(1, 0, 240),
    ];
    const bars = dailyBars(sessions, 8);
    expect(bars[6]).toBeGreaterThanOrEqual(bars[5]);
  });
});

describe('currentStreak', () => {
  it('conta dias consecutivos com sessões a partir de hoje', () => {
    const sessions = [
      makeSession(0, 30, 60),
      makeSession(1, 0, 60),
    ];
    expect(currentStreak(sessions)).toBe(2);
  });

  it('retorna 0 quando não há sessões', () => {
    expect(currentStreak([])).toBe(0);
  });
});
