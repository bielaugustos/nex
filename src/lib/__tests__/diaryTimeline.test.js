import { describe, expect, it } from 'vitest';
import { detailLevel, eventTypesByDay, freeSlots, hideHourLabel, layoutColumns, timelineBlocksForDay, visibleRange, daysWithActivity, localDayKey, monthDays, timelineForDay, yearMonths } from '../diaryTimeline.js';

describe('linha do tempo do Diário', () => {
  it('lida com meses bissextos', () => {
    expect(monthDays(2024, 1)).toHaveLength(29);
  });

  it('gera os doze meses do ano com deslocamento correto', () => {
    const months = yearMonths(2026);
    expect(months).toHaveLength(12);
    expect(months[0].days).toHaveLength(31);
    expect(months[1].days).toHaveLength(28);
    expect(months[0].offset).toBe((new Date(2026, 0, 1).getDay() + 6) % 7);
  });

  it('usa a data local do calendário', () => {
    const date = new Date(2026, 9, 17, 23, 30);
    expect(localDayKey(date)).toBe('2026-10-17');
  });

  it('combina anotações e sessões sem modificar as fontes', () => {
    const stamp = new Date(2026, 9, 17, 12).getTime();
    const sessions = [{
      id: 's',
      timestamp: stamp,
      title: 'Estudo',
      focusName: 'Foco profundo',
      category: 'Estudo',
      note: 'Boa concentração',
    }];
    const notes = [{ id: 'n', createdAt: stamp + 1000, title: 'Reflexão', body: 'Texto' }];
    const timeline = timelineForDay(sessions, notes, '2026-10-17');
    expect(timeline.map((item) => item.type)).toEqual(['note', 'session']);
    expect(timeline[1]).toMatchObject({
      focusName: 'Foco profundo',
      category: 'Estudo',
      note: 'Boa concentração',
    });
    expect(daysWithActivity(sessions, notes).size).toBe(1);
    expect(sessions).toHaveLength(1);
  });

  it('separa sessões e notas por dia para os indicadores do calendário', () => {
    const stamp = new Date(2026, 9, 17, 12).getTime();
    const types = eventTypesByDay(
      [{ timestamp: stamp }],
      [{ createdAt: stamp }, { createdAt: new Date(2026, 9, 18).getTime() }],
    );
    expect([...types.get('2026-10-17')]).toEqual(['session', 'note']);
    expect([...types.get('2026-10-18')]).toEqual(['note']);
  });

  it('retorna vazio para uma data inválida', () => {
    expect(timelineForDay([], [], 'invalid')).toEqual([]);
  });

  it('sessão realizada usa início real e nunca fica no futuro', () => {
    const now = new Date(2026, 10, 8, 15, 33).getTime();
    const session = { id: 1, timestamp: now + 30 * 60000, title: 'x', actualSeconds: 25 * 60 };
    const [block] = timelineBlocksForDay({ sessions: [session], day: '2026-11-08', now });
    expect(block.fim).toBe(15 * 60 + 33);
    expect(block.ini).toBe(15 * 60 + 8);
    const past = { id: 2, timestamp: new Date(2026, 10, 8, 10, 25).getTime(), title: 'y', actualSeconds: 1500 };
    const [p] = timelineBlocksForDay({ sessions: [past], day: '2026-11-08', now });
    expect([p.ini, p.fim]).toEqual([600, 625]);
  });

  it('blocos planejados viram fantasma quando há sessão da tarefa', () => {
    const now = new Date(2026, 10, 8, 18).getTime();
    const plan = { id: 'a', date: '2026-11-08', startTime: '10:00', targetMinutes: 30, title: 't' };
    const session = { id: 1, timestamp: new Date(2026, 10, 8, 10, 30).getTime(), title: 't', actualSeconds: 1800, planItemId: 'a' };
    const blocks = timelineBlocksForDay({ sessions: [session], planItems: [plan], day: '2026-11-08', now });
    expect(blocks.find((b) => b.type === 'planned').ghost).toBe(true);
  });

  it('distribui sobreposições em colunas', () => {
    const cols = layoutColumns([
      { id: 'a', ini: 0, fim: 60 }, { id: 'b', ini: 30, fim: 90 }, { id: 'c', ini: 120, fim: 150 },
    ]);
    expect(cols.find((c) => c.id === 'a')).toMatchObject({ col: 0, total: 2 });
    expect(cols.find((c) => c.id === 'b')).toMatchObject({ col: 1, total: 2 });
    expect(cols.find((c) => c.id === 'c')).toMatchObject({ col: 0, total: 1 });
  });

  it('calcula nível de detalhe, janela, rótulos e espaços livres', () => {
    expect(['title', 'time', 'activity', 'full']).toEqual([10, 30, 60, 100].map(detailLevel));
    expect(visibleRange([{ ini: 600, fim: 660 }], null)).toEqual({ startHour: 9, endHour: 13 });
    expect(visibleRange([])).toEqual({ startHour: 6, endHour: 22 });
    expect(hideHourLabel(900, 933, 72)).toBe(false);
    expect(hideHourLabel(900, 905, 72)).toBe(true);
    expect(freeSlots([{ type: 'focus', ini: 600, fim: 630 }], 540, 720)).toEqual([{ ini: 540, fim: 600 }, { ini: 630, fim: 720 }]);
  });
});
