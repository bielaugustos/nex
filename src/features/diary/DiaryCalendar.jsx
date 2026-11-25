import React from 'react';
import { CaretDown, Check, Gear, Info, PencilSimple, Trash } from '@phosphor-icons/react';
import {
  eventTypesByDay, formatClock, localDayKey, monthDays, timelineBlocksForDay, timelineForAll, timelineForDay, yearMonths,
} from '../../lib/diaryTimeline.js';
import { createPlanItem, toggleCompleted } from '../../models/plan.js';
import { createDiaryEntry, updateDiaryEntry } from '../../lib/diaryEntries.js';
import { useStored } from '../../hooks/useStored.js';
import DateStepper from '../../components/DateStepper.jsx';
import TaskDetailsDrawer from '../../components/TaskDetailsDrawer.jsx';
import MarkdownEditor, { blocksToMarkdown } from '../../components/MarkdownEditor.jsx';
import DiaryTimelineGrid from './DiaryTimelineGrid.jsx';
import DayView from './DayView.jsx';
import {
  CalendarBlank, CheckSquare, ChatTeardrop, FileText, Play, Star,
} from '@phosphor-icons/react';
import '../../styles/diaryCalendar.css';

const weekdayNames = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const priorityLabel = (priority) => ({ alta: 'Alta', media: 'Média', baixa: 'Baixa' }[priority] || 'Média');
const repeatLabel = (repeat) => ({ diaria: 'todo dia', semanal: 'toda semana', mensal: 'todo mês' }[repeat] || repeat);
const formatTaskDate = (date) => date
  ? new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'sem data';
const formatTaskCreatedAt = (value) => value
  ? new Date(value).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'data desconhecida';
const formatTaskDuration = (seconds) => {
  const minutes = Math.max(0, Math.round(Number(seconds || 0) / 60));
  return minutes ? `${minutes} min` : '0 min';
};
const formatHistoryDate = (timestamp) => {
  const date = new Date(Number(timestamp));
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
    : 'sem data';
};

