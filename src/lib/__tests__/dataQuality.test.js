import { describe,it,expect } from 'vitest';
import { auditData } from '../dataQuality.js';
const store = data => ({getItem:key=>Object.hasOwn(data,key)?data[key]:null});
describe('data quality',()=>{
 it('detects overdue, duplicate, orphan and optional unlinked sessions without writing',()=>{
 const data={'nexo_plan-items':JSON.stringify([{id:1,title:'a',completed:false,date:'2026-12-13'},{id:'1',title:'b',completed:true}]),nexo_sessions:JSON.stringify([{planItemId:2},{}])};
 const before=JSON.stringify(data);
 expect(auditData(store(data),'2026-12-14').issues.map(i=>i.code)).toEqual(['overdue','invalid-id','orphan-session','unlinked-session']);
 expect(JSON.stringify(data)).toBe(before);
 });
 it('reports corrupt collections without false orphan alerts',()=>{
 const r=auditData(store({'nexo_plan-items':'broken',nexo_sessions:'[{"planItemId":1}]'}));
 expect(r.issues.map(i=>i.code)).toEqual(['unreadable']);
 expect(r.counts['plan-items']).toBeNull();
 });
 it('detects invalid dates and divergent pages',()=>{
 const r=auditData(store({'nexo_plan-items':JSON.stringify([{id:1,title:'a',completed:false,date:'2026-02-30',book:{title:'A',currentPage:21,totalPages:20}}]),'nexo_books-library':'[{"title":"a","currentPage":0}]'}));
 expect(r.issues.map(i=>i.code)).toEqual(['invalid-date','reading-range','reading-divergence']);
 });
 it('accepts empty storage and undated tasks',()=>{
 expect(auditData(store({})).issues).toEqual([]);
 expect(auditData(store({'nexo_plan-items':'[{"id":1,"title":"a","completed":false,"date":""}]'})).issues).toEqual([]);
 });
});
