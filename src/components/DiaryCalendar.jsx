import React from 'react';
import { PencilSimple, Trash } from '@phosphor-icons/react';
import {
  daysWithActivity, formatClock, localDayKey, monthDays, timelineForAll, timelineForDay,
} from '../lib/diaryTimeline.js';
import { createPlanItem } from '../models/plan.js';
import { useStored } from '../hooks/useStored.js';
import DateStepper from './DateStepper.jsx';
import '../styles/diaryCalendar.css';

const weekdays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function DiaryCalendar({
  sessions,
  entries,
  onEditNote,
  onDeleteNote,
  onDeleteSession,
  onSelectNote,
  goalColors = {},
  sectionRef,
  addEventRequest = 0,
}) {
  const [selected, setSelected] = React.useState(() => localDayKey(Date.now()));
  const [month, setMonth] = React.useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [calendarView, setCalendarView] = React.useState('month');
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [showFloatingDateNav, setShowFloatingDateNav] = React.useState(false);
  const lastScrollY = React.useRef(0);
  const year = month.getFullYear();
  const index = month.getMonth();
  const dates = monthDays(year, index);
  const offset = new Date(year, index, 1).getDay();
  const active = daysWithActivity(sessions, entries);
  const events = timelineForDay(sessions, entries, selected, goalColors);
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
  const readable = new Date(`${selected}T12:00:00`).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const floatingMonthLabel = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${selected}T12:00:00`));
  const floatingDayLabel = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: 'numeric',
  }).format(new Date(`${selected}T12:00:00`));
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

  React.useEffect(() => {
    lastScrollY.current = window.scrollY;
    const updateFloatingDateNav = () => {
      const calendar = sectionRef?.current;
      if (!calendar) return;
      const calendarTop = calendar.getBoundingClientRect().top;
      const currentScrollY = window.scrollY;
      const scrollingDown = currentScrollY > lastScrollY.current;
      if (scrollingDown && calendarTop <= 70) setShowFloatingDateNav(true);
      if (!scrollingDown && calendarTop > 70) setShowFloatingDateNav(false);
      lastScrollY.current = currentScrollY;
    };
    const handleResize = () => {
      if (sectionRef?.current?.getBoundingClientRect().top > 70) setShowFloatingDateNav(false);
    };
    window.addEventListener('scroll', updateFloatingDateNav, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', updateFloatingDateNav);
      window.removeEventListener('resize', handleResize);
    };
  }, [sectionRef]);

  const returnToCalendar = () => {
    sectionRef?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section ref={sectionRef} className="diary-calendar" aria-label="Calendário">
      <div className="diary-calendar-header">
        <div>
          <h3>calendário</h3>
          <p>explore suas sessões e anotações por dia.</p>
        </div>
        <DateStepper value={selected} onChange={changeDate} />
      </div>
      {showFloatingDateNav && (
        <button
          type="button"
          className="diary-calendar-floating-date-nav"
          onClick={returnToCalendar}
          aria-label="Navegar para o calendário"
        >
          <span>{floatingMonthLabel}</span>
          <small>{floatingDayLabel}</small>
        </button>
      )}
      <div className="diary-calendar-view-toggle" role="group" aria-label="Visualização do calendário">
        {[
          ['list', 'lista'],
          ['week', 'semana'],
          ['month', 'mês'],
          ['roadmap', 'registros'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={calendarView === value ? 'is-active' : ''}
            aria-pressed={calendarView === value}
            onClick={() => setCalendarView(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {calendarView !== 'list' && calendarView !== 'roadmap' && <div className="diary-calendar-grid" role="group" aria-label={`Dias da ${calendarView === 'week' ? 'semana' : 'mês'}`}>
        {calendarView === 'month' && weekdays.map((label, indexOfWeekday) => (
          <span className={`diary-calendar-weekday${indexOfWeekday === 0 || indexOfWeekday === 6 ? ' is-weekend' : ''}`} key={`${label}-${indexOfWeekday}`}>{label}</span>
        ))}
        {Array.from({ length: visibleOffset }, (_, emptyIndex) => (
          <span key={`empty-${emptyIndex}`} aria-hidden="true" />
        ))}
        {visibleDates.map((day) => (
          <button
            key={day}
            type="button"
            className={`diary-calendar-day${[0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? ' is-weekend' : ''}${selected === day ? ' is-selected' : ''}${active.has(day) ? ' has-activity' : ''}`}
            aria-pressed={selected === day}
            aria-label={new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', {
              day: 'numeric',
              month: 'long',
            })}
            onClick={() => {
              setSelected(day);
            }}
          >
            {Number(day.slice(-2))}
          </button>
        ))}
      </div>}
      {calendarView === 'list' && (
        <div className="diary-calendar-list">
          {dates.filter((day) => active.has(day)).map((day) => (
            <button type="button" key={day} onClick={() => changeDate(day)}>
              <strong>{new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</strong>
              <span>{timelineForDay(sessions, entries, day).length} registros</span>
            </button>
          ))}
          {!dates.some((day) => active.has(day)) && <p className="diary-calendar-empty">Nenhum registro neste mês.</p>}
        </div>
      )}
      {calendarView === 'roadmap' && (
        <ol className="diary-calendar-roadmap">
          {roadmapEvents.map((item) => (
            <li key={item.id} className={`diary-calendar-event diary-calendar-event-${item.type}`}>
              <span className="diary-calendar-roadmap-date">
                {new Date(item.timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                <small>{item.startTime || new Date(item.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small>
              </span>
              <span className="diary-calendar-kind" style={{ color: item.color || '#FA7321' }}>
                <i className="diary-calendar-event-dot" style={{ backgroundColor: item.color || '#FA7321' }} aria-hidden="true" />
                {item.type === 'session' ? item.focusName : 'anotação'}
              </span>
              <strong>{item.title}</strong>
              {item.type === 'session' && Number(item.rating) > 0 && (
                <span className="diary-calendar-rating" aria-label={`Avaliação: ${item.rating} de 5 estrelas`}>
                  ★ {item.rating}/5
                </span>
              )}
              {item.detail && <p>{item.detail}</p>}
            </li>
          ))}
          {!roadmapEvents.length && <li className="diary-calendar-empty">Nenhum registro salvo.</li>}
        </ol>
      )}
      <div className="diary-calendar-timeline">
        <div className="diary-calendar-timeline-heading">
          <h4>{readable}</h4>
          <span>{events.length} {events.length === 1 ? 'registro' : 'registros'}</span>
        </div>
        {events.length === 0 ? (
          <p className="diary-calendar-empty">Nenhuma sessão ou anotação nesta data.</p>
        ) : (
          <ol>
            {events.map((item) => (
              <li key={item.id} className={`diary-calendar-event diary-calendar-event-${item.type}`}>
                <span className="diary-calendar-kind" style={{ color: item.color || '#FA7321' }}>
                  <i className="diary-calendar-event-dot" style={{ backgroundColor: item.color || '#FA7321' }} aria-hidden="true" />
                  {item.type === 'session' ? item.focusName : 'anotação'}
                </span>
                <strong>{item.title}</strong>
                {item.type === 'session' && Number(item.rating) > 0 && (
                  <span className="diary-calendar-rating" aria-label={`Avaliação: ${item.rating} de 5 estrelas`}>
                    ★ {item.rating}/5
                  </span>
                )}
                <time dateTime={new Date(item.timestamp).toISOString()}>{item.startTime || new Date(item.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>
                {item.detail && <p>{item.detail}</p>}
                {(item.type === 'note' || item.type === 'session') && (
                  <div className="entry-actions diary-calendar-entry-actions">
                    {item.type === 'note' && (
                      <button
                        className="entry-action-edit"
                        type="button"
                        onClick={() => onEditNote?.(entries.find((entry) => entry.id === item.entryId))}
                        aria-label={`Editar ${item.title}`}
                        title="Editar anotação"
                      >
                        <PencilSimple size={17} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      className="entry-action-delete"
                      type="button"
                      onClick={() => (item.type === 'note'
                        ? onDeleteNote?.(entries.find((entry) => entry.id === item.entryId))
                        : onDeleteSession?.(sessions.find((session) => session.id === item.sessionId)))}
                      aria-label={`Excluir ${item.type === 'note' ? 'anotação' : 'sessão'} ${item.title}`}
                      title={`Excluir ${item.type === 'note' ? 'anotação' : 'sessão'}`}
                    >
                      <Trash size={17} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
