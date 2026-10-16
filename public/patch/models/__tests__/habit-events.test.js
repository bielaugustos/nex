import { describe, it, expect } from 'vitest';
import { createRule, matchingRules } from '../habit.js';
describe('motor de regras NEXO', () => {
  it('filtra por evento, categoria e ativação', () => {
    const rules = [
      createRule({ name: 'A', category: 'Estudo', trigger: 'focus_start' }),
      createRule({ name: 'B', category: 'Escrita', trigger: 'focus_start' }),
      createRule({ name: 'C', category: 'Estudo', trigger: 'focus_end' }),
      createRule({ name: 'D', category: 'Estudo', trigger: 'focus_start', enabled: false }),
    ];
    expect(matchingRules(rules, { type: 'focus_start', category: 'Estudo' }).map(r => r.name)).toEqual(['A']);
  });
  it('não dispara regra legada sem gatilho', () => {
    expect(matchingRules([{ id: 1, name: 'Antiga', enabled: true, category: 'Estudo' }], { type: 'focus_start', category: 'Estudo' })).toEqual([]);
  });
  it('não aceita gatilho desconhecido', () => {
    expect(() => createRule({ name: 'X', trigger: 'device_control' })).toThrow();
  });
});
