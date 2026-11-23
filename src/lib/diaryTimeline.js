function timestampMs(value) {
  const numeric = Number(value);
  if (Number.isFinite(numeric)) return numeric < 1e12 ? numeric * 1000 : numeric;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function localDayKey(value) {
  const date = new Date(timestampMs(value));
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

export function yearMonths(year) {
  if (!Number.isInteger(year) || year < 1) throw new Error('Ano inválido');
  return Array.from({ length: 12 }, (_, month) => ({
    month,
    days: monthDays(year, month),
    offset: (new Date(year, month, 1).getDay() + 6) % 7,
  }));
}

export function timelineForDay(sessions, entries, day, goalColors = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  return timelineForAll(sessions, entries, goalColors)
    .filter((item) => localDayKey(item.timestamp) === day);
}

export function timelineForAll(sessions, entries, goalColors = {}) {
  const daySessions = (Array.isArray(sessions) ? sessions : [])
    .filter(Boolean);
  const clock = (value) => new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const focus = daySessions.map((session) => {
    const seconds = Number.isFinite(Number(session.actualSeconds))
      ? Number(session.actualSeconds)
      : Number(session.minutes || 0) * 60;
    const end = timestampMs(session.timestamp);
    const minutes = Math.max(1, Math.round(seconds / 60));
    return {
      id: `session:${session.id}`,
      sessionId: session.id,
      type: 'session',
      timestamp: end,
      title: session.title || 'Sessão de foco',
      focusName: session.focusName || session.category || 'Foco',
      category: session.category || '',
      color: goalColors[session.category] || '#FA7321',
      rating: session.rating,
      note: session.note || '',
      startTime: clock(end - Math.max(60, seconds) * 1000),
      detail: `${minutes} min`,
    };
  });
  const notes = (Array.isArray(entries) ? entries : [])
    .filter(Boolean)
    .map((entry) => ({
      id: `note:${entry.id}`,
      entryId: entry.id,
      type: 'note',
      color: '#FA7321',
      timestamp: timestampMs(entry.createdAt),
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

export function eventTypesByDay(sessions, entries) {
  const result = new Map();
  const add = (value, type) => {
    const day = localDayKey(value);
    if (!day) return;
    if (!result.has(day)) result.set(day, new Set());
    result.get(day).add(type);
  };
  (Array.isArray(sessions) ? sessions : []).forEach((session) => add(session?.timestamp, 'session'));
  (Array.isArray(entries) ? entries : []).forEach((entry) => add(entry?.createdAt, 'note'));
  return result;
}

export const HOUR_PX = 72;
export const MIN_ZOOM = 48;
export const MAX_ZOOM = 160;
export const MIN_BLOCK_PX = 20;
const DAY_MINUTES = 1440;

export const yFromMinutes = (minutes, zoom = HOUR_PX) => (minutes / 60) * zoom;
export const minutesFromY = (y, zoom = HOUR_PX) => (y / zoom) * 60;
export const snapMinutes = (minutes, step = 5) => Math.round(minutes / step) * step;
export const clampZoom = (zoom) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(zoom) || HOUR_PX));

const minuteOfDay = (timestamp, day) => {
  const start = new Date(`${day}T00:00:00`).getTime();
  return (timestamp - start) / 60000;
};

// Sessão registrada no fim: o início real é o timestamp menos a duração, e o fim nunca passa de "agora".
export function timelineBlocksForDay({ sessions, entries, planItems, day, now = Date.now() }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  const blocks = [];
  const done = new Set();
  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    if (!session || localDayKey(session.timestamp) !== day) return;
    const seconds = Number.isFinite(Number(session.actualSeconds))
      ? Number(session.actualSeconds)
      : Number(session.minutes || 0) * 60;
    const end = Math.min(Number(session.timestamp), now);
    const start = end - Math.max(60, seconds) * 1000;
    const ini = Math.max(0, minuteOfDay(start, day));
    const fim = Math.min(DAY_MINUTES, minuteOfDay(end, day));
    if (fim <= ini) return;
    if (session.planItemId) done.add(String(session.planItemId));
    blocks.push({
      id: `session:${session.id}`,
      sessionId: session.id,
      type: 'focus',
      ini: Math.round(ini),
      fim: Math.max(Math.round(ini) + 1, Math.round(fim)),
      title: session.title,
      activity: session.focusName || session.category || '',
      minutes: Math.max(1, Math.round(seconds / 60)),
      planItemId: session.planItemId || null,
      note: session.note || '',
      rating: session.rating,
    });
  });
  (Array.isArray(planItems) ? planItems : []).forEach((item) => {
    if (!item || item.date !== day || !item.startTime || !item.targetMinutes) return;
    const [h, m] = item.startTime.split(':').map(Number);
    const ini = h * 60 + m;
    blocks.push({
      id: `plan:${item.id}`,
      type: 'planned',
      ini,
      fim: Math.min(DAY_MINUTES, ini + item.targetMinutes),
      title: item.title,
      activity: (item.tags || []).map((tag) => `#${tag}`).join(' '),
      minutes: item.targetMinutes,
      planItemId: item.id,
      ghost: done.has(String(item.id)),
      completed: Boolean(item.completed),
    });
  });
  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    if (!entry || localDayKey(entry.createdAt) !== day) return;
    const ini = Math.round(minuteOfDay(entry.createdAt, day));
    blocks.push({
      id: `note:${entry.id}`,
      type: 'note',
      entryId: entry.id,
      ini,
      fim: Math.min(DAY_MINUTES, ini + 15),
      title: entry.title || 'Anotação',
      note: entry.body || '',
      minutes: 0,
    });
  });
  return blocks.sort((a, b) => a.ini - b.ini || b.fim - a.fim);
}

