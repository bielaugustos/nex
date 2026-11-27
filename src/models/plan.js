export const localDate = (date = new Date()) => {
  const value = new Date(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
};

export const shiftDate = (dateString, days) => {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDate(date);
};

const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export function normalizeTags(tags) {
  const list = Array.isArray(tags) ? tags : [];
  return [...new Set(list
    .map((tag) => String(tag || '').trim().replace(/^#/, '').toLocaleLowerCase('pt-BR'))
    .filter((tag) => /^[\p{L}\p{N}_-]{1,30}$/u.test(tag)))].slice(0, 10);
}

export function normalizeAttachments(attachments) {
  return (Array.isArray(attachments) ? attachments : [])
    .map((attachment) => ({
      id: attachment?.id || newId(),
      name: String(attachment?.name || '').trim().slice(0, 80),
      url: String(attachment?.url || '').trim().slice(0, 2000),
      addedAt: Number.isFinite(attachment?.addedAt) ? attachment.addedAt : Date.now(),
    }))
    .filter((attachment) => /^(https?:\/\/|mailto:)/i.test(attachment.url))
    .map((attachment) => ({ ...attachment, name: attachment.name || attachment.url }))
    .slice(0, 20);
}

const NOTE_BLOCK_TYPES = new Set(['p', 'h1', 'h2', 'h3', 'bullet', 'check', 'quote', 'code', 'table']);
const NOTE_TEXT_STYLES = new Set(['p', 'h1', 'h2', 'h3', 'code']);
const NOTE_TEXT_ALIGNMENTS = new Set(['left', 'center', 'right', 'justify']);
export const NOTE_FONT_SIZES = [10, 14, 18, 20, 22, 28];
export const NOTE_BLOCK_MAX_INDENT = 8;
export const NOTE_TABLE_MAX_COLUMNS = 6;
export const NOTE_TABLE_MIN_COLUMN_WIDTH = 8;
export const NOTE_TABLE_MIN_ROW_HEIGHT = 48;
export const NOTE_TABLE_MAX_ROW_HEIGHT = 240;
const NOTE_FONT_FAMILIES = new Set(['roboto', 'dm-sans', 'arial', 'fira-code', 'ios']);
const BLOCK_STYLE_COLORS = new Set([
  '#000000',
  '#f97316', '#ef4444', '#8b5cf6', '#ec4899', '#eab308', '#06b6d4', '#22c55e', '#3b82f6', '#6366f1',
  '#f4f4f5', '#d4d4d8', '#a1a1aa', '#71717a',
  '#27272a', '#3f2a1e', '#2d2443', '#19312a', '#1d3040', '#3a2225', '#3a321b',
]);

const normalizeTableColumnWidths = (widths) => {
  if (!Array.isArray(widths) || widths.length < 1 || widths.length > NOTE_TABLE_MAX_COLUMNS) return null;
  const values = widths.map(Number);
  if (values.some((width) => !Number.isFinite(width) || width <= 0)) return null;
  const total = values.reduce((sum, width) => sum + width, 0);
  return values.map((width) => (width / total) * 100);
};

const normalizeTableRowHeights = (heights) => {
  if (!Array.isArray(heights) || heights.length < 1) return null;
  return heights.slice(0, 1000).map((height) => (
    Number.isFinite(height)
      ? Math.min(NOTE_TABLE_MAX_ROW_HEIGHT, Math.max(NOTE_TABLE_MIN_ROW_HEIGHT, Math.round(height)))
      : NOTE_TABLE_MIN_ROW_HEIGHT
  ));
};

export function normalizeNoteBlockStyles(styles) {
  if (!Array.isArray(styles)) return [];
  let remainingContent = 20000;
  return styles.slice(0, 1000).map((style) => {
    const rawContent = typeof style?.content === 'string' ? style.content : '';
    const content = rawContent.slice(0, remainingContent);
    remainingContent -= content.length;
    const type = NOTE_BLOCK_TYPES.has(style?.type) ? style.type : '';
    const textStyle = (type === 'bullet' || type === 'check') && NOTE_TEXT_STYLES.has(style?.textStyle)
      ? style.textStyle
      : null;
    const textAlign = NOTE_TEXT_ALIGNMENTS.has(style?.textAlign) ? style.textAlign : null;
    const indent = Number.isInteger(style?.indent) && style.indent >= 0 && style.indent <= NOTE_BLOCK_MAX_INDENT
      ? style.indent
      : null;
    const textColor = type && BLOCK_STYLE_COLORS.has(style?.textColor) ? style.textColor : null;
    const backgroundColor = type && BLOCK_STYLE_COLORS.has(style?.backgroundColor) ? style.backgroundColor : null;
    const validBackgroundColorOpacity = backgroundColor
      && Number.isInteger(style?.backgroundColorOpacity)
      && style.backgroundColorOpacity >= 0
      && style.backgroundColorOpacity <= 100;
    const backgroundColorOpacity = validBackgroundColorOpacity ? style.backgroundColorOpacity : null;
    const validFontSize = type && Number.isInteger(style?.fontSize) && style.fontSize >= 10 && style.fontSize <= 48;
    const fontSize = validFontSize
      ? NOTE_FONT_SIZES.reduce((closest, size) => (
        Math.abs(size - style.fontSize) < Math.abs(closest - style.fontSize) ? size : closest
      ))
      : null;
    const fontFamily = type && NOTE_FONT_FAMILIES.has(style?.fontFamily) ? style.fontFamily : null;
    const columnWidths = type === 'table' ? normalizeTableColumnWidths(style?.columnWidths) : null;
    const rowHeights = type === 'table' ? normalizeTableRowHeights(style?.rowHeights) : null;
    return {
      type,
      content,
      ...(textColor ? { textColor } : {}),
      ...(backgroundColor ? { backgroundColor } : {}),
      ...(backgroundColorOpacity !== null ? { backgroundColorOpacity } : {}),
      ...(textStyle ? { textStyle } : {}),
      ...(textAlign ? { textAlign } : {}),
      ...(indent ? { indent } : {}),
      ...(fontSize ? { fontSize } : {}),
      ...(fontFamily ? { fontFamily } : {}),
      ...(columnWidths ? { columnWidths } : {}),
      ...(rowHeights ? { rowHeights } : {}),
    };
  });
}

export function normalizeSubtasks(subtasks) {
  return (Array.isArray(subtasks) ? subtasks : [])
    .map((subtask) => ({
      id: subtask?.id || newId(),
      title: String(subtask?.title || '').trim().slice(0, 120),
      done: Boolean(subtask?.done),
    }))
    .filter((subtask) => subtask.title)
    .slice(0, 30);
}

export const subtaskProgress = (item) => {
  const list = Array.isArray(item?.subtasks) ? item.subtasks : [];
  return { done: list.filter((subtask) => subtask.done).length, total: list.length };
};

export const addSubtask = (item, title) => ({
  ...item, subtasks: normalizeSubtasks([...(item.subtasks || []), { title }]),
});
export const toggleSubtask = (item, id) => ({
  ...item,
  subtasks: (item.subtasks || []).map((subtask) => (subtask.id === id ? { ...subtask, done: !subtask.done } : subtask)),
});
export const removeSubtask = (item, id) => ({
  ...item, subtasks: (item.subtasks || []).filter((subtask) => subtask.id !== id),
});

export const REPEAT_OPTIONS = ['diaria', 'semanal', 'mensal'];
export const DEFAULT_CAPACITY = 120;

export const normalizeCapacity = (value) => {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return DEFAULT_CAPACITY;
  return Math.min(720, Math.max(30, number));
};

export const isOverdue = (item, today = localDate()) => Boolean(item?.date) && !item.completed && item.date < today;

export function createPlanItem(input) {
  const title = String(input.title || '').trim();
  const notes = String(input.notes || '').trim();
  const date = String(input.date || '');
  const numericTargetMinutes = input.targetMinutes == null || input.targetMinutes === ''
    ? null
    : Number(input.targetMinutes);
  const targetMinutes = numericTargetMinutes === 0 ? null : numericTargetMinutes;

  if (!title || title.length > 120) {
    throw new Error('Informe um título de até 120 caracteres');
  }
  if (notes.length > 20000) {
    throw new Error('As notas devem ter até 20000 caracteres');
  }
  const undated = input.date === '';
  if (!undated && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || localDate(`${date}T12:00:00`) !== date)) {
    throw new Error('Data inválida');
  }
  if (targetMinutes !== null && (!Number.isInteger(targetMinutes) || targetMinutes < 1 || targetMinutes > 480)) {
    throw new Error('Meta deve ser de 1 a 480 minutos');
  }
  if (!['alta', 'media', 'baixa'].includes(input.priority)) {
    throw new Error('Prioridade inválida');
  }

  if (input.repeat && !REPEAT_OPTIONS.includes(input.repeat)) {
    throw new Error('Repetição inválida');
  }
  if (input.startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.startTime)) {
    throw new Error('Horário inválido');
  }
  if (input.endTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.endTime)) {
    throw new Error('Horário inválido');
  }
  const startTime = !undated && input.startTime ? input.startTime : null;
  const endTime = !undated && input.endTime ? input.endTime : null;
  const tags = normalizeTags(input.tags);
  const subtasks = normalizeSubtasks(input.subtasks);
  const attachments = normalizeAttachments(input.attachments);
  const repeat = !undated && input.repeat ? input.repeat : null;
  const deckId = input.deckId ? String(input.deckId) : null;
  const headerColor = typeof input.headerColor === 'string' ? input.headerColor : null;
  const titleIcon = typeof input.titleIcon === 'string' ? input.titleIcon : null;
  const noteBlockStyles = normalizeNoteBlockStyles(input.noteBlockStyles);

  return {
    id: input.id || newId(),
    title,
    notes,
    ...(noteBlockStyles.some((style) => style.textColor || style.backgroundColor || style.backgroundColorOpacity !== undefined || style.textStyle || style.textAlign || style.indent || style.fontSize || style.fontFamily || style.columnWidths?.length || style.rowHeights?.length) ? { noteBlockStyles } : {}),
    date,
    targetMinutes,
    priority: input.priority,
    completed: Boolean(input.completed),
    createdAt: input.createdAt || Date.now(),
    ...(tags.length ? { tags } : {}),
    ...(subtasks.length ? { subtasks } : {}),
    ...(attachments.length ? { attachments } : {}),
    ...(Number.isFinite(input.completedAt) && input.completed ? { completedAt: input.completedAt } : {}),
    ...(repeat ? { repeat } : {}),
    ...(deckId ? { deckId } : {}),
    ...(headerColor ? { headerColor } : {}),
    ...(titleIcon ? { titleIcon } : {}),
    ...(startTime ? { startTime } : {}),
    ...(endTime ? { endTime } : {}),
  };
}

