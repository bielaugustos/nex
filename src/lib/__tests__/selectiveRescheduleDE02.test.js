import { describe, it, expect } from 'vitest';
import { previewPlanImport, importPlanItems } from '../backup.js';
const task = (id, extra = {}) => ({ id, title: 'Fictícia', completed: false, date: '2026-12-14', ...extra });
const backup = items => ({ app: 'nexo', version: 1, data: { 'plan-items': items } });
function store(items) {
  let raw = JSON.stringify(items);
  return { getItem: () => raw, setItem: (_, value) => { raw = value; }, removeItem: () => { raw = null; } };
}
describe('DE-02 selective dates', () => {
  it('updates only selected dates, preserving notes, subtasks and other tasks', () => {
    const a = task('a', { notes: 'local', subtasks: [{ id: 's', done: true }] });
    const b = task('b'), s = store([a,b]);
    const file = backup([task('a',{date:'2026-12-20',notes:'external'}),task('b',{date:'2026-12-21'})]);
    const p = previewPlanImport(file,s);
    expect(p.reschedules).toHaveLength(2);
    importPlanItems(file,p,s,['a']);
    expect(JSON.parse(s.getItem())).toEqual([{...a,date:'2026-12-20'},b]);
  });
  it('excludes completed, recurring and impossible dates', () => {
    const s = store([task('a',{completed:true}),task('b',{repeat:'semanal'}),task('c')]);
    const file = backup([task('a',{date:'2026-12-20'}),task('b',{date:'2026-12-20'}),task('c',{date:'2026-02-30'})]);
    const p = previewPlanImport(file,s);
    expect(p.reschedules).toEqual([]);
    expect(() => importPlanItems(file,p,s,['a'])).toThrow();
  });
  it('rejects changed incoming dates after preview', () => {
    const s = store([task('a')]);
    const file = backup([task('a',{date:'2026-12-20'})]);
    const p = previewPlanImport(file,s);
    file.data['plan-items'][0].date = '2026-12-21';
    expect(() => importPlanItems(file,p,s,['a'])).toThrow();
  });
  it('defaults to no date changes', () => {
    const a = task('a'), s = store([a]);
    const file = backup([task('a',{date:'2026-12-20'})]);
    importPlanItems(file,previewPlanImport(file,s),s);
    expect(JSON.parse(s.getItem())).toEqual([a]);
  });
});