export default function DiaryCalendar({
  sessions,
  entries,
  setEntries,
  onEditNote,
  onEditSession,
  onDeleteNote,
  onDeleteSession,
  onSelectNote,
  goalColors = {},
  sectionRef,
  addEventRequest = 0,
  onCalendarViewChange,
  onToggleNavigation,
  navigate,
  navigationHidden = false,
  calendarView: controlledCalendarView,
  historyQuery = '',
  searchField = null,
  searchActive = false,
  searchResults = [],
  searchResultFilters = null,
  onMarkdownEditorChange,
  markdownEditorBackRequest = 0,
}) {
  const [selected, setSelected] = React.useState(() => localDayKey(Date.now()));
  const [internalCalendarView, setInternalCalendarView] = React.useState('month');
  const calendarView = controlledCalendarView || internalCalendarView;
  const [month, setMonth] = React.useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [taskDetailsId, setTaskDetailsId] = React.useState(null);
  const [editingMarkdownTaskId, setEditingMarkdownTaskId] = React.useState(() => (
    typeof window !== 'undefined'
      ? window.sessionStorage.getItem('nexo-markdown-editor-task')
      : null
  ));
  const [historyFilter, setHistoryFilter] = React.useState('todos');
  const [historyCollapsed, setHistoryCollapsed] = React.useState(false);
  const [inlineCreateOpen, setInlineCreateOpen] = React.useState(false);
  const [inlineCreateType, setInlineCreateType] = React.useState('nota');
  const [inlineCreateText, setInlineCreateText] = React.useState('');
  const [inlineCreateStartTime, setInlineCreateStartTime] = React.useState('');
  const [inlineCreateEndTime, setInlineCreateEndTime] = React.useState('');
  const [editingNoteId, setEditingNoteId] = React.useState(null);
  const [editingTaskId, setEditingTaskId] = React.useState(null);
  const [selectedTaskDuration, setSelectedTaskDuration] = React.useState(null);
  const inlineNoteInputRef = React.useRef(null);
  const year = month.getFullYear();
  const index = month.getMonth();
  const todayKey = localDayKey(Date.now());
  const dates = monthDays(year, index);
  const offset = (new Date(year, index, 1).getDay() + 6) % 7;
  const roadmapEvents = timelineForAll(sessions, entries, goalColors);
  const taskEvents = React.useMemo(() => (Array.isArray(planItems) ? planItems : [])
    .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item?.date))
    .map((item) => ({
      id: `task:${item.id}`,
      taskId: item.id,
      type: 'task',
      timestamp: new Date(`${item.date}T${item.startTime || '12:00'}:00`).getTime(),
      title: item.title,
      detail: `${item.completed ? 'concluída' : 'pendente'}${item.targetMinutes ? ` · ${item.targetMinutes} min` : ''}`,
      date: item.date,
      completed: Boolean(item.completed),
    })), [planItems]);
  const calendarEvents = React.useMemo(
    () => [...roadmapEvents, ...taskEvents].sort((a, b) => b.timestamp - a.timestamp),
    [roadmapEvents, taskEvents],
  );
  const timelineBlocks = React.useMemo(
    () => timelineBlocksForDay({
      sessions, entries, planItems, day: selected,
    }),
    [sessions, entries, planItems, selected],
  );
  const taskCompletionByDay = React.useMemo(() => {
    const result = new Map();
    taskEvents.forEach((item) => {
      const current = result.get(item.date) || { total: 0, completed: 0 };
      current.total += 1;
      if (item.completed) current.completed += 1;
      result.set(item.date, current);
    });
    result.forEach((value, day) => {
      result.set(day, { ...value, allCompleted: value.total > 0 && value.completed === value.total });
    });
    return result;
  }, [taskEvents]);
  const eventTypes = React.useMemo(() => {
    const result = eventTypesByDay(sessions, entries);
    taskEvents.forEach((item) => {
      if (!result.has(item.date)) result.set(item.date, new Set());
      result.get(item.date).add('task');
    });
    calendarEvents.forEach((item) => {
      const day = localDayKey(item.timestamp);
      if (!result.has(day)) result.set(day, new Set());
      result.get(day).add(item.type);
    });
    return result;
  }, [sessions, entries, taskEvents, calendarEvents]);
  const recordCount = (day) => calendarEvents.filter((item) => localDayKey(item.timestamp) === day).length;
  const updatePlan = React.useCallback((id, patch) => {
    setPlanItems((previous) => (Array.isArray(previous) ? previous : []).map((item) => {
      if (item.id !== id) return item;
      try {
        return createPlanItem({ ...item, ...patch });
      } catch {
        return item;
      }
    }));
  }, [setPlanItems]);
  const createBlock = React.useCallback((startMinutes) => {
    const item = createPlanItem({
      title: 'novo bloco', date: selected || localDayKey(Date.now()), startTime: formatClock(Math.min(startMinutes, 1435)),
      targetMinutes: 25, priority: 'media',
    });
    setPlanItems((previous) => [...(Array.isArray(previous) ? previous : []), item]);
  }, [selected, setPlanItems]);
  const saveInlineRecord = (event) => {
    event.preventDefault();
    const text = inlineCreateText.trim();
    if (!text || !selected) return;
    if (editingNoteId) {
      setEntries?.((previous) => updateDiaryEntry(previous, editingNoteId, { body: text }));
      setInlineCreateText('');
      setInlineCreateStartTime('');
      setInlineCreateEndTime('');
      setInlineCreateOpen(false);
      setEditingNoteId(null);
      setEditingTaskId(null);
      setSelectedTaskDuration(null);
      return;
    }
    if (editingTaskId) {
      const startMinutes = inlineCreateStartTime
        ? Number(inlineCreateStartTime.slice(0, 2)) * 60 + Number(inlineCreateStartTime.slice(3))
        : null;
      const endMinutes = inlineCreateEndTime
        ? Number(inlineCreateEndTime.slice(0, 2)) * 60 + Number(inlineCreateEndTime.slice(3))
        : null;
      const targetMinutes = startMinutes !== null && endMinutes !== null && endMinutes > startMinutes
        ? endMinutes - startMinutes
        : 25;
      updatePlan(editingTaskId, {
        title: text,
        date: selected,
        startTime: inlineCreateStartTime || undefined,
        endTime: inlineCreateEndTime || undefined,
        targetMinutes,
      });
      setInlineCreateText('');
      setInlineCreateStartTime('');
      setInlineCreateEndTime('');
      setInlineCreateOpen(false);
      setEditingTaskId(null);
      setSelectedTaskDuration(null);
      return;
    }
    const createdAt = new Date(`${selected}T12:00:00`).getTime();
    if (inlineCreateType === 'tarefa') {
      const startMinutes = inlineCreateStartTime
        ? Number(inlineCreateStartTime.slice(0, 2)) * 60 + Number(inlineCreateStartTime.slice(3))
        : null;
      const endMinutes = inlineCreateEndTime
        ? Number(inlineCreateEndTime.slice(0, 2)) * 60 + Number(inlineCreateEndTime.slice(3))
        : null;
      const targetMinutes = startMinutes !== null && endMinutes !== null && endMinutes > startMinutes
        ? endMinutes - startMinutes
        : 25;
      const item = createPlanItem({
        title: text,
        date: selected,
        startTime: inlineCreateStartTime || undefined,
        endTime: inlineCreateEndTime || undefined,
        targetMinutes,
        priority: 'media',
      });
      setPlanItems((previous) => [...(Array.isArray(previous) ? previous : []), item]);
    } else {
      const entry = {
        ...createDiaryEntry({
          title: 'nota',
          body: text,
        }, createdAt),
      };
      setEntries?.((previous) => [entry, ...(Array.isArray(previous) ? previous : [])]);
    }
    setInlineCreateText('');
    setInlineCreateStartTime('');
    setInlineCreateEndTime('');
    setInlineCreateOpen(false);
    setSelectedTaskDuration(null);
  };
  const discardInlineCreate = () => {
    setInlineCreateText('');
    setInlineCreateStartTime('');
    setInlineCreateEndTime('');
    setInlineCreateOpen(false);
    setEditingNoteId(null);
    setEditingTaskId(null);
    setSelectedTaskDuration(null);
  };
  const selectInlineCreateType = (type) => {
    setInlineCreateType(type);
    if (type !== 'tarefa') {
      setInlineCreateStartTime('');
      setInlineCreateEndTime('');
      setSelectedTaskDuration(null);
      return;
    }
    const now = new Date();
    const finish = new Date(now.getTime() + 25 * 60 * 1000);
    const formatTime = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    setInlineCreateStartTime(formatTime(now));
    setInlineCreateEndTime(formatTime(finish));
    setSelectedTaskDuration(25);
  };
  const openInlineNoteEdit = (entry) => {
    if (!entry) return;
    if (editingNoteId === entry.id && inlineCreateOpen) {
      setInlineCreateText('');
      setInlineCreateStartTime('');
      setInlineCreateEndTime('');
      setInlineCreateOpen(false);
      setEditingNoteId(null);
      setSelectedTaskDuration(null);
      return;
    }
    setEditingNoteId(entry.id);
    setEditingTaskId(null);
    setInlineCreateType('nota');
    setInlineCreateText(entry.body || '');
    setInlineCreateStartTime('');
    setInlineCreateEndTime('');
    setSelectedTaskDuration(null);
    setInlineCreateOpen(true);
  };
  const openInlineTaskEdit = (block) => {
    if (!block?.planItemId) return;
    if (editingTaskId === block.planItemId && inlineCreateOpen) {
      setInlineCreateText('');
      setInlineCreateStartTime('');
      setInlineCreateEndTime('');
      setInlineCreateOpen(false);
      setEditingTaskId(null);
      setSelectedTaskDuration(null);
      return;
    }
    const startMinutes = Number(block.ini) || 0;
    const duration = Number(block.minutes) > 0 ? Number(block.minutes) : 25;
    setEditingNoteId(null);
    setEditingTaskId(block.planItemId);
    setInlineCreateType('tarefa');
    setInlineCreateText(block.title || '');
    setInlineCreateStartTime(formatClock(startMinutes));
    setInlineCreateEndTime(formatClock(Math.min(1439, startMinutes + duration)));
    setSelectedTaskDuration(duration);
    setInlineCreateOpen(true);
  };
  const handledAddEventRequest = React.useRef(0);
  React.useEffect(() => {
    if (!addEventRequest || addEventRequest <= handledAddEventRequest.current) return;
    handledAddEventRequest.current = addEventRequest;
    const now = new Date();
    createBlock(now.getHours() * 60 + now.getMinutes());
  }, [addEventRequest, createBlock]);
  React.useEffect(() => {
    if (!inlineCreateOpen) return undefined;
    const frame = window.requestAnimationFrame(() => {
      inlineNoteInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [inlineCreateOpen]);
  const changeDate = (value) => {
    if (!value) return;
    setSelected(value);
    const date = new Date(`${value}T12:00:00`);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };
  const selectedDate = new Date(`${selected || todayKey}T12:00:00`);
  const weekStart = new Date(selectedDate);
  weekStart.setDate(selectedDate.getDate() - ((selectedDate.getDay() + 6) % 7));
  const weekDates = Array.from({ length: 7 }, (_, dayIndex) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + dayIndex);
    return localDayKey(date.getTime());
  });
  const visibleDates = calendarView === 'week' ? weekDates : dates;
  const visibleOffset = calendarView === 'month' ? offset : 0;
  const monthGridLeadingDates = calendarView === 'month'
    ? Array.from({ length: visibleOffset }, (_, emptyIndex) => {
      const date = new Date(year, index, 1 - visibleOffset + emptyIndex);
      return localDayKey(date.getTime());
    })
    : [];
  const monthGridTrailingCount = calendarView === 'month'
    ? (7 - ((visibleOffset + dates.length) % 7)) % 7
    : 0;
  const monthGridTrailingDates = Array.from({ length: monthGridTrailingCount }, (_, emptyIndex) => {
    const date = new Date(year, index, dates.length + emptyIndex + 1);
    return localDayKey(date.getTime());
  });
  const selectedMonthDayIndex = calendarView === 'month' ? visibleDates.indexOf(selected) : -1;
  const selectedMonthRowEndIndex = selectedMonthDayIndex >= 0
    ? Math.min(
      visibleDates.length - 1,
      Math.ceil((selectedMonthDayIndex + visibleOffset + 1) / 7) * 7 - visibleOffset - 1,
    )
    : -1;
  const yearCalendar = calendarView === 'year' ? yearMonths(year) : [];
  const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format;
  const changeCalendarView = (view) => {
    if (onCalendarViewChange) onCalendarViewChange(view);
    else setInternalCalendarView(view);
  };

  const changeYear = (amount) => {
    const next = new Date(year + amount, index, 1, 12);
    setMonth(next);
    setSelected(localDayKey(next));
  };

  const goToToday = () => {
    const today = new Date();
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1, 12));
    setSelected(localDayKey(today.getTime()));
    changeCalendarView('month');
  };

  const openMonth = (monthIndex) => {
    const next = new Date(year, monthIndex, 1, 12);
    setMonth(next);
    setSelected(localDayKey(next));
    changeCalendarView('month');
  };

  const renderEventCard = (item) => (
    <li key={item.id} className={`diary-calendar-history-item is-${item.type}`}>
      <div className="diary-calendar-history-icon" aria-hidden="true">
        {item.type === 'session' ? <Play size={13} weight="fill" />
          : item.type === 'task' ? <Check size={13} weight="bold" />
            : <FileText size={13} weight="bold" />}
      </div>
      <div className="diary-calendar-history-copy">
        <strong>{item.type === 'session'
          ? `sessão de foco · ${item.dateLabel || formatHistoryDate(item.timestamp)}`
          : item.type === 'task'
            ? `tarefa · ${item.dateLabel || formatHistoryDate(item.timestamp)}`
            : `nota · ${item.dateLabel || formatHistoryDate(item.timestamp)}`}</strong>
        <span>{item.title}{item.detail ? ` · ${item.detail}` : ''}</span>
        {item.type === 'session' && (
          <>
            <span>foco: {item.focusName || 'não informado'}</span>
            <span>atividade: {item.category || 'não informada'}</span>
            {item.note && <p className="diary-calendar-history-note">reflexão: {item.note}</p>}
          </>
        )}
        {item.type === 'session' && Number.isInteger(Number(item.rating)) && Number(item.rating) >= 1 && Number(item.rating) <= 5 && (
          <span className="diary-calendar-history-rating" aria-label={`Avaliação: ${item.rating} de 5`}>
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} size={12} weight={index < Number(item.rating) ? 'fill' : 'regular'} aria-hidden="true" />
            ))}
            <b>{item.rating}/5</b>
          </span>
        )}
      </div>
      {item.type === 'task' ? (
        <div className="diary-calendar-task-actions">
          <button
            type="button"
            className="diary-calendar-task-info"
            onClick={() => setTaskDetailsId(item.taskId)}
            aria-label={`Ver informações de ${item.title}`}
            title="Ver informações"
          >
            <Info size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`diary-calendar-task-toggle${item.completed ? ' is-completed' : ''}`}
            onClick={() => setPlanItems((current) => toggleCompleted(current, item.taskId))}
            aria-label={item.completed ? `Reabrir tarefa ${item.title}` : `Concluir tarefa ${item.title}`}
            aria-pressed={item.completed}
            title={item.completed ? 'Reabrir tarefa' : 'Concluir tarefa'}
          >
            {item.completed && <Check size={14} weight="bold" aria-hidden="true" />}
          </button>
        </div>
      ) : (
        <div className="diary-calendar-history-actions">
          <button
            type="button"
            className="entry-action-edit"
            onClick={() => (item.type === 'session'
              ? onEditSession?.(sessions.find((session) => session.id === item.sessionId))
              : openInlineNoteEdit(entries.find((entry) => entry.id === item.entryId)))}
            aria-label={`Editar ${item.title}`}
            title="Editar"
          >
            <PencilSimple size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="entry-action-delete"
            onClick={() => (item.type === 'note'
              ? onDeleteNote?.(entries.find((entry) => entry.id === item.entryId))
              : onDeleteSession?.(sessions.find((session) => session.id === item.sessionId)))}
            aria-label={`Excluir ${item.title}`}
            title="Excluir"
          >
            <Trash size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  );
  const selectedDayEvents = selected
    ? calendarEvents.filter((item) => localDayKey(item.timestamp) === selected)
    : [];
  const visibleSelectedDayEvents = historyFilter === 'todos'
    ? selectedDayEvents
    : selectedDayEvents.filter((item) => (
      historyFilter === 'sessoes' ? item.type === 'session'
        : historyFilter === 'notas' ? item.type === 'note'
          : item.type === 'task'
    ));
  const normalizedHistoryQuery = historyQuery.trim().toLocaleLowerCase('pt-BR');
  const searchedSelectedDayEvents = normalizedHistoryQuery
    ? visibleSelectedDayEvents.filter((item) => [
      item.type,
      item.title,
      item.detail,
      item.focusName,
      item.category,
      item.note,
    ].some((value) => String(value || '').toLocaleLowerCase('pt-BR').includes(normalizedHistoryQuery)))
    : visibleSelectedDayEvents;
  const historyFilters = [
    ['todos', 'todos'],
    ['sessoes', 'sessões'],
    ['notas', 'notas'],
    ['tarefas', 'tarefas'],
  ];
  const taskDetailsItem = (Array.isArray(planItems) ? planItems : [])
    .find((item) => item.id === taskDetailsId) || null;
  const editingMarkdownTask = (Array.isArray(planItems) ? planItems : [])
    .find((item) => item.id === editingMarkdownTaskId) || null;
  const closeMarkdownEditor = React.useCallback(() => {
    window.sessionStorage.removeItem('nexo-markdown-editor-task');
    setEditingMarkdownTaskId(null);
  }, []);
  React.useEffect(() => {
    onMarkdownEditorChange?.(Boolean(editingMarkdownTaskId));
  }, [editingMarkdownTaskId, onMarkdownEditorChange]);
  React.useEffect(() => {
    if (!editingMarkdownTaskId) {
      const storedId = window.sessionStorage.getItem('nexo-markdown-editor-task');
      if (storedId) setEditingMarkdownTaskId(storedId);
      return;
    }
    window.sessionStorage.setItem('nexo-markdown-editor-task', editingMarkdownTaskId);
  }, [editingMarkdownTaskId]);
  React.useEffect(() => {
    if (markdownEditorBackRequest) closeMarkdownEditor();
  }, [markdownEditorBackRequest, closeMarkdownEditor]);
  const setInlineTaskDuration = (minutes) => {
    const now = new Date();
    const start = inlineCreateStartTime
      ? (() => {
        const [hours, mins] = inlineCreateStartTime.split(':').map(Number);
        const value = new Date(now);
        value.setHours(hours, mins, 0, 0);
        return value;
      })()
      : now;
    const end = new Date(start.getTime() + minutes * 60 * 1000);
    const formatTime = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    setInlineCreateStartTime(formatTime(start));
    setInlineCreateEndTime(formatTime(end));
    setSelectedTaskDuration(minutes);
  };
  const renderDurationChips = () => (
    <div className="diary-calendar-duration-chips diary-calendar-history-filters" aria-label="Duração rápida">
      {[15, 25, 45, 60].map((minutes) => (
        <button
          key={minutes}
          type="button"
          className={selectedTaskDuration === minutes ? 'is-active' : ''}
          aria-pressed={selectedTaskDuration === minutes}
          onClick={() => setInlineTaskDuration(minutes)}
        >
          {minutes} min
        </button>
      ))}
    </div>
  );
  const renderInlineCreate = () => {
    if (!inlineCreateOpen || !selected) return null;
    return (
      <form className="diary-calendar-inline-create" onSubmit={saveInlineRecord}>
        <div className="diary-calendar-inline-create-heading">
          <strong>{editingNoteId || editingTaskId ? 'editar registro' : 'novo registro'}</strong>
          <span>{new Date(`${selected}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</span>
        </div>
        <div className="diary-calendar-inline-create-fields">
          <div className="diary-calendar-inline-tools diary-calendar-history-filters" aria-label="Tipo do novo registro">
            <button
              type="button"
              className={inlineCreateType === 'nota' ? 'is-active' : ''}
              onClick={() => selectInlineCreateType('nota')}
            >
              nota <ChatTeardrop size={12} weight="fill" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`is-task${inlineCreateType === 'tarefa' ? ' is-active' : ''}`}
              onClick={() => selectInlineCreateType('tarefa')}
            >
              tarefa <CheckSquare size={12} weight="fill" aria-hidden="true" />
            </button>
          </div>
          <input
            ref={inlineNoteInputRef}
            className="diary-calendar-inline-record-value"
            aria-label="Conteúdo do novo registro"
            placeholder={editingNoteId || editingTaskId
              ? 'edite o registro...'
              : inlineCreateType === 'tarefa' ? 'nome da tarefa...' : 'digite uma nota...'}
            value={inlineCreateText}
            onChange={(event) => setInlineCreateText(event.target.value)}
          />
          <div className="diary-calendar-inline-time-fields">
            <label>
              início
              <input
                type="time"
                aria-label="Tempo de início"
                value={inlineCreateStartTime}
                onChange={(event) => {
                  setInlineCreateStartTime(event.target.value);
                  setSelectedTaskDuration(null);
                }}
              />
            </label>
            <label>
              conclusão
              <input
                type="time"
                aria-label="Tempo de conclusão"
                value={inlineCreateEndTime}
                onChange={(event) => {
                  setInlineCreateEndTime(event.target.value);
                  setSelectedTaskDuration(null);
                }}
              />
            </label>
          </div>
          {inlineCreateType === 'tarefa' && renderDurationChips()}
          <div className="diary-calendar-inline-create-actions">
            <button type="button" className="is-secondary" onClick={discardInlineCreate}>descartar</button>
            <button type="submit" disabled={!inlineCreateText.trim()}>salvar</button>
          </div>
        </div>
      </form>
    );
  };
  const renderCalendarEventPreview = (day) => {
    const events = calendarEvents
      .filter((item) => localDayKey(item.timestamp) === day)
      .sort((a, b) => a.timestamp - b.timestamp);
    if (!events.length) return null;
    return (
      <span className="diary-calendar-day-events" aria-hidden="true">
        {events.slice(0, 2).map((item) => (
          <span key={item.id} className={`diary-calendar-day-event is-${item.type}`}>
            {item.title || (item.type === 'session' ? 'foco' : item.type === 'task' ? 'tarefa' : 'nota')}
          </span>
        ))}
        {events.length > 2 && <span className="diary-calendar-day-event-more">+{events.length - 2}</span>}
      </span>
    );
  };

  if (editingMarkdownTask) {
    const taskMeta = [
      { label: editingMarkdownTask.completed ? 'concluída' : 'pendente', variant: editingMarkdownTask.completed ? 'purple' : 'orange' },
      {
        label: priorityLabel(editingMarkdownTask.priority).toLocaleLowerCase('pt-BR'),
        variant: { alta: 'red', media: 'yellow', baixa: 'green' }[editingMarkdownTask.priority] || 'yellow',
      },
      ...(editingMarkdownTask.targetMinutes ? [{ label: `${editingMarkdownTask.targetMinutes} min`, variant: 'zinc' }] : []),
      ...(editingMarkdownTask.date ? [{ label: formatTaskDate(editingMarkdownTask.date), variant: 'zinc', kind: 'date' }] : []),
      ...(editingMarkdownTask.repeat ? [{ label: `↺ ${repeatLabel(editingMarkdownTask.repeat)}`, variant: 'blue' }] : []),
      ...((editingMarkdownTask.tags || []).map((tag) => ({ label: `#${tag}`, variant: 'zinc', kind: 'tag' }))),
    ];
    return (
      <MarkdownEditor
        taskTitle={editingMarkdownTask.title}
        taskMeta={taskMeta}
        initialNotes={editingMarkdownTask.notes || ''}
        initialHeaderColor={editingMarkdownTask.headerColor}
        initialTitleIcon={editingMarkdownTask.titleIcon}
        taskCompleted={Boolean(editingMarkdownTask.completed)}
        onToggleCompleted={() => setPlanItems((current) => toggleCompleted(current, editingMarkdownTask.id))}
        onBack={closeMarkdownEditor}
        onSave={({ title, blocks, headerColor, titleIcon }) => {
          const next = createPlanItem({
            ...editingMarkdownTask,
            title,
            notes: blocksToMarkdown(blocks),
            headerColor,
            titleIcon,
          });
          setPlanItems((current) => current.map((item) => item.id === next.id ? next : item));
        }}
      />
    );
  }

  return (
    <section ref={sectionRef} className={`diary-calendar${searchActive ? ' is-searching' : ''}`} aria-label="Calendário">
      <div className="diary-calendar-header">
        {calendarView === 'year' ? (
            <div className={`diary-calendar-year-stepper${navigationHidden ? ' is-navigation-hidden' : ''}`} aria-label="Selecionar ano">
              <button
                type="button"
                className="diary-calendar-navigation-toggle"
                aria-label={navigationHidden ? 'Mostrar controles do calendário' : 'Ocultar controles do calendário'}
                aria-pressed={navigationHidden}
                onClick={onToggleNavigation}
              >
                <Gear size={14} weight="fill" aria-hidden="true" />
              </button>
              {!navigationHidden && (
                <>
              <button type="button" aria-label="Ano anterior" onClick={() => changeYear(-1)}>‹</button>
              <strong>{year}</strong>
              <button type="button" aria-label="Próximo ano" onClick={() => changeYear(1)}>›</button>
              <button
                type="button"
                className="diary-calendar-year-today"
                aria-label="Ir para hoje"
                title="Ir para hoje"
                onClick={goToToday}
              >
                <CalendarBlank size={15} weight="bold" aria-hidden="true" />
              </button>
                </>
              )}
              {navigationHidden && <strong>{year}</strong>}
            </div>
        ) : (
          <DateStepper
            value={selected || todayKey}
            step={calendarView === 'day' ? 'day' : calendarView === 'week' ? 'week' : 'month'}
            showToday
            navigationHidden={navigationHidden}
            leadingAction={(
              <button
                type="button"
                className="diary-calendar-navigation-toggle"
                aria-label={navigationHidden ? 'Mostrar controles do calendário' : 'Ocultar controles do calendário'}
                aria-pressed={navigationHidden}
                onClick={onToggleNavigation}
              >
                <Gear size={14} weight="fill" aria-hidden="true" />
              </button>
            )}
            onChange={changeDate}
          />
        )}
      </div>
      {searchField}
      {calendarView === 'year' && (
        <>
          <div className="diary-calendar-integration">
            <div className="diary-calendar-integration-icon"><Play size={14} weight="fill" /></div>
            <div><strong>integrado com a tab foco</strong><span>sessões concluídas aparecem automaticamente no calendário</span></div>
          </div>
          <div className="diary-calendar-legend" aria-label="Legenda do calendário">
            <span><b className="is-today">{Number(todayKey.slice(-2))}</b> hoje</span>
            <span><i className="is-session" /> sessão · foco</span>
            <span><i className="is-note" /> nota</span>
            <span><i className="is-task" /> tarefa</span>
          </div>
        </>
      )}
      {searchActive && (
        <section className="diary-workspace-search-results" aria-label="Resultados da busca">
          {searchResultFilters}
          <ul className="diary-calendar-history diary-workspace-search-result-list">
            {searchResults.length ? searchResults.map(renderEventCard) : (
              <li className="diary-workspace-search-empty">nenhum resultado encontrado.</li>
            )}
          </ul>
        </section>
      )}
      {calendarView === 'year' && (
        <div className="diary-calendar-year-grid" aria-label={`Calendário anual de ${year}`}>
          {yearCalendar.map(({ month: monthIndex, days: monthDateKeys, offset: monthOffset }) => {
            const paddedDays = [...Array.from({ length: monthOffset }, () => null), ...monthDateKeys];
            const monthRows = Array.from(
              { length: Math.ceil(paddedDays.length / 7) },
              (_, rowIndex) => paddedDays.slice(rowIndex * 7, rowIndex * 7 + 7),
            );
            return (
            <section className={`diary-calendar-year-month${monthIndex === index ? ' is-current' : ''}`} key={monthIndex} aria-labelledby={`diary-month-${year}-${monthIndex}`}>
              <button
                type="button"
                className="diary-calendar-year-month-title"
                id={`diary-month-${year}-${monthIndex}`}
                onClick={() => openMonth(monthIndex)}
              >
                {monthLabel(new Date(year, monthIndex, 1, 12))}
              </button>
              <div className="diary-calendar-mini-grid">
                {weekdayNames.map((label, weekdayIndex) => (
                  <span
                    className={weekdayIndex === 5 || weekdayIndex === 6 ? 'is-weekend' : ''}
                    key={`${monthIndex}-${label}-${weekdayIndex}`}
                  >
                    {label}
                  </span>
                ))}
                {monthRows.map((row, rowIndex) => (
                  <div className="diary-calendar-mini-week" key={`year-week-${monthIndex}-${rowIndex}`}>
                    {row.map((day, dayIndex) => (day ? (
                      <button
                        key={day}
                        type="button"
                        className={`diary-calendar-mini-day${[0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? ' is-weekend' : ''}${selected === day ? ' is-selected' : ''}${todayKey === day ? ' is-today' : ''}${eventTypes.has(day) ? ' has-activity' : ''}`}
                        aria-label={new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}
                        aria-pressed={selected === day}
                        onClick={() => {
                          if (calendarView === 'week') {
                            setSelected(day);
                            setInlineCreateOpen((current) => (selected === day ? !current : true));
                          } else if (selected === day) setInlineCreateOpen((current) => !current);
                          else {
                            setSelected(day);
                            setInlineCreateOpen(false);
                          }
                        }}
                      >
                        <strong className="diary-calendar-year-day-number">{Number(day.slice(-2))}</strong>
                        <span className="diary-calendar-mini-events" aria-hidden="true">
                          {eventTypes.get(day)?.has('session') && <i className="is-session" />}
                          {eventTypes.get(day)?.has('note') && <i className="is-note" />}
                          {eventTypes.get(day)?.has('task') && (
                            <i className={`is-task${taskCompletionByDay.get(day)?.allCompleted ? ' is-complete' : ''}`} />
                          )}
                        </span>
                        {renderCalendarEventPreview(day)}
                      </button>
                    ) : <span key={`year-empty-${monthIndex}-${rowIndex}-${dayIndex}`} aria-hidden="true" />))}
                    {inlineCreateOpen && selected && row.includes(selected) && (
                      <form className="diary-calendar-inline-create" onSubmit={saveInlineRecord}>
                        <div className="diary-calendar-inline-create-heading">
                          <strong>{editingNoteId || editingTaskId ? 'editar registro' : 'novo registro'}</strong>
                          <span>{new Date(`${selected}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</span>
                        </div>
                        <div className="diary-calendar-inline-create-fields">
                          <div className="diary-calendar-inline-tools diary-calendar-history-filters" aria-label="Tipo do novo registro">
                            <button
                              type="button"
                              className={inlineCreateType === 'nota' ? 'is-active' : ''}
                              onClick={() => selectInlineCreateType('nota')}
                            >
                              nota <ChatTeardrop size={12} weight="fill" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className={`is-task${inlineCreateType === 'tarefa' ? ' is-active' : ''}`}
                              onClick={() => selectInlineCreateType('tarefa')}
                            >
                              tarefa <CheckSquare size={12} weight="fill" aria-hidden="true" />
                            </button>
                          </div>
                          <input
                            ref={inlineNoteInputRef}
                            className="diary-calendar-inline-record-value"
                            aria-label="Conteúdo do novo registro"
                            placeholder={editingNoteId || editingTaskId
                              ? 'edite o registro...'
                              : inlineCreateType === 'tarefa' ? 'nome da tarefa...' : 'digite uma nota...'}
                            value={inlineCreateText}
                            onChange={(event) => setInlineCreateText(event.target.value)}
                          />
                          <div className="diary-calendar-inline-time-fields">
                            <label>
                              início
                              <input
                                type="time"
                                aria-label="Tempo de início"
                                value={inlineCreateStartTime}
                                onChange={(event) => {
                                  setInlineCreateStartTime(event.target.value);
                                  setSelectedTaskDuration(null);
                                }}
                              />
                            </label>
                            <label>
                              conclusão
                              <input
                                type="time"
                                aria-label="Tempo de conclusão"
                                value={inlineCreateEndTime}
                                onChange={(event) => {
                                  setInlineCreateEndTime(event.target.value);
                                  setSelectedTaskDuration(null);
                                }}
                              />
                            </label>
                          </div>
                          {inlineCreateType === 'tarefa' && renderDurationChips()}
                          <div className="diary-calendar-inline-create-actions">
                            <button type="button" className="is-secondary" onClick={discardInlineCreate}>descartar</button>
                            <button type="submit" disabled={!inlineCreateText.trim()}>salvar</button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            </section>
            );
          })}
        </div>
      )}
      {(calendarView === 'week' || calendarView === 'month') && <div className={`diary-calendar-grid${calendarView === 'week' ? ' is-week-view' : ''}`} role="group" aria-label={`Dias da ${calendarView === 'week' ? 'semana' : 'mês'}`}>
        {calendarView === 'month' && weekdayNames.map((label, indexOfWeekday) => (
          <span className={`diary-calendar-weekday${indexOfWeekday === 5 || indexOfWeekday === 6 ? ' is-weekend' : ''}`} key={`${label}-${indexOfWeekday}`}>{label}</span>
        ))}
        {calendarView === 'week' && visibleDates.map((day) => (
          <span
            className={`diary-calendar-week-header${[0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? ' is-weekend' : ''}`}
            key={`week-header-${day}`}
          >
            {weekdayNames[(new Date(`${day}T12:00:00`).getDay() + 6) % 7]}
          </span>
        ))}
        {monthGridLeadingDates.map((day) => (
          <span className="diary-calendar-day is-adjacent-month" key={`leading-${day}`} aria-hidden="true">
            <span className="diary-calendar-week-day-content">
              <strong className="diary-calendar-week-day-number">{Number(day.slice(-2))}</strong>
            </span>
          </span>
        ))}
        {visibleDates.map((day, dayIndex) => (
          <React.Fragment key={day}>
            <button
              type="button"
              className={`diary-calendar-day${calendarView === 'week' ? ' is-week-day' : ''}${[0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? ' is-weekend' : ''}${selected === day ? ' is-selected' : ''}${todayKey === day ? ' is-today' : ''}${eventTypes.has(day) ? ' has-activity' : ''}${eventTypes.get(day)?.has('session') ? ' has-session' : ''}${eventTypes.get(day)?.has('note') ? ' has-note' : ''}${recordCount(day) > 0 ? ` is-level-${Math.min(4, recordCount(day))}` : ''}`}
              aria-pressed={selected === day}
              aria-label={new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', {
                day: 'numeric',
                month: 'long',
              })}
              onClick={() => {
                if (selected === day) setInlineCreateOpen((current) => !current);
                else {
                  setSelected(day);
                  setInlineCreateOpen(false);
                }
              }}
            >
              <span className="diary-calendar-week-day-content">
                <strong className="diary-calendar-week-day-number">{Number(day.slice(-2))}</strong>
                <span className="diary-calendar-week-day-dots" aria-hidden="true">
                  {eventTypes.get(day)?.has('session') && <span className="diary-calendar-week-day-dot is-session" />}
                  {eventTypes.get(day)?.has('note') && <span className="diary-calendar-week-day-dot is-note" />}
                  {eventTypes.get(day)?.has('task') && (
                    <span className={`diary-calendar-week-day-dot is-task${taskCompletionByDay.get(day)?.allCompleted ? ' is-complete' : ''}`} />
                  )}
                </span>
                {(calendarView === 'month' || calendarView === 'week') && renderCalendarEventPreview(day)}
              </span>
            </button>
            {calendarView === 'month'
              && inlineCreateOpen
              && dayIndex === selectedMonthRowEndIndex
              && renderInlineCreate()}
            {calendarView === 'week'
              && inlineCreateOpen
              && dayIndex === visibleDates.length - 1
              && renderInlineCreate()}
          </React.Fragment>
        ))}
        {monthGridTrailingDates.map((day) => (
          <span className="diary-calendar-day is-adjacent-month" key={`trailing-${day}`} aria-hidden="true">
            <span className="diary-calendar-week-day-content">
              <strong className="diary-calendar-week-day-number">{Number(day.slice(-2))}</strong>
            </span>
          </span>
        ))}
      </div>}
      {calendarView === 'day' && selected && (
        <>
          <DayView
            date={new Date(`${selected}T12:00:00`).toLocaleDateString('pt-BR', {
              weekday: 'long', day: 'numeric', month: 'long',
            })}
            blocks={timelineBlocks.map((block) => ({
              ...block,
              time: formatClock(block.ini),
              endTime: formatClock(block.fim),
            }))}
            onNewEvent={() => setInlineCreateOpen((current) => !current)}
            onUpdateBlock={updatePlan}
            onRemoveBlock={(event) => {
              if (event?.type === 'planned') {
                setPlanItems((current) => current.filter((item) => item.id !== event.planItemId));
              } else if (event?.type === 'note') {
                onDeleteNote?.(entries.find((entry) => entry.id === event.entryId));
              } else if (event?.type === 'focus') {
                onDeleteSession?.(sessions.find((session) => session.id === event.sessionId));
              }
            }}
            onEditNote={(id) => openInlineNoteEdit(entries.find((entry) => entry.id === id))}
            onEditTask={openInlineTaskEdit}
            onEditSession={(id) => onEditSession?.(sessions.find((session) => session.id === id))}
            newEventContent={inlineCreateOpen && !editingNoteId && !editingTaskId ? renderInlineCreate() : null}
            editingEventId={editingNoteId ? `note:${editingNoteId}` : editingTaskId ? `plan:${editingTaskId}` : null}
            editContent={inlineCreateOpen && (editingNoteId || editingTaskId) ? renderInlineCreate() : null}
          />
        </>
      )}
      {(calendarView === 'month' || calendarView === 'week') && selected && (
        <div className="diary-calendar-month-history">
          <button
            type="button"
            className="diary-calendar-history-toggle"
            aria-expanded={!historyCollapsed}
            aria-controls="diary-calendar-day-history-content"
            onClick={() => setHistoryCollapsed((current) => !current)}
          >
            <CaretDown
              size={12}
              weight="bold"
              className={historyCollapsed ? 'is-collapsed' : ''}
              aria-hidden="true"
            />
            <span>histórico do dia</span>
          </button>
          {!historyCollapsed && (
            <div id="diary-calendar-day-history-content">
              <div className="diary-calendar-history-filters" role="group" aria-label="Filtrar histórico do dia">
                {historyFilters.map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    className={historyFilter === value ? 'is-active' : ''}
                    aria-pressed={historyFilter === value}
                    onClick={() => setHistoryFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="diary-calendar-empty diary-calendar-empty-selected-date">
                <strong>
                  {new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(selectedDate)}
                  {`, ${selectedDate.getDate()}`}
                </strong>
              </p>
              {searchedSelectedDayEvents.length > 0 && (
                <ol>{searchedSelectedDayEvents.map(renderEventCard)}</ol>
              )}
              {!searchedSelectedDayEvents.length && (
                <p className="diary-calendar-empty diary-calendar-empty-selected-date-message">
                  nenhum registro neste mês.
                </p>
              )}
            </div>
          )}
        </div>
      )}
      {calendarView === 'list' && (
        <div className="diary-calendar-list">
          {dates.filter((day) => eventTypes.has(day)).map((day) => (
            <button type="button" key={day} onClick={() => changeDate(day)}>
              <strong>{new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</strong>
              <span>{timelineForDay(sessions, entries, day).length} registros</span>
            </button>
          ))}
          {!dates.some((day) => eventTypes.has(day)) && <p className="diary-calendar-empty">Nenhum registro neste mês.</p>}
        </div>
      )}
      {calendarView === 'roadmap' && (
        <div className="diary-calendar-records">
          <h4>histórico de registros</h4>
          <p>suas sessões, mensagens e tarefas em ordem cronológica.</p>
          <ol>{calendarEvents.map(renderEventCard)}</ol>
          {!calendarEvents.length && <p className="diary-calendar-empty">Nenhum registro salvo.</p>}
        </div>
      )}
      <TaskDetailsDrawer
        item={taskDetailsItem}
        sessions={sessions}
        priorityLabel={priorityLabel}
        formatDate={formatTaskDate}
        formatCreatedAt={formatTaskCreatedAt}
        formatDuration={formatTaskDuration}
        onClose={() => setTaskDetailsId(null)}
        onEdit={(item) => {
          setTaskDetailsId(null);
          setEditingMarkdownTaskId(item?.id || null);
        }}
      />
    </section>
  );
}