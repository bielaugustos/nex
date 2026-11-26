export const MAX_CYCLE_HISTORY = 1000;

const EVENT_TYPES = ['focus', 'break'];
const EVENT_STATUSES = ['completed', 'interrupted'];

const safeSeconds = (value) => (
  Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0
);

export function createCycleEvent({
  id,
  type,
  status,
  actualSeconds,
  plannedSeconds,
  routineName,
  routineId,
  timestamp = Date.now(),
}) {
  if (!EVENT_TYPES.includes(type)) throw new Error('Tipo de ciclo inválido');
  if (!EVENT_STATUSES.includes(status)) throw new Error('Estado de ciclo inválido');
  if (typeof id !== 'string' || !id) throw new Error('Identificador obrigatório');

  return {
    id,
    type,
    status,
    actualSeconds: safeSeconds(actualSeconds),
    plannedSeconds: safeSeconds(plannedSeconds),
    routineName: String(routineName || 'Rotina'),
    routineId: routineId || null,
    timestamp: Number.isFinite(Number(timestamp)) ? Number(timestamp) : Date.now(),
  };
}

export function normalizeCycleHistory(history) {
  if (!Array.isArray(history)) return [];

  const seen = new Set();
  return history
    .filter((event) => {
      if (!event || typeof event !== 'object' || seen.has(event.id)) return false;
      try {
        const normalized = createCycleEvent(event);
        seen.add(normalized.id);
        return true;
      } catch {
        return false;
      }
    })
    .map((event) => createCycleEvent(event))
    .slice(0, MAX_CYCLE_HISTORY);
}

export function appendCycleEvent(history, event) {
  const normalizedHistory = normalizeCycleHistory(history);
  if (normalizedHistory.some((item) => item.id === event.id)) return normalizedHistory;
  return [event, ...normalizedHistory].slice(0, MAX_CYCLE_HISTORY);
}

export function cycleHistorySummary(history) {
  const normalizedHistory = normalizeCycleHistory(history);
  const breaks = normalizedHistory.filter((event) => event.type === 'break');
  return {
    focusCount: normalizedHistory.filter((event) => (
      event.type === 'focus' && event.status === 'completed'
    )).length,
    completedBreaks: breaks.filter((event) => event.status === 'completed').length,
    interruptedBreaks: breaks.filter((event) => event.status === 'interrupted').length,
    breakSeconds: breaks.reduce((sum, event) => sum + event.actualSeconds, 0),
  };
}

const dayKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

export function cycleHistoryByDay(history, days = 7, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const map = new Map();
  for (let i = 0; i < days; i += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    map.set(dayKey(date), {
      key: dayKey(date),
      weekday: date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
      label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      focusSeconds: 0,
      breakSeconds: 0,
    });
  }
  normalizeCycleHistory(history).forEach((event) => {
    const day = map.get(dayKey(new Date(event.timestamp)));
    if (!day) return;
    if (event.type === 'focus') day.focusSeconds += event.actualSeconds;
    else day.breakSeconds += event.actualSeconds;
  });
  return [...map.values()];
}
