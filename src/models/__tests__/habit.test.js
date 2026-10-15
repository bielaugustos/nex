import { describe, it, expect } from 'vitest';
import { createRule, toggleRule, getActiveRules } from '../habit.js';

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
});
