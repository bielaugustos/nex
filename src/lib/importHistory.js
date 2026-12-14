const KEY='nexo_import-history-local';
export function readImportHistory(store) {
 const raw=store.getItem(KEY);
 if(raw===null)return [];
 const rows=JSON.parse(raw);
 if(!Array.isArray(rows))throw Error('Histórico inválido.');
 return rows.filter(r=>r && ['planning','restore'].includes(r.kind) && typeof r.at==='string').slice(0,50);
}
export function recordImport(store,kind,counts,at=new Date().toISOString()){
 if(!['planning','restore'].includes(kind))throw Error('Operação inválida.');
 const safe={};
 for(const key of ['added','rescheduled','conflicts','collections'])if(Number.isSafeInteger(counts[key])&&counts[key]>=0)safe[key]=counts[key];
 const rows=readImportHistory(store);
 store.setItem(KEY,JSON.stringify([{kind,at,...safe},...rows].slice(0,50)));
}
