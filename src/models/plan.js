export const localDate = (date = new Date()) => {
  const value = new Date(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
};

export function createPlanItem(input) {
  const title = String(input.title || '').trim();
  const notes = String(input.notes || '').trim();
  const date = String(input.date || '');
  const targetMinutes = Number(input.targetMinutes);

  if (!title || title.length > 120) {
    throw new Error('Informe um título de até 120 caracteres');
  }
  if (notes.length > 2000) {
    throw new Error('As notas devem ter até 2000 caracteres');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || localDate(`${date}T12:00:00`) !== date) {
    throw new Error('Data inválida');
  }
  if (!Number.isInteger(targetMinutes) || targetMinutes < 1 || targetMinutes > 480) {
    throw new Error('Meta deve ser de 1 a 480 minutos');
  }
  if (!['alta', 'media', 'baixa'].includes(input.priority)) {
    throw new Error('Prioridade inválida');
  }

  return {
    id: input.id || (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`),
    title,
    notes,
    date,
    targetMinutes,
    priority: input.priority,
    completed: Boolean(input.completed),
    createdAt: input.createdAt || Date.now(),
  };
}

export function planProgress(item, sessions) {
  const seconds = sessions
    .filter((session) => session.planItemId === item.id)
    .reduce((sum, session) => (
      sum + (Number.isFinite(Number(session.actualSeconds))
        ? Number(session.actualSeconds)
        : Number(session.minutes || 0) * 60)
    ), 0);

  return {
    seconds,
    percent: Math.min(100, Math.round(seconds / (item.targetMinutes * 60) * 100)),
  };
}

export function weekDates(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date);
    day.setDate(date.getDate() + index);
    return localDate(day);
  });
}

function normalizePlanText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

export function applyFilters(tasks, filters = {}) {
  const period = filters.period === 'semana' ? 'semana' : 'dia';
  const date = filters.date || localDate();
  const days = period === 'semana' ? weekDates(date) : [date];
  const status = filters.status || 'pendentes';
  const priorities = Array.isArray(filters.priority) ? filters.priority : [];
  const query = normalizePlanText(filters.q);
  const maxMinutes = Number.isFinite(filters.maxMinutes) ? filters.maxMinutes : null;
  const sortKey = filters.sort?.key || 'prioridade';
  const direction = filters.sort?.dir === 'desc' ? -1 : 1;
  const priorityRank = { alta: 0, media: 1, baixa: 2 };

  return (Array.isArray(tasks) ? tasks : [])
    .map((task, index) => ({ task, index }))
    .filter(({ task }) => {
      if (!days.includes(task.date)) return false;
      if (
        status === 'vinculadas'
        && !(Array.isArray(filters.linkedIds)
          ? filters.linkedIds.includes(task.id)
          : task.id === filters.linkedId)
      ) return false;
      if (status === 'pendentes' && task.completed) return false;
      if (status === 'concluidas' && !task.completed) return false;
      if (priorities.length && !priorities.includes(task.priority)) return false;
      if (maxMinutes !== null && Number(task.targetMinutes) > maxMinutes) return false;
      if (query) {
        const searchable = normalizePlanText(`${task.title} ${task.notes || ''}`);
        if (!searchable.includes(query)) return false;
      }
      return true;
    })
    .sort((left, right) => {
      const a = left.task;
      const b = right.task;
      let comparison = 0;
      if (sortKey === 'nome') comparison = normalizePlanText(a.title).localeCompare(normalizePlanText(b.title), 'pt-BR');
      if (sortKey === 'data') comparison = String(a.date).localeCompare(String(b.date));
      if (sortKey === 'tempo') comparison = Number(a.targetMinutes) - Number(b.targetMinutes);
      if (sortKey === 'prioridade') comparison = (priorityRank[a.priority] ?? 99) - (priorityRank[b.priority] ?? 99);
      return comparison * direction || left.index - right.index;
    })
    .map(({ task }) => task);
}

export function filterAndSortPlan(
  items,
  {
    status = 'all',
    priority = 'all',
    sortBy = 'priority',
    today = localDate(),
  } = {},
) {
  const rank = { alta: 0, media: 1, baixa: 2 };
  const filtered = items.filter((item) => {
    if (priority !== 'all' && item.priority !== priority) return false;
    if (status === 'completed') return Boolean(item.completed);
    if (status === 'pending') return !item.completed;
    if (status === 'overdue') return !item.completed && item.date < today;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title, 'pt-BR') || a.date.localeCompare(b.date);
    }
    if (sortBy === 'date') {
      return a.date.localeCompare(b.date) || rank[a.priority] - rank[b.priority];
    }
    return rank[a.priority] - rank[b.priority]
      || a.date.localeCompare(b.date)
      || a.title.localeCompare(b.title, 'pt-BR');
  });
}

export function summarizePlan(items, sessions, today = localDate()) {
  return {
    pending: items.filter((item) => !item.completed).length,
    completed: items.filter((item) => item.completed).length,
    overdue: items.filter((item) => !item.completed && item.date < today).length,
    recordedMinutes: Math.floor(items.reduce(
      (sum, item) => sum + planProgress(item, sessions).seconds,
      0,
    ) / 60),
  };
}

export function planTimeMetrics(item, sessions) {
  const targetSeconds = Math.max(0, Number(item?.targetMinutes || 0) * 60);
  const recordedSeconds = (Array.isArray(sessions) ? sessions : [])
    .filter((session) => session?.planItemId === item?.id)
    .reduce((total, session) => {
      const actual = session.actualSeconds == null
        ? Number(session.minutes || 0) * 60
        : Number(session.actualSeconds);
      return total + (Number.isFinite(actual) && actual > 0 ? actual : 0);
    }, 0);
  const remainingSeconds = Math.max(0, targetSeconds - recordedSeconds);
  const extraSeconds = Math.max(0, recordedSeconds - targetSeconds);
  const rawPercent = targetSeconds > 0 ? (recordedSeconds / targetSeconds) * 100 : 0;

  return {
    targetSeconds,
    recordedSeconds,
    remainingSeconds,
    extraSeconds,
    percent: Math.min(100, Math.round(rawPercent)),
    rawPercent: Math.round(rawPercent),
    reached: targetSeconds > 0 && recordedSeconds >= targetSeconds,
  };
}

export function summarizeTimeGoals(items, sessions) {
  const metrics = items.map((item) => planTimeMetrics(item, sessions));
  return {
    plannedSeconds: metrics.reduce((sum, metric) => sum + metric.targetSeconds, 0),
    recordedSeconds: metrics.reduce((sum, metric) => sum + metric.recordedSeconds, 0),
    remainingSeconds: metrics.reduce((sum, metric) => sum + metric.remainingSeconds, 0),
    reachedCount: metrics.filter((metric) => metric.reached).length,
    totalCount: metrics.length,
  };
}