export function nextOccurrenceDate(date, repeat) {
  if (!date || !REPEAT_OPTIONS.includes(repeat)) return null;
  if (repeat === 'diaria') return shiftDate(date, 1);
  if (repeat === 'semanal') return shiftDate(date, 7);
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(year, month + 1, 0).getDate();
  return localDate(new Date(year, month, Math.min(day, last), 12));
}

export function setCompleted(items, matches, completed) {
  const result = [];
  (Array.isArray(items) ? items : []).forEach((item) => {
    if (!matches(item) || Boolean(item.completed) === completed) {
      result.push(item);
      return;
    }
    result.push({ ...item, completed, ...(completed ? { completedAt: Date.now() } : { completedAt: undefined }) });
    if (completed && item.repeat) {
      const date = nextOccurrenceDate(item.date, item.repeat);
      if (date) {
        result.push({
          ...item,
          id: newId(),
          date,
          completed: false,
          completedAt: undefined,
          createdAt: Date.now(),
          subtasks: item.subtasks?.map((subtask) => ({ ...subtask, id: newId(), done: false })),
        });
      }
    }
  });
  return result;
}

export const toggleCompleted = (items, id) => {
  const target = (Array.isArray(items) ? items : []).find((item) => item.id === id);
  return setCompleted(items, (item) => item.id === id, !target?.completed);
};

