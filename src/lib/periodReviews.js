import { sessionMinutes } from './analytics.js';

const validDate = (date) => date instanceof Date && Number.isFinite(date.getTime());
const dayStart = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function reviewPeriod(type, offset = 0, now = new Date()) {
  if (!['week', 'month'].includes(type) || !Number.isInteger(offset) || offset > 0 || offset < -240 || !validDate(now)) {
    throw new Error('Período inválido');
  }
  const today = dayStart(now);
  let start;
  let end;
  if (type === 'week') {
    start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + offset * 7);
    end = new Date(start);
    end.setDate(end.getDate() + 7);
  } else {
    start = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  }
  const key = `${type}:${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
  return {
    key,
    type,
    start: start.getTime(),
    end: end.getTime(),
    label: type === 'week'
      ? `${start.toLocaleDateString('pt-BR')} a ${new Date(end.getTime() - 1).toLocaleDateString('pt-BR')}`
      : start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
  };
}

export function reviewMetrics(sessions = [], plans = [], period) {
  const eligible = (Array.isArray(sessions) ? sessions : []).filter((session) => {
    const time = Number(session?.timestamp);
    return Number.isFinite(time)
      && time >= period.start
      && time < period.end
      && session.phase !== 'break'
      && session.category !== 'Descanso';
  });
  const seconds = Math.round(eligible.reduce((total, session) => {
    const minutes = sessionMinutes(session);
    return total + (Number.isFinite(minutes) && minutes > 0 ? minutes * 60 : 0);
  }, 0));
  const days = new Set(eligible.map((session) => new Date(Number(session.timestamp)).toDateString())).size;
  const tasks = (Array.isArray(plans) ? plans : []).filter((item) => {
    if (typeof item.date !== 'string') return false;
    const timestamp = new Date(`${item.date}T12:00:00`).getTime();
    return Number.isFinite(timestamp) && timestamp >= period.start && timestamp < period.end;
  });
  return {
    seconds,
    sessions: eligible.length,
    activeDays: days,
    plannedTasks: tasks.length,
    completedTasks: tasks.filter((item) => item.completed).length,
  };
}

export function saveReview(previous, period, input, now = Date.now()) {
  const fields = ['worked', 'challenges', 'learned', 'nextPriorities'];
  const review = { key: period.key, type: period.type, periodStart: period.start, updatedAt: now };
  for (const field of fields) {
    const value = String(input[field] ?? '').trim();
    if (value.length > 4000) throw new Error('Cada campo deve ter até 4.000 caracteres');
    review[field] = value;
  }
  if (!fields.some((field) => review[field])) throw new Error('Preencha ao menos um campo da revisão');
  return [
    ...(Array.isArray(previous) ? previous : []).filter((item) => item.key !== period.key),
    review,
  ].sort((a, b) => b.periodStart - a.periodStart);
}
