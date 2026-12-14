import { localDate } from '../models/plan.js';
const validDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && localDate(v+'T12:00:00') === v;
const id = v => (typeof v === 'string' && v.trim() || typeof v === 'number' && Number.isFinite(v)) ? String(v) : null;
const titleKey = v => typeof v === 'string' ? v.trim().toLocaleLowerCase('pt-BR') : '';
export function auditData(store, today = localDate()) {
  const issues = [], counts = {};
  const add = (code, collection, index, severity) => issues.push({code, collection, index, severity});
  const read = key => {
    try {
      const raw = store.getItem('nexo_'+key);
      const list = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(list)) throw Error();
      counts[key] = list.length;
      return list;
    } catch { counts[key] = null; add('unreadable',key,null,'error'); return []; }
  };
  const tasks = read('plan-items'), sessions = read('sessions'), books = read('books-library');
  const ids = new Set(), library = new Map();
  function checkBook(book,key,index) {
    if (!book || typeof book !== 'object' || Array.isArray(book)) { add('invalid-record',key,index,'error'); return; }
    const p = book.currentPage, t = book.totalPages;
    if ((p != null && (!Number.isFinite(p) || p < 0)) || (t != null && (!Number.isFinite(t) || t < 0)) || (t > 0 && p > t)) add('reading-range',key,index,'warning');
  }
  books.forEach((b,i) => { checkBook(b,'books-library',i); if (titleKey(b?.title)) library.set(titleKey(b.title),b); });
  tasks.forEach((t,i) => {
    if (!t || typeof t !== 'object' || Array.isArray(t)) { add('invalid-record','plan-items',i,'error'); return; }
    const key = id(t.id);
    if (!key || ids.has(key)) add('invalid-id','plan-items',i,'error');
    if (key) ids.add(key);
    if (!titleKey(t.title) || typeof t.completed !== 'boolean') add('incomplete-task','plan-items',i,'warning');
    if (t.date && !validDate(t.date)) add('invalid-date','plan-items',i,'warning');
    else if (t.completed === false && validDate(t.date) && t.date < today) add('overdue','plan-items',i,'info');
    if (t.book) {
      checkBook(t.book,'plan-items',i);
      const b = library.get(titleKey(t.book.title));
      if (b && Number.isFinite(b.currentPage) && Number.isFinite(t.book.currentPage) && b.currentPage !== t.book.currentPage) add('reading-divergence','plan-items',i,'warning');
    }
  });
  sessions.forEach((s,i) => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) { add('invalid-record','sessions',i,'error'); return; }
    if (s.planItemId != null && counts['plan-items'] !== null && !ids.has(id(s.planItemId))) add('orphan-session','sessions',i,'warning');
    else if (s.planItemId == null) add('unlinked-session','sessions',i,'info');
  });
  return { today, counts, issues };
}
