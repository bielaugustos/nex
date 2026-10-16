import { describe, it, expect } from 'vitest';
import {
  createRule, toggleRule, getActiveRules, matchingRules,
} from '../habit.js';

describe('createRule', () => {
  it('cria uma regra válida com defaults', () => {
    const rule = createRule({ name: 'Modo Não Perturbe' });
    expect(rule.name).toBe('Modo Não Perturbe');
    expect(rule.enabled).toBe(true);
    expect(rule.icon).toBe('bell');
    expect(rule.description).toBe('');
  });

  it('lança erro quando name é omitido', () => {
    expect(() => createRule({})).toThrow('Rule requires a valid name');
  });

  it('normaliza icon para "bell" quando inválido', () => {
    const rule = createRule({ name: 'teste', icon: 'invalid' });
    expect(rule.icon).toBe('bell');
  });

  it('preserva icon "music" quando válido', () => {
    const rule = createRule({ name: 'teste', icon: 'music' });
    expect(rule.icon).toBe('music');
  });

  it('define gatilho e ação explícitos', () => {
    const rule = createRule({
      name: 'Pausa',
      trigger: 'focus_end',
      action: 'checklist',
    });
    expect(rule.trigger).toBe('focus_end');
    expect(rule.action).toBe('checklist');
  });

  it('rejeita gatilho ou ação desconhecidos', () => {
    expect(() => createRule({ name: 'teste', trigger: 'device_control' })).toThrow('Gatilho inválido');
    expect(() => createRule({ name: 'teste', action: 'external_app' })).toThrow('Ação inválida');
  });
});

describe('toggleRule', () => {
  it('inverte o estado enabled de uma regra', () => {
    const rules = [{ id: 1, name: 'R1', enabled: true }];
    const toggled = toggleRule(rules, 1);
    expect(toggled[0].enabled).toBe(false);
  });

  it('não altera outras regras', () => {
    const rules = [
      { id: 1, name: 'R1', enabled: true },
      { id: 2, name: 'R2', enabled: false },
    ];
    const toggled = toggleRule(rules, 2);
    expect(toggled[0].enabled).toBe(true);
    expect(toggled[1].enabled).toBe(true);
  });
});

describe('getActiveRules', () => {
  it('retorna apenas regras ativadas', () => {
    const rules = [
      { id: 1, enabled: true },
      { id: 2, enabled: false },
    ];
    expect(getActiveRules(rules)).toHaveLength(1);
  });

  describe('matchingRules', () => {
    it('filtra por gatilho, categoria e ativação', () => {
      const rules = [
        createRule({ name: 'Estudo', category: 'Estudo', trigger: 'focus_start' }),
        createRule({ name: 'Escrita', category: 'Escrita', trigger: 'focus_start' }),
        createRule({ name: 'Conclusão', category: 'Estudo', trigger: 'focus_end' }),
        createRule({ name: 'Inativa', category: 'Estudo', trigger: 'focus_start', enabled: false }),
      ];
      expect(matchingRules(rules, { type: 'focus_start', category: 'Estudo' }).map((rule) => rule.name))
        .toEqual(['Estudo']);
    });

    it('não executa regra legada sem gatilho', () => {
      expect(matchingRules([
        { id: 1, name: 'Antiga', enabled: true, category: 'Estudo' },
      ], { type: 'focus_start', category: 'Estudo' })).toEqual([]);
    });
  });
});
