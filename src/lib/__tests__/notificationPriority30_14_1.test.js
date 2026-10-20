import { describe, expect, it } from 'vitest';
import { notificationPriority, selectVisibleToasts } from '../notificationPriority.js';

describe('30.14.1 - priorização contextual de toasts', () => {
  it('prioriza conclusão de foco sobre lembretes rotineiros', () => {
    const rows = [
      { id: 'f', category: 'focus', title: 'Sessão de foco concluída' },
      { id: 'a', category: 'habits', title: 'Hora de beber água' },
      { id: 'j', category: 'journal', title: 'Anotação' },
      { id: 'v', category: 'career', title: 'Vaga recomendada' },
    ];
    expect(notificationPriority(rows[0])).toBeGreaterThan(notificationPriority(rows[1]));
    expect(selectVisibleToasts(rows, 3).map((x) => x.id)).toEqual(['f', 'a', 'v']);
  });
  it('prioriza regra com confirmação', () => {
    expect(notificationPriority({ category: 'habits', action: 'checklist' })).toBe(3);
  });
  it('evita duplicados e favorece evento recente no empate', () => {
    const rows = ['a', 'b', 'c', 'd'].map((id) => ({ id, category: 'habits' }));
    expect(selectVisibleToasts([...rows, rows[3]], 2).map((x) => x.id)).toEqual(['c', 'd']);
  });
  it('respeita limites, entradas inválidas e preserva a entrada', () => {
    const rows = [{ id: 'a', category: 'journal' }, { id: 'b', category: 'focus', title: 'Foco concluído' }];
    expect(selectVisibleToasts(rows, 1).map((x) => x.id)).toEqual(['b']);
    expect(selectVisibleToasts(null)).toEqual([]);
    expect(rows.length).toBe(2);
  });
});