export const moveToDate = (item, date) => createPlanItem({ ...item, date });

export function postponeDate(kind, today = localDate()) {
  return shiftDate(today, kind === 'semana' ? 7 : 1);
}

export function weekStrip(items, dateString) {
  const dates = weekDates(dateString);
  return dates
    .map((date) => ({ date, count: dayLoad(items, date).count }));
}

export function monthCounts(items, year) {
  const counts = Array(12).fill(0);
  (Array.isArray(items) ? items : []).forEach((item) => {
    if (!item.completed && item.date?.startsWith(`${year}-`)) counts[Number(item.date.slice(5, 7)) - 1] += 1;
  });
  return counts;
}

export function exportPlanCsv(items) {
  const quote = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const rows = (Array.isArray(items) ? items : []).map((item) => [
    item.title, item.date || '', item.targetMinutes, item.priority, item.completed ? 'concluída' : 'pendente',
    (item.tags || []).join(' '), item.repeat || '', item.notes || '',
  ].map(quote).join(','));
  return [['título', 'data', 'minutos', 'prioridade', 'status', 'etiquetas', 'repetição', 'notas'].map(quote).join(','), ...rows].join('\n');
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
    percent: item.targetMinutes > 0
      ? Math.min(100, Math.round(seconds / (item.targetMinutes * 60) * 100))
      : 0,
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

export function monthDates(dateString) {
  const [year, month] = dateString.split('-').map(Number);
  const total = new Date(year, month, 0).getDate();
  return Array.from({ length: total }, (_, index) => `${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`);
}

export function monthGrid(dateString) {
  const days = monthDates(dateString);
  const start = weekDates(days[0])[0];
  const end = weekDates(days[days.length - 1])[6];
  const cells = [];
  for (let day = start; day <= end; day = shiftDate(day, 1)) cells.push(day);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export function periodDates(period, dateString) {
  if (period === 'semana') return weekDates(dateString);
  if (period === 'mes') return monthDates(dateString);
  return [dateString];
}

export function dayLoad(items, date, capacity = 120) {
  const pending = (Array.isArray(items) ? items : []).filter((item) => item.date === date && !item.completed);
  const minutes = pending.reduce((sum, item) => sum + Number(item.targetMinutes || 0), 0);
  return { count: pending.length, minutes, capacity, full: minutes > capacity };
}

export function groupPlanItems(items, today = localDate()) {
  const rank = { alta: 0, media: 1, baixa: 2 };
  const pending = (Array.isArray(items) ? items : []).filter((item) => !item.completed);
  const sorted = [...pending].sort((a, b) => a.date.localeCompare(b.date)
    || (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9));
  return {
    overdue: sorted.filter((item) => isOverdue(item, today)),
    today: sorted.filter((item) => item.date === today),
    upcoming: sorted.filter((item) => item.date > today),
    undated: sorted.filter((item) => !item.date),
  };
}

const WEEKDAYS = {
  dom: 0, domingo: 0, seg: 1, segunda: 1, ter: 2, terca: 2, qua: 3, quarta: 3,
  qui: 4, quinta: 4, sex: 5, sexta: 5, sab: 6, sabado: 6,
};

export function parseQuickTask(text, today = localDate()) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const kept = [];
  const found = {
    date: null, duration: null, priority: null, tags: [],
  };
  let date = today;
  let targetMinutes = 0;
  let priority = 'media';
  const fold = (word) => normalizePlanText(word);

  words.forEach((word) => {
    const key = fold(word);
    let match;
    if (/^#[\p{L}\p{N}_-]+$/u.test(word)) {
      found.tags.push(word.slice(1).toLocaleLowerCase('pt-BR'));
    } else if (word === '!' || word === '!!') {
      priority = word === '!!' ? 'alta' : 'media';
      found.priority = priority;
    } else if ((match = key.match(/^(\d{1,3})(m|min|h)$/))) {
      const minutes = Number(match[1]) * (match[2] === 'h' ? 60 : 1);
      if (minutes >= 1 && minutes <= 480) {
        targetMinutes = minutes;
        found.duration = minutes;
      } else kept.push(word);
    } else if (key === 'hoje') {
      date = today;
      found.date = date;
    } else if (key === 'amanha') {
      date = shiftDate(today, 1);
      found.date = date;
    } else if (key in WEEKDAYS) {
      const current = new Date(`${today}T12:00:00`).getDay();
      date = shiftDate(today, ((WEEKDAYS[key] - current + 6) % 7) + 1);
      found.date = date;
    } else if ((match = key.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/))) {
      const year = match[3] || today.slice(0, 4);
      let candidate = `${year}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
      if (localDate(`${candidate}T12:00:00`) !== candidate) kept.push(word);
      else {
        if (!match[3] && candidate < today) candidate = `${Number(year) + 1}${candidate.slice(4)}`;
        date = candidate;
        found.date = date;
      }
    } else kept.push(word);
  });

  return {
    title: kept.join(' '), date, targetMinutes, priority, tags: normalizeTags(found.tags), found,
  };
}

function normalizePlanText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

export function applyFilters(tasks, filters = {}) {
  const period = ['semana', 'mes', 'todos'].includes(filters.period) ? filters.period : 'dia';
  const date = filters.date || localDate();
  const days = periodDates(period, date);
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
      // busca ignora o período e procura em todas as datas
      if (
        !query
        && period !== 'todos'
        && !days.includes(task.date)
        && !(filters.includeUndated && !task.date)
      ) return false;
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
        const searchable = normalizePlanText([
          task.title, task.notes || '', (task.tags || []).join(' '),
          (task.subtasks || []).map((subtask) => subtask.title).join(' '),
        ].join(' '));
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
    if (status === 'overdue') return isOverdue(item, today);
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
    overdue: items.filter((item) => isOverdue(item, today)).length,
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
