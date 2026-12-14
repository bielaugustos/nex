import {it,expect} from 'vitest';
import {readImportHistory,recordImport} from '../importHistory.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
it('keeps only bounded counts and newest 50 receipts',()=>{const s=store();for(let i=0;i<55;i++)recordImport(s,'planning',{added:i,title:'private'},'2026-12-14');const r=readImportHistory(s);expect(r.length).toBe(50);expect(r[0]).toEqual({kind:'planning',at:'2026-12-14',added:54});});
it('isolates stores',()=>{const a=store(),b=store();recordImport(a,'restore',{collections:2});expect(readImportHistory(b)).toEqual([]);});
