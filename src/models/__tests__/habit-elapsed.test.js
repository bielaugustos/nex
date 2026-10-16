import { describe, it, expect } from 'vitest';
import { createRule, matchingRules, appendRuleEvents } from '../habit.js';
describe('gatilhos por tempo efetivo', () => {
 const rule = createRule({ id: 'r1', name: 'Pausa', category: 'Estudo', trigger: 'focus_elapsed', afterMinutes: 25 });
 it('não dispara antes do limite nem em categoria diferente', () => {
  expect(matchingRules([rule], { type: 'focus_elapsed', category: 'Estudo', elapsedSeconds: 1499 })).toEqual([]);
  expect(matchingRules([rule], { type: 'focus_elapsed', category: 'Escrita', elapsedSeconds: 1500 })).toEqual([]);
 });
 it('dispara ao atingir o limite', () => {
  expect(matchingRules([rule], { type: 'focus_elapsed', category: 'Estudo', elapsedSeconds: 1500 })).toHaveLength(1);
 });
 it('rejeita duração inválida', () => {
  expect(() => createRule({ name: 'A', trigger: 'focus_elapsed', afterMinutes: 0 })).toThrow();
 });
 it('deduplica eventos persistidos', () => {
  const event = { id: 'elapsed:s1:r1', status: 'shown' };
  expect(appendRuleEvents([event], [event])).toEqual([event]);
 });
});
