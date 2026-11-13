import React from 'react';
import { PencilSimple, Trash } from '@phosphor-icons/react';
import { daysWithActivity, formatClock, localDayKey, monthDays, timelineBlocksForDay, timelineForDay } from '../lib/diaryTimeline.js';
import { createPlanItem } from '../models/plan.js';
import DiaryTimelineGrid from './DiaryTimelineGrid.jsx';
import { useStored } from '../hooks/useStored.js';
import DateStepper from './DateStepper.jsx';
import '../styles/diaryCalendar.css';

const weekdays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function DiaryCalendar({
  sessions,
  entries,
  onEditNote,
  onDeleteNote,
  onSelectNote,
  timelineRef,
  sectionRef,
  addEventRequest = 0,
}) {
  const [selected, setSelected] = React.useState(() => localDayKey(Date.now()));
  const [month, setMonth] = React.useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  const year = month.getFullYear();
  const index = month.getMonth();
  const dates = monthDays(year, index);
  const offset = new Date(year, index, 1).getDay();
  const active = daysWithActivity(sessions, entries);
  const events = timelineForDay(sessions, entries, selected);
  const isToday = selected === localDayKey(nowMs);
  const blocks = React.useMemo(
    () => timelineBlocksForDay({ sessions, entries, planItems: Array.isArray(planItems) ? planItems : [], day: selected, now: nowMs }),
    [sessions, entries, planItems, selected, nowMs],
  );
  // Relógio alinhado ao minuto, sem redesenhar a cada segundo.
  React.useEffect(() => {
    const delay = 60000 - (Date.now() % 60000) + 50;
    const timer = window.setTimeout(() => setNowMs(Date.now()), delay);
    return () => window.clearTimeout(timer);
  }, [nowMs]);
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

  return (
    <section ref={sectionRef} className="diary-calendar" aria-label="Calendário e linha do tempo">
      <section
        ref={timelineRef}
        tabIndex={-1}
        className="diary-calendar-visual-timeline"
        aria-label="Linha do tempo do dia"
      >
        <h5>linha do tempo</h5>
        <DiaryTimelineGrid
          blocks={blocks}
          day={selected}
          isToday={isToday}
          nowMs={nowMs}
          onCreate={createBlock}
          onUpdatePlan={updatePlan}
          onRemovePlan={(id) => updatePlan(id, { startTime: null })}
          onSelectNote={(entryId) => onSelectNote?.(entries.find((entry) => entry.id === entryId))}
        />
      </section>
      <div className="diary-calendar-header">
        <div>
          <h3>calendário</h3>
          <p>explore suas sessões e anotações por dia.</p>
        </div>
        <DateStepper value={selected} onChange={changeDate} />
      </div>
      <div className="diary-calendar-grid" role="group" aria-label="Dias do mês">
        {weekdays.map((label, indexOfWeekday) => (
          <span className="diary-calendar-weekday" key={`${label}-${indexOfWeekday}`}>{label}</span>
        ))}
        {Array.from({ length: offset }, (_, emptyIndex) => (
          <span key={`empty-${emptyIndex}`} aria-hidden="true" />
        ))}
        {dates.map((day) => (
          <button
            key={day}
            type="button"
            className={`diary-calendar-day${selected === day ? ' is-selected' : ''}${active.has(day) ? ' has-activity' : ''}`}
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
      </div>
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
              <li key={item.id}>
                <span className="diary-calendar-kind">
                  {item.type === 'session' ? 'Foco' : 'anotação'}
                </span>
                <strong>{item.title}</strong>
                <time dateTime={new Date(item.timestamp).toISOString()}>
                  {new Date(item.timestamp).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
                {item.detail && <p>{item.detail}</p>}
                {item.type === 'note' && (
                  <div className="entry-actions diary-calendar-entry-actions">
                    <button
                      className="entry-action-edit"
                      type="button"
                      onClick={() => onEditNote?.(entries.find((entry) => entry.id === item.entryId))}
                      aria-label={`Editar ${item.title}`}
                      title="Editar anotação"
                    >
                      <PencilSimple size={17} aria-hidden="true" />
                    </button>
                    <button
                      className="entry-action-delete"
                      type="button"
                      onClick={() => onDeleteNote?.(entries.find((entry) => entry.id === item.entryId))}
                      aria-label={`Excluir ${item.title}`}
                      title="Excluir anotação"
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
