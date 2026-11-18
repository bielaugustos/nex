import React from 'react';
import { PencilSimple, Trash } from '@phosphor-icons/react';
import {
  eventTypesByDay, formatClock, localDayKey, monthDays, timelineForAll, timelineForDay, yearMonths,
} from '../lib/diaryTimeline.js';
import { createPlanItem } from '../models/plan.js';
import { useStored } from '../hooks/useStored.js';
import DateStepper from './DateStepper.jsx';
import { FileText, Play, Star } from '@phosphor-icons/react';
import '../styles/diaryCalendar.css';

const weekdays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const weekdayNames = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export default function DiaryCalendar({
  sessions,
  entries,
  onEditNote,
  onEditSession,
  onDeleteNote,
  onDeleteSession,
  onSelectNote,
  goalColors = {},
  sectionRef,
  addEventRequest = 0,
  onCalendarViewChange,
}) {
  const [selected, setSelected] = React.useState(() => localDayKey(Date.now()));
  const [month, setMonth] = React.useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [calendarView, setCalendarView] = React.useState('month');
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const year = month.getFullYear();
  const index = month.getMonth();
  const todayKey = localDayKey(Date.now());
  const dates = monthDays(year, index);
  const offset = new Date(year, index, 1).getDay();
  const eventTypes = eventTypesByDay(sessions, entries);
  const recordCount = (day) => timelineForDay(sessions, entries, day).length;
  const roadmapEvents = timelineForAll(sessions, entries, goalColors);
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
      title: 'novo bloco', date: selected, startTime: formatClock(Math.min(startMinutes, 1435)),
      targetMinutes: 25, priority: 'media',
    });
    setPlanItems((previous) => [...(Array.isArray(previous) ? previous : []), item]);
  }, [selected, setPlanItems]);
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
  const selectedDate = new Date(`${selected}T12:00:00`);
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
    setCalendarView(view);
    onCalendarViewChange?.(view);
  };

  const changeYear = (amount) => {
    const next = new Date(year + amount, index, 1, 12);
    setMonth(next);
    setSelected(localDayKey(next));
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
        {item.type === 'session' ? <Play size={13} weight="fill" /> : <FileText size={13} weight="bold" />}
      </div>
      <div className="diary-calendar-history-copy">
        <strong>{item.type === 'session' ? `sessão de foco · ${new Date(item.timestamp).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}` : `nota · ${new Date(item.timestamp).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`}</strong>
        <span>{item.title}{item.detail ? ` · ${item.detail}` : ''}</span>
        {item.type === 'session' && Number.isInteger(Number(item.rating)) && Number(item.rating) >= 1 && Number(item.rating) <= 5 && (
          <span className="diary-calendar-history-rating" aria-label={`Avaliação: ${item.rating} de 5`}>
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} size={12} weight={index < Number(item.rating) ? 'fill' : 'regular'} aria-hidden="true" />
            ))}
            <b>{item.rating}/5</b>
          </span>
        )}
      </div>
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
    </li>
  );
  const monthRecords = roadmapEvents.filter((item) => {
    const date = new Date(item.timestamp);
    return date.getFullYear() === year && date.getMonth() === index;
  });
  const weekRecordDays = new Set(weekDates);
  const weekRecords = roadmapEvents.filter((item) => weekRecordDays.has(localDayKey(item.timestamp)));
  const monthSessionCount = monthRecords.filter((item) => item.type === 'session').length;
  const monthNoteCount = monthRecords.filter((item) => item.type === 'note').length;

  return (
    <section ref={sectionRef} className="diary-calendar" aria-label="Calendário">
      <div className="diary-calendar-header">
        <div>
          <h3>calendário</h3>
          <p>explore suas sessões e anotações por dia.</p>
        </div>
        {calendarView === 'year' ? (
          <div className="diary-calendar-year-stepper" aria-label="Selecionar ano">
            <button type="button" aria-label="Ano anterior" onClick={() => changeYear(-1)}>‹</button>
            <strong>{year}</strong>
            <button type="button" aria-label="Próximo ano" onClick={() => changeYear(1)}>›</button>
          </div>
        ) : <DateStepper value={selected} onChange={changeDate} />}
      </div>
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
      {calendarView === 'year' && (
        <div className="diary-calendar-year-grid" aria-label={`Calendário anual de ${year}`}>
          {yearCalendar.map(({ month: monthIndex, days: monthDateKeys, offset: monthOffset }) => (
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
                  <span key={`${monthIndex}-${label}-${weekdayIndex}`}>{label}</span>
                ))}
                {Array.from({ length: monthOffset }, (_, emptyIndex) => (
                  <span key={`year-empty-${monthIndex}-${emptyIndex}`} aria-hidden="true" />
                ))}
                {monthDateKeys.map((day) => (
                  <button
                    key={day}
                    type="button"
                    className={`diary-calendar-mini-day${[0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? ' is-weekend' : ''}${selected === day ? ' is-selected' : ''}${todayKey === day ? ' is-today' : ''}${eventTypes.has(day) ? ' has-activity' : ''}`}
                    aria-label={new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}
                    aria-pressed={selected === day}
                    onClick={() => {
                      changeDate(day);
                      changeCalendarView('month');
                    }}
                  >
                    {Number(day.slice(-2))}
                    <span className="diary-calendar-mini-events" aria-hidden="true">
                      {eventTypes.get(day)?.has('session') && <i className="is-session" />}
                      {eventTypes.get(day)?.has('note') && <i className="is-note" />}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
          <div className="diary-calendar-legend" aria-label="Legenda do calendário">
            <span><b className="is-today">{Number(todayKey.slice(-2))}</b> hoje</span>
            <span><i className="is-session" /> sessão · foco</span>
            <span><i className="is-note" /> nota</span>
          </div>
          <div className="diary-calendar-integration">
            <div className="diary-calendar-integration-icon"><Play size={14} weight="fill" /></div>
            <div><strong>integrado com a tab foco</strong><span>sessões concluídas aparecem automaticamente no calendário</span></div>
          </div>
        </div>
      )}
      {(calendarView === 'week' || calendarView === 'month') && <div className={`diary-calendar-grid${calendarView === 'week' ? ' is-week-view' : ''}`} role="group" aria-label={`Dias da ${calendarView === 'week' ? 'semana' : 'mês'}`}>
        {calendarView === 'month' && (
          <div className="diary-calendar-month-heading">
            <h4>{new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(month)}</h4>
            <p>{monthSessionCount || monthNoteCount ? `${monthSessionCount} ${monthSessionCount === 1 ? 'sessão' : 'sessões'} · ${monthNoteCount} ${monthNoteCount === 1 ? 'nota' : 'notas'}` : 'sem registros neste mês'}</p>
          </div>
        )}
        {calendarView === 'month' && weekdayNames.map((label, indexOfWeekday) => (
          <span className={`diary-calendar-weekday${indexOfWeekday === 0 || indexOfWeekday === 6 ? ' is-weekend' : ''}`} key={`${label}-${indexOfWeekday}`}>{label}</span>
        ))}
        {calendarView === 'week' && visibleDates.map((day) => (
          <span
            className={`diary-calendar-week-header${[0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? ' is-weekend' : ''}`}
            key={`week-header-${day}`}
          >
            {new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(new Date(`${day}T12:00:00`)).replace('.', '').slice(0, 3)}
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
              setSelected(day);
            }}
          >
            {calendarView === 'week' ? (
              <>
                <strong className="diary-calendar-week-day-number">{Number(day.slice(-2))}</strong>
                <span className="diary-calendar-week-day-dots" aria-hidden="true">
                  {eventTypes.get(day)?.size ? (
                    <>
                      {eventTypes.get(day)?.has('session') && <span className="diary-calendar-week-day-dot is-session" />}
                      {eventTypes.get(day)?.has('note') && <span className="diary-calendar-week-day-dot is-note" />}
                    </>
                  ) : <span className="diary-calendar-week-day-dot" />}
                </span>
              </>
            ) : (
              <>
                <strong className="diary-calendar-week-day-number">{Number(day.slice(-2))}</strong>
                <span className="diary-calendar-week-day-dots" aria-hidden="true">
                  {eventTypes.get(day)?.size ? (
                    <>
                      {eventTypes.get(day)?.has('session') && <span className="diary-calendar-week-day-dot is-session" />}
                      {eventTypes.get(day)?.has('note') && <span className="diary-calendar-week-day-dot is-note" />}
                    </>
                  ) : <span className="diary-calendar-week-day-dot" />}
                </span>
              </>
            )}
          </button>
        ))}
      </div>}
      {calendarView === 'month' && monthRecords.length > 0 && (
        <div className="diary-calendar-month-history">
          <h4>histórico do mês</h4>
          <ol>{monthRecords.map(renderEventCard)}</ol>
        </div>
      )}
      {calendarView === 'week' && (
        <div className="diary-calendar-month-history">
          <h4>histórico da semana</h4>
          {weekRecords.length > 0 ? (
            <ol>{weekRecords.map(renderEventCard)}</ol>
          ) : (
            <p className="diary-calendar-empty">Nenhum registro nesta semana.</p>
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
          <p>suas sessões e anotações em ordem cronológica.</p>
          <ol>{roadmapEvents.map(renderEventCard)}</ol>
          {!roadmapEvents.length && <p className="diary-calendar-empty">Nenhum registro salvo.</p>}
        </div>
      )}
    </section>
  );
}
