import { localDate, shiftDate } from '../models/plan.js';
const validDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && localDate(v+'T12:00:00') === v;
const duration = s => Number.isFinite(s.actualSeconds) && s.actualSeconds >= 0 ? s.actualSeconds : Number.isFinite(s.minutes) && s.minutes >= 0 ? s.minutes*60 : null;
export function personalAnalytics(sessions, tasks, today = localDate(), days = 7) {
  if (!validDate(today) || ![7,30].includes(days)) throw Error('Período inválido');
  const daily = Array.from({length:days},(_,i)=>({date:shiftDate(today,i-days+1),seconds:0,sessions:0}));
  const dates = new Map(daily.map(d=>[d.date,d]));
  const categories = new Map();
  let ignoredSessions=0, seconds=0, count=0;
  for (const s of Array.isArray(sessions)?sessions:[]) {
    if (!s || !Number.isFinite(s.timestamp) || !Number.isFinite(new Date(s.timestamp).getTime()) || duration(s)===null) {ignoredSessions++;continue;}
    const day=dates.get(localDate(s.timestamp));
    if (!day) continue;
    const time=duration(s);
    day.seconds+=time;day.sessions++;seconds+=time;count++;
    const name=typeof s.category==='string' && s.category.trim()?s.category.trim():'sem categoria';
    categories.set(name,(categories.get(name)||0)+time);
  }
  const items=(Array.isArray(tasks)?tasks:[]).filter(t=>t && dates.has(t.date) && typeof t.completed==='boolean');
  const completed=items.filter(t=>t.completed).length;
  return {daily,seconds,count,activeDays:daily.filter(d=>d.sessions>0).length,ignoredSessions,
    planned:items.length,completed,completion:items.length?Math.round(completed/items.length*100):null,
    categories:[...categories].map(([name,seconds])=>({name,seconds})).sort((a,b)=>b.seconds-a.seconds)};
}
