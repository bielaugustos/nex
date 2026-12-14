import { describe,it,expect } from 'vitest';
import { personalAnalytics as analyze } from '../personalAnalytics.js';
const ts=d=>new Date(d+'T12:00:00').getTime();
describe('personal analytics',()=>{
 it('uses inclusive local dates and actual seconds before legacy minutes',()=>{
 const sessions=[{timestamp:ts('2026-12-08'),actualSeconds:90,minutes:99,category:'Estudo'},{timestamp:ts('2026-12-14'),minutes:2,category:'Estudo'},{timestamp:ts('2026-12-07'),minutes:9},{timestamp:ts('2026-12-15'),minutes:9}];
 const before=JSON.stringify(sessions);
 const r=analyze(sessions,[],'2026-12-14');
 expect(r.seconds).toBe(210);expect(r.activeDays).toBe(2);expect(r.categories).toEqual([{name:'Estudo',seconds:210}]);expect(JSON.stringify(sessions)).toBe(before);
 });
 it('reports current completion only for dated tasks in range',()=>{
 const r=analyze([],[{date:'2026-12-14',completed:true},{date:'2026-12-08',completed:false},{date:'',completed:true}], '2026-12-14');
 expect(r.completion).toBe(50);expect(r.planned).toBe(2);
 });
 it('handles empty and invalid data and 30 days',()=>{
 const r=analyze([null,{timestamp:NaN,minutes:1}],[],'2026-12-14',30);
 expect(r.daily).toHaveLength(30);expect(r.ignoredSessions).toBe(2);expect(r.completion).toBeNull();
 });
});
