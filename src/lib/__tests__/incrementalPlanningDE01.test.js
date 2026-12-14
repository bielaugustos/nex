import { describe, it, expect } from 'vitest';
import { previewPlanImport, importPlanItems } from '../backup.js';

const task = (id, completed = false) => ({ id, title: 'Tarefa fictícia', completed });
const backup = items => ({ app: 'nexo', version: 1, data: { 'plan-items': items } });
function store(items = []) {
  const map = new Map([['nexo_plan-items', JSON.stringify(items)], ['nexo_sessions', '[]']]);
  return { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) };
}
describe('DE-01 incremental planning', () => {
  it('preserves local completion and absent tasks, appends new tasks and is idempotent', () => {
    const s = store([task(1,true), task(2)]);
    const b = backup([task('1'), task(3)]);
    const p = previewPlanImport(b,s);
    expect(p.conflicts).toEqual(['1']);
    importPlanItems(b,p,s);
    expect(JSON.parse(s.getItem('nexo_plan-items'))).toEqual([task(1,true),task(2),task(3)]);
    expect(s.getItem('nexo_sessions')).toBe('[]');
    expect(previewPlanImport(b,s).additions).toEqual([]);
  });
  it('rejects duplicate IDs and mixed collections without writes', () => {
    const s = store();
    expect(() => previewPlanImport(backup([task(1),task('1')]),s)).toThrow();
    expect(() => previewPlanImport({ ...backup([]), data: {'plan-items': [], sessions: []} },s)).toThrow();
    expect(s.getItem('nexo_plan-items')).toBe('[]');
  });
  it('rejects stale previews', () => {
    const s = store(), b = backup([task(1)]);
    const p = previewPlanImport(b,s);
    s.setItem('nexo_plan-items',JSON.stringify([task(2)]));
    expect(() => importPlanItems(b,p,s)).toThrow();
    expect(JSON.parse(s.getItem('nexo_plan-items'))).toEqual([task(2)]);
  });
  it('rejects malformed local storage and invalid new tasks', () => {
    const s = store();
    expect(() => previewPlanImport(backup([{id:1}]),s)).toThrow();
    s.setItem('nexo_plan-items','broken');
    expect(() => previewPlanImport(backup([task(1)]),s)).toThrow();
  });
  it('preserves original storage on failed write', () => {
    const s = store([task(1)]), b = backup([task(2)]);
    const p = previewPlanImport(b,s), write = s.setItem;
    let fail = true;
    s.setItem = (k,v) => { if (fail) { fail = false; throw new Error('quota'); } write(k,v); };
    expect(() => importPlanItems(b,p,s)).toThrow('quota');
    expect(JSON.parse(s.getItem('nexo_plan-items'))).toEqual([task(1)]);
  });
});
