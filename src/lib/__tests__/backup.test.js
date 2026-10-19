import { describe, it, expect } from 'vitest';
import {
  buildBackup, clearNexoData, restoreBackup, validateBackup,
} from '../backup.js';

const makeStore = (entries = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
};

describe('backup NEXO', () => {
  it('exporta e importa dados compatíveis', () => {
    const original = makeStore({
      nexo_sessions: JSON.stringify([{ id: 1, rating: null }]),
      'nexo_rule-events': JSON.stringify([{ id: 'event-1', status: 'shown' }]),
      'nexo_cycle-history': JSON.stringify([{ id: 'focus-1', type: 'focus', status: 'completed' }]),
    });
    const backup = buildBackup(original);
    expect(backup.data['rule-events']).toEqual([{ id: 'event-1', status: 'shown' }]);
    expect(backup.data['cycle-history']).toEqual([{ id: 'focus-1', type: 'focus', status: 'completed' }]);
    const target = makeStore();
    restoreBackup(backup, target);
    expect(JSON.parse(target.getItem('nexo_sessions'))[0].rating).toBeNull();
    expect(JSON.parse(target.getItem('nexo_rule-events'))[0].id).toBe('event-1');
    expect(JSON.parse(target.getItem('nexo_cycle-history'))[0].id).toBe('focus-1');
  });

  it('rejeita arquivos não reconhecidos sem escrever', () => {
    const target = makeStore();
    expect(() => restoreBackup({ app: 'outro', data: {} }, target)).toThrow();
    expect(target.getItem('nexo_sessions')).toBeNull();
  });

  it('rejeita estruturas erradas', () => {
    expect(() => validateBackup({ app: 'nexo', version: 1, data: { sessions: {} } })).toThrow();
  });

  it('rejeita histórico de regras em formato inválido', () => {
    expect(() => validateBackup({
      app: 'nexo',
      version: 1,
      data: { 'rule-events': {} },
    })).toThrow();
  });

  it('aceita histórico de regras e modos de foco como listas', () => {
    expect(validateBackup({
      app: 'nexo',
      version: 1,
      data: {
        'rule-events': [{ id: 'event-1' }],
        'focus-modes': [{ id: 'mode-1' }],
      },
    })).toEqual({
      'rule-events': [{ id: 'event-1' }],
      'focus-modes': [{ id: 'mode-1' }],
    });

    });

    it('aceita perfil profissional como objeto', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'professional-profile': { name: 'Ana', skills: 'React' },
        },
      })).toEqual({
        'professional-profile': { name: 'Ana', skills: 'React' },
      });
    });

    it('aceita rotinas personalizadas como lista', () => {
    expect(validateBackup({
      app: 'nexo',
      version: 1,
      data: {
        'custom-routines': [{
          id: 'routine-1',
          name: 'Minha rotina',
          focusMinutes: 30,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          focusCount: 3,
        }],
      },
    })).toEqual({
      'custom-routines': [{
        id: 'routine-1',
        name: 'Minha rotina',
        focusMinutes: 30,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        focusCount: 3,
      }],
    });
    });

    it('aceita atividades planejadas como lista', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'plan-items': [{
            id: 'plan-1',
            title: 'Estudar React',
            date: '2026-10-17',
            targetMinutes: 40,
            priority: 'alta',
            completed: false,
          }],
        },
      })).toEqual({
        'plan-items': [{
          id: 'plan-1',
          title: 'Estudar React',
          date: '2026-10-17',
          targetMinutes: 40,
          priority: 'alta',
          completed: false,
        }],
      });
    });

    it('aceita entradas do Diário como lista', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'diary-entries': [{
            id: 'entry-1',
            title: 'Ideia',
            body: 'Texto',
            createdAt: 100,
            updatedAt: 100,
          }],
        },
      })).toEqual({
        'diary-entries': [{
          id: 'entry-1',
          title: 'Ideia',
          body: 'Texto',
          createdAt: 100,
          updatedAt: 100,
        }],
      });
    });

    it('aceita histórico de ciclos como lista', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'cycle-history': [{
            id: 'break-1',
            type: 'break',
            status: 'completed',
          }],
        },
      })).toEqual({
        'cycle-history': [{
          id: 'break-1',
          type: 'break',
          status: 'completed',
        }],
      });
    });

  it('remove somente os dados do NEXO', () => {
    const store = makeStore({
      nexo_sessions: '[]',
      nexo_rules: '[]',
      outra_aplicacao: 'preservar',
    });

    clearNexoData(store);

    expect(store.getItem('nexo_sessions')).toBeNull();
    expect(store.getItem('nexo_rules')).toBeNull();
    expect(store.getItem('outra_aplicacao')).toBe('preservar');
  });
});
