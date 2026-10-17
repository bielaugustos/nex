export function localDayKey(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function monthDays(year, month) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 0 || month > 11) {
    throw new Error('Mês inválido');
  }
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, index) => localDayKey(new Date(year, month, index + 1, 12)));
}

export function timelineForDay(sessions, entries, day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  const daySessions = (Array.isArray(sessions) ? sessions : [])
    .filter((session) => session && localDayKey(session.timestamp) === day)
  const focus = daySessions.length > 0 ? [{
      id: `session-day:${day}`,
      type: 'session',
      timestamp: Math.max(...daySessions.map((session) => Number(session.timestamp))),
      title: 'Houve sessão de foco',
      detail: `${daySessions.length} ${daySessions.length === 1 ? 'sessão registrada' : 'sessões registradas'}.`,
    }] : [];
  const notes = (Array.isArray(entries) ? entries : [])
    .filter((entry) => entry && localDayKey(entry.createdAt) === day)
    .map((entry) => ({
      id: `note:${entry.id}`,
      entryId: entry.id,
      type: 'note',
      timestamp: entry.createdAt,
      title: entry.title || 'Anotação',
      detail: entry.body || '',
    }));
  return [...focus, ...notes].sort((a, b) => b.timestamp - a.timestamp);
}

export function daysWithActivity(sessions, entries) {
  const keys = [
    ...(Array.isArray(sessions) ? sessions : []).map((session) => localDayKey(session?.timestamp)),
    ...(Array.isArray(entries) ? entries : []).map((entry) => localDayKey(entry?.createdAt)),
  ].filter(Boolean);
  return new Set(keys);
}
