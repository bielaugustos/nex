export const localDate = (date = new Date()) => {
  const value = new Date(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
};

export function createPlanItem(input) {
  const title = String(input.title || '').trim();
  const date = String(input.date || '');
  const targetMinutes = Number(input.targetMinutes);

  if (!title || title.length > 120) {
    throw new Error('Informe um título de até 120 caracteres');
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
