import { sessionMinutes } from './analytics.js';

export function productivityReport(sessions, days = 7, now = new Date()) {
  if (![7, 30, 90].includes(days)) throw new Error('Período inválido');

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(today);
  start.setDate(start.getDate() - days + 1);
  const end = now.getTime();
  const filtered = (Array.isArray(sessions) ? sessions : []).filter((session) => {
    const stamp = Number(session?.timestamp);
    return Number.isFinite(stamp) && stamp >= start.getTime() && stamp <= end;
  });
  const categories = new Map();
  const daysMap = new Map();
  let seconds = 0;

  for (let i = 0; i < days; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    daysMap.set(key, {
      key,
      label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      weekday: date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
      seconds: 0,
      sessions: 0,
      categories: {},
    });
  }

  for (const session of filtered) {
    const value = Math.max(0, sessionMinutes(session) * 60);
    if (!Number.isFinite(value)) continue;
    seconds += value;
    const category = typeof session.category === 'string' && session.category.trim()
      ? session.category
      : 'Sem objetivo';
    const current = categories.get(category) || { seconds: 0, sessions: 0 };
    categories.set(category, { seconds: current.seconds + value, sessions: current.sessions + 1 });
    const date = new Date(Number(session.timestamp));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const day = daysMap.get(key);
    if (day) {
      day.seconds += value;
      day.sessions += 1;
      day.categories[category] = (day.categories[category] || 0) + value;
    }
  }

  return {
    days,
    count: filtered.length,
    seconds: Math.round(seconds),
    averageSeconds: filtered.length ? Math.round(seconds / filtered.length) : 0,
    activeDays: [...daysMap.values()].filter((day) => day.sessions > 0).length,
    daily: [...daysMap.values()].map((day) => ({
      ...day,
      categories: Object.fromEntries(
        Object.entries(day.categories).map(([name, total]) => [name, Math.round(total)]),
      ),
    })),
    categories: [...categories.entries()]
      .map(([name, total]) => ({ name, seconds: Math.round(total.seconds), sessions: total.sessions }))
      .sort((a, b) => b.seconds - a.seconds),
  };
}
