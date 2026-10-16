import { describe, expect, it } from 'vitest';
import {
  duplicateNamedRoutine, nextCycleAfterFocus, normalizeNamedRoutine, plannedBreakMinutes,
  removeNamedRoutine, saveNamedRoutine,
} from '../focusCycle.js';

const routine = {
  name: 'Minha rotina',
  focusMinutes: 30,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  focusCount: 3,
};

describe('rotinas personalizadas', () => {
  it('cria, edita e exclui sem duplicar', () => {
    const first = saveNamedRoutine([], routine);
    expect(first).toHaveLength(1);

    const second = saveNamedRoutine(first, { ...first[0], name: 'Editada' });
    expect(second).toHaveLength(1);
    expect(second[0].name).toBe('Editada');
    expect(removeNamedRoutine(second, second[0].id)).toEqual([]);
  });

  it('rejeita nomes vazios e limites inválidos', () => {
    expect(() => normalizeNamedRoutine({ ...routine, name: ' ' })).toThrow();
    expect(() => normalizeNamedRoutine({ ...routine, focusCount: 13 })).toThrow();
    expect(normalizeNamedRoutine({
      ...routine,
      shortBreakMinutes: 0,
      longBreakMinutes: 0,
    })).toMatchObject({
      shortBreakMinutes: 0,
      longBreakMinutes: 0,
    });
  });

  it('usa descanso longo ao fechar a sequência', () => {
    expect(plannedBreakMinutes({ routine, completedFocus: 3 })).toBe(15);
    expect(plannedBreakMinutes({ routine, completedFocus: 2 })).toBe(5);
  });

  it('duplica sem alterar a rotina original', () => {
    const initial = [{ id: 'original', ...routine }];
    const { routines, copy } = duplicateNamedRoutine(initial, 'original', () => 'copy');

    expect(routines).toHaveLength(2);
    expect(copy.id).toBe('copy');
    expect(copy.name).toBe('Minha rotina (cópia)');
    expect(initial[0].name).toBe('Minha rotina');
  });

  it('rejeita rotina inexistente e identificador duplicado', () => {
    const initial = [{ id: 'original', ...routine }];
    expect(() => duplicateNamedRoutine(initial, 'missing')).toThrow();
    expect(() => duplicateNamedRoutine(initial, 'original', () => 'original')).toThrow();
  });

  it('não cria pausa pendente quando a pausa planejada é zero', () => {
    const noBreakRoutine = {
      ...routine,
      shortBreakMinutes: 0,
      longBreakMinutes: 0,
    };
    expect(nextCycleAfterFocus({
      enabled: true,
      routine: noBreakRoutine,
      completedFocus: 0,
    }, 60)).toMatchObject({
      completedFocus: 1,
      pendingBreak: false,
    });
  });
});