// Agrupa blocos que se tocam e distribui em colunas (largura = 1/total).
export function layoutColumns(blocks) {
  const ordered = [...blocks].sort((a, b) => a.ini - b.ini || b.fim - a.fim);
  const out = [];
  let group = [];
  let groupEnd = -1;
  let columns = [];
  const close = () => group.forEach((item) => { item.total = columns.length; });
  ordered.forEach((block) => {
    if (block.ini >= groupEnd) {
      close();
      group = [];
      columns = [];
    }
    let col = columns.findIndex((end) => end <= block.ini);
    if (col === -1) {
      col = columns.length;
      columns.push(0);
    }
    columns[col] = block.fim;
    const item = { id: block.id, col, total: 0 };
    group.push(item);
    out.push(item);
    groupEnd = Math.max(groupEnd, block.fim);
  });
  close();
  return out;
}

// Quanto conteúdo cabe conforme a altura do bloco em px.
export function detailLevel(height) {
  if (height < 24) return 'title';
  if (height < 48) return 'time';
  if (height < 80) return 'activity';
  return 'full';
}

// Janela visível: do primeiro evento (ou agora) -1h até o último +2h, em horas inteiras.
export function visibleRange(blocks, nowMinutes = null) {
  const points = blocks.flatMap((block) => [block.ini, block.fim]);
  if (nowMinutes != null) points.push(nowMinutes);
  if (!points.length) return { startHour: 6, endHour: 22 };
  const startHour = Math.max(0, Math.floor((Math.min(...points) - 60) / 60));
  const endHour = Math.min(24, Math.ceil((Math.max(...points) + 120) / 60));
  return endHour - startHour < 4
    ? { startHour: Math.max(0, Math.min(startHour, 20)), endHour: Math.min(24, Math.max(endHour, startHour + 4)) }
    : { startHour, endHour };
}

export const hideHourLabel = (hourMinutes, nowMinutes, zoom = HOUR_PX, threshold = 14) => (
  nowMinutes != null && Math.abs(yFromMinutes(hourMinutes - nowMinutes, zoom)) < threshold
);

export const formatClock = (minutes) => {
  const total = Math.max(0, Math.min(DAY_MINUTES, Math.round(minutes)));
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

// Espaços livres (≥ min minutos) entre blocos, dentro da janela informada.
export function freeSlots(blocks, from, to, min = 30) {
  const busy = blocks.filter((block) => block.type !== 'note').sort((a, b) => a.ini - b.ini);
  const slots = [];
  let cursor = from;
  busy.forEach((block) => {
    if (block.ini - cursor >= min) slots.push({ ini: cursor, fim: block.ini });
    cursor = Math.max(cursor, block.fim);
  });
  if (to - cursor >= min) slots.push({ ini: cursor, fim: to });
  return slots;
}
