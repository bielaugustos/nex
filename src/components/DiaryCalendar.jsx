import React from 'react';
import { CaretDown, Check, Info, PencilSimple, Trash } from '@phosphor-icons/react';
import {
  eventTypesByDay, formatClock, localDayKey, monthDays, timelineForAll, timelineForDay, yearMonths,
} from '../lib/diaryTimeline.js';
import { createPlanItem, toggleCompleted } from '../models/plan.js';
import { createDiaryEntry } from '../lib/diaryEntries.js';
import { useStored } from '../hooks/useStored.js';
import DateStepper from './DateStepper.jsx';
import TaskDetailsDrawer from './TaskDetailsDrawer.jsx';
import { FileText, Play, Star } from '@phosphor-icons/react';
import '../styles/diaryCalendar.css';

const weekdays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const weekdayNames = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const priorityLabel = (priority) => ({ alta: 'Alta', media: 'Média', baixa: 'Baixa' }[priority] || 'Média');
const formatTaskDate = (date) => date
  ? new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
  : 'sem data';
const formatTaskCreatedAt = (value) => value
  ? new Date(value).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'data desconhecida';
const formatTaskDuration = (seconds) => {
  const minutes = Math.max(0, Math.round(Number(seconds || 0) / 60));
  return minutes ? `${minutes} min` : '0 min';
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
  navigate,
  navigationHidden = false,
  calendarView: controlledCalendarView,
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
  const [historyFilter, setHistoryFilter] = React.useState('todos');
  const [historyCollapsed, setHistoryCollapsed] = React.useState(false);
  const [inlineCreateOpen, setInlineCreateOpen] = React.useState(false);
  const [inlineCreateType, setInlineCreateType] = React.useState('nota');
  const [inlineCreateText, setInlineCreateText] = React.useState('');
  const year = month.getFullYear();
  const index = month.getMonth();
  const todayKey = localDayKey(Date.now());
  const dates = monthDays(year, index);
  const offset = new Date(year, index, 1).getDay();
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
    return result;
  }, [sessions, entries, taskEvents]);
  const recordCount = (day) => timelineForDay(sessions, entries, day).length
    + taskEvents.filter((item) => item.date === day).length;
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
    const createdAt = new Date(`${selected}T12:00:00`).getTime();
    if (inlineCreateType === 'tarefa') {
      const item = createPlanItem({
        title: text,
        date: selected,
        targetMinutes: 25,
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
    setInlineCreateOpen(false);
  };
  const handledAddEventRequest = React.useRef(0);
  React.useEffect(() => {
    if (!addEventRequest || addEventRequest <= handledAddEventRequest.current) return;
    handledAddEventRequest.current = addEventRequest;
    const now = new Date();
    createBlock(now.getHours() * 60 + now.getMinutes());
  }, [addEventRequest, createBlock]);
  const changeDate = (value) => {
    if (!value) return;
    setSelected(value);
    const date = new Date(`${value}T12:00:00`);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };
  const selectedDate = new Date(`${selected || todayKey}T12:00:00`);
  const weekStart = new Date(selectedDate);
  weekStart.setDate(selectedDate.getDate() - selectedDate.getDay());
  const weekDates = Array.from({ length: 7 }, (_, dayIndex) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + dayIndex);
    return localDayKey(date.getTime());
  });
  const visibleDates = calendarView === 'week' ? weekDates : dates;
  const visibleOffset = calendarView === 'month' ? offset : 0;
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
          ? `sessão de foco · ${new Date(item.timestamp).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`
          : item.type === 'task'
            ? `tarefa · ${new Date(item.timestamp).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`
            : `nota · ${new Date(item.timestamp).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`}</strong>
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
              : onEditNote?.(entries.find((entry) => entry.id === item.entryId)))}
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
        : historyFilter === 'mensagens' ? item.type === 'note'
          : item.type === 'task'
    ));
  const historyFilters = [
    ['todos', 'todos'],
    ['sessoes', 'sessões'],
    ['mensagens', 'mensagens'],
    ['tarefas', 'tarefas'],
  ];
  const taskDetailsItem = (Array.isArray(planItems) ? planItems : [])
    .find((item) => item.id === taskDetailsId) || null;
  const renderInlineCreate = () => {
    if (!inlineCreateOpen || !selected) return null;
    return (
      <form className="diary-calendar-inline-create" onSubmit={saveInlineRecord}>
        <div className="diary-calendar-inline-create-heading">
          <strong>novo registro</strong>
          <span>{new Date(`${selected}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</span>
        </div>
        <div className="diary-calendar-inline-create-fields">
          <span className={`nexo-task-select-control diary-calendar-inline-select is-${inlineCreateType}`}>
            <select
              aria-label="Tipo do novo registro"
              value={inlineCreateType}
              onChange={(event) => setInlineCreateType(event.target.value)}
            >
              <option value="nota">nota</option>
              <option value="tarefa">tarefa</option>
            </select>
            <CaretDown className="nexo-task-select-icon" size={15} weight="bold" aria-hidden="true" />
          </span>
          <input
            aria-label="Conteúdo do novo registro"
            placeholder={inlineCreateType === 'tarefa' ? 'nome da tarefa...' : 'escreva o registro...'}
            value={inlineCreateText}
            onChange={(event) => setInlineCreateText(event.target.value)}
          />
          <button type="submit" disabled={!inlineCreateText.trim()}>salvar</button>
        </div>
      </form>
    );
  };

  return (
    <section ref={sectionRef} className="diary-calendar" aria-label="Calendário">
      <div className="diary-calendar-header">
        {!navigationHidden && (calendarView === 'year' ? (
          <div className="diary-calendar-year-stepper" aria-label="Selecionar ano">
            <button type="button" aria-label="Ano anterior" onClick={() => changeYear(-1)}>‹</button>
            <strong>{year}</strong>
            <button type="button" className="diary-calendar-year-today" onClick={goToToday}>hoje</button>
            <button type="button" aria-label="Próximo ano" onClick={() => changeYear(1)}>›</button>
          </div>
        ) : (
          <DateStepper value={selected || todayKey} onChange={changeDate} />
        ))}
      </div>
      {!navigationHidden && (
        <div className="diary-calendar-view-toggle" role="group" aria-label="Visualização do calendário">
          {[
            ['list', 'lista'],
            ['week', 'semana'],
            ['month', 'mês'],
            ['year', 'ano'],
            ['roadmap', 'registros'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={calendarView === value ? 'is-active' : ''}
              aria-pressed={calendarView === value}
              onClick={() => changeCalendarView(value)}
            >
              {label}
            </button>
          ))}
        </div>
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
                    className={weekdayIndex === 0 || weekdayIndex === 6 ? 'is-weekend' : ''}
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
                          if (selected === day) setInlineCreateOpen((current) => !current);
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
                      </button>
                    ) : <span key={`year-empty-${monthIndex}-${rowIndex}-${dayIndex}`} aria-hidden="true" />))}
                    {inlineCreateOpen && selected && row.includes(selected) && (
                      <form className="diary-calendar-inline-create" onSubmit={saveInlineRecord}>
                        <div className="diary-calendar-inline-create-heading">
                          <strong>novo registro</strong>
                          <span>{new Date(`${selected}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</span>
                        </div>
                        <div className="diary-calendar-inline-create-fields">
                          <span className={`nexo-task-select-control diary-calendar-inline-select is-${inlineCreateType}`}>
                            <select
                              aria-label="Tipo do novo registro"
                              value={inlineCreateType}
                              onChange={(event) => setInlineCreateType(event.target.value)}
                            >
                              <option value="nota">nota</option>
                              <option value="tarefa">tarefa</option>
                            </select>
                            <CaretDown className="nexo-task-select-icon" size={15} weight="bold" aria-hidden="true" />
                          </span>
                          <input
                            aria-label="Conteúdo do novo registro"
                            placeholder={inlineCreateType === 'tarefa' ? 'nome da tarefa...' : 'escreva o registro...'}
                            value={inlineCreateText}
                            onChange={(event) => setInlineCreateText(event.target.value)}
                          />
                          <button type="submit" disabled={!inlineCreateText.trim()}>salvar</button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            </section>
            );
          })}
          <div className="diary-calendar-legend" aria-label="Legenda do calendário">
            <span><b className="is-today">{Number(todayKey.slice(-2))}</b> hoje</span>
            <span><i className="is-session" /> sessão · foco</span>
            <span><i className="is-note" /> nota</span>
            <span><i className="is-task" /> tarefa</span>
          </div>
          <div className="diary-calendar-integration">
            <div className="diary-calendar-integration-icon"><Play size={14} weight="fill" /></div>
            <div><strong>integrado com a tab foco</strong><span>sessões concluídas aparecem automaticamente no calendário</span></div>
          </div>
        </div>
      )}
      {(calendarView === 'week' || calendarView === 'month') && <div className={`diary-calendar-grid${calendarView === 'week' ? ' is-week-view' : ''}`} role="group" aria-label={`Dias da ${calendarView === 'week' ? 'semana' : 'mês'}`}>
        {calendarView === 'month' && weekdayNames.map((label, indexOfWeekday) => (
          <span className={`diary-calendar-weekday${indexOfWeekday === 0 || indexOfWeekday === 6 ? ' is-weekend' : ''}`} key={`${label}-${indexOfWeekday}`}>{label}</span>
        ))}
        {calendarView === 'week' && visibleDates.map((day) => (
          <span
            className={`diary-calendar-week-header${[0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? ' is-weekend' : ''}`}
            key={`week-header-${day}`}
          >
            {weekdayNames[new Date(`${day}T12:00:00`).getDay()]}
          </span>
        ))}
        {Array.from({ length: visibleOffset }, (_, emptyIndex) => (
          <span key={`empty-${emptyIndex}`} aria-hidden="true" />
        ))}
        {visibleDates.map((day) => (
          <button
            key={day}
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
            </span>
          </button>
        ))}
      </div>}
      {calendarView === 'month' && renderInlineCreate()}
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
              {visibleSelectedDayEvents.length > 0 ? (
                <ol>{visibleSelectedDayEvents.map(renderEventCard)}</ol>
              ) : (
                <p className="diary-calendar-empty">Nenhum registro neste filtro.</p>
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
        onEdit={() => {
          setTaskDetailsId(null);
          navigate?.('Foco', { focusOrganizationView: 'today' });
        }}
      />
    </section>
  );
}