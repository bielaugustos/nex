import { describe, expect, it } from 'vitest';
import { daysWithActivity, localDayKey, monthDays, timelineForDay } from '../diaryTimeline.js';

describe('linha do tempo do Diário', () => {
  it('lida com meses bissextos', () => {
    expect(monthDays(2024, 1)).toHaveLength(29);
  });

  it('usa a data local do calendário', () => {
    const date = new Date(2026, 9, 17, 23, 30);
    expect(localDayKey(date)).toBe('2026-10-17');
  });

  it('combina anotações e sessões sem modificar as fontes', () => {
    const stamp = new Date(2026, 9, 17, 12).getTime();
    const sessions = [{ id: 's', timestamp: stamp, title: 'Estudo' }];
    const notes = [{ id: 'n', createdAt: stamp + 1000, title: 'Reflexão', body: 'Texto' }];
    expect(timelineForDay(sessions, notes, '2026-10-17').map((item) => item.type))
      .toEqual(['note', 'session']);
    expect(daysWithActivity(sessions, notes).size).toBe(1);
    expect(sessions).toHaveLength(1);
  });

  it('retorna vazio para uma data inválida', () => {
    expect(timelineForDay([], [], 'invalid')).toEqual([]);
  });
});
