import React from 'react';
import { PencilSimple, Trash } from '@phosphor-icons/react';
import { daysWithActivity, localDayKey, monthDays, timelineForDay } from '../lib/diaryTimeline.js';
import { useStored } from '../hooks/useStored.js';
import DateStepper from './DateStepper.jsx';
import '../styles/diaryCalendar.css';

const weekdays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function VisualTimeline({
  events,
  entries,
  onSelectNote,
  timelineHours,
  timelineStartHour,
  timelineEndHour,
  timelineMinutes,
  timelineWidth,
  timelineRef,
  restoreKey,
  timelineScrollPosition,
  onTimelineScroll,
  currentMinutes,
  currentTimeTop,
  visibleTimelineMinutes,
  visibleTimelineTime,
  isToday,
  setDraggedTimelineMinutes,
  updateDraggedTimeline,
}) {
  const timelineGridRef = React.useRef(null);

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const grid = timelineGridRef.current;
      if (!grid) return;
      grid.scrollTop = timelineScrollPosition?.top ?? 0;
      grid.scrollLeft = timelineScrollPosition?.left ?? 0;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [restoreKey, timelineScrollPosition?.top, timelineScrollPosition?.left]);

  if (!events.length) return null;

  return (
    <section
      ref={timelineRef}
      tabIndex={-1}
      className="diary-calendar-visual-timeline"
      data-event-count={events.length}
      aria-label="Linha do tempo do dia"
    >
      <h5 style={{ marginLeft: '50px' }}>linha do tempo</h5>
      <div
        ref={timelineGridRef}
        className="diary-calendar-visual-timeline-grid"
        onScroll={(event) => {
          onTimelineScroll?.({
            top: event.currentTarget.scrollTop,
            left: event.currentTarget.scrollLeft,
          });
        }}
      >
        <div className="diary-calendar-visual-timeline-hours" aria-hidden="true">
          {timelineHours.map((hour) => (
            <span key={hour} style={{ top: `${((hour - timelineStartHour) / (timelineEndHour - timelineStartHour)) * 100}%` }}>
              {String(hour).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        <div
          className="diary-calendar-visual-timeline-track"
          style={{ width: `max(100%, ${timelineWidth}px)` }}
        >
          {timelineHours.map((hour) => (
            <span
              className="diary-calendar-visual-timeline-line"
              key={`line-${hour}`}
              style={{ top: `${((hour - timelineStartHour) / (timelineEndHour - timelineStartHour)) * 100}%` }}
              aria-hidden="true"
            />
          ))}
          {events.map(({ item, lane, top }) => (
            <article
              className={`diary-calendar-visual-event${item.type === 'session' ? ' is-session' : ''}`}
              key={`visual-${item.id}`}
              style={{ top, '--timeline-lane': lane }}
              onClick={() => {
                if (item.type === 'note') {
                  onSelectNote?.(entries.find((entry) => entry.id === item.entryId));
                }
              }}
              onKeyDown={(event) => {
                if (item.type !== 'note' || (event.key !== 'Enter' && event.key !== ' ')) return;
                event.preventDefault();
                onSelectNote?.(entries.find((entry) => entry.id === item.entryId));
              }}
              role={item.type === 'note' ? 'button' : undefined}
              tabIndex={item.type === 'note' ? 0 : undefined}
            >
              <span className="diary-calendar-visual-event-type">
                {item.type === 'session' ? 'foco' : 'anotação'}
              </span>
              <strong>{item.title}</strong>
              {item.detail && <p>{item.detail}</p>}
            </article>
          ))}
          {isToday && (
            <span
              className="diary-calendar-visual-now"
              style={{ top: currentTimeTop }}
              role="slider"
              tabIndex={0}
              aria-label="Mover horário atual"
              aria-valuemin={timelineStartHour * 60}
              aria-valuemax={timelineEndHour * 60}
              aria-valuenow={timelineStartHour * 60 + visibleTimelineMinutes}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                updateDraggedTimeline(event);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  updateDraggedTimeline(event);
                }
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }
              }}
              onPointerCancel={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                event.preventDefault();
                const delta = event.key === 'ArrowUp' ? -15 : 15;
                setDraggedTimelineMinutes((previous) => (
                  Math.max(0, Math.min(timelineMinutes, (previous ?? currentMinutes) + delta))
                ));
              }}
            >
              <b>{visibleTimelineTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</b>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

export default function DiaryCalendar({
  sessions,
  entries,
  onEditNote,
  onDeleteNote,
  onSelectNote,
  timelineRef,
  sectionRef,
}) {
  const [selected, setSelected] = React.useState(() => localDayKey(Date.now()));
  const [month, setMonth] = React.useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [draggedTimelineMinutes, setDraggedTimelineMinutes] = React.useState(null);
  const [timelineScrollPositions, setTimelineScrollPositions] = useStored('diary-timeline-scroll', {});
  const timelineScrollSaveRef = React.useRef(null);
  const year = month.getFullYear();
  const index = month.getMonth();
  const dates = monthDays(year, index);
  const offset = new Date(year, index, 1).getDay();
  const active = daysWithActivity(sessions, entries);
  const events = timelineForDay(sessions, entries, selected);
  const timelineStartHour = 6;
  const timelineEndHour = 22;
  const timelineHours = Array.from(
    { length: timelineEndHour - timelineStartHour + 1 },
    (_, hourIndex) => timelineStartHour + hourIndex,
  );
  const timelineMinutes = (timelineEndHour - timelineStartHour) * 60;
  const timelineEvents = [...events].reverse().map((item, lane) => {
    const date = new Date(item.timestamp);
    const minutes = (date.getHours() - timelineStartHour) * 60 + date.getMinutes();
    const offset = Math.max(0, Math.min(timelineMinutes, minutes));
    return {
      item,
      lane,
      top: `${(offset / timelineMinutes) * 100}%`,
    };
  });
  const timelineWidth = Math.max(560, timelineEvents.length * 220 + 24);
  const now = new Date();
  const isToday = selected === localDayKey(now);
  const currentMinutes = (now.getHours() - timelineStartHour) * 60 + now.getMinutes();
  const visibleTimelineMinutes = draggedTimelineMinutes ?? currentMinutes;
  const currentTimeTop = `${(Math.max(0, Math.min(timelineMinutes, visibleTimelineMinutes)) / timelineMinutes) * 100}%`;
  const visibleTimelineTime = new Date(2000, 0, 1, timelineStartHour, 0);
  visibleTimelineTime.setMinutes(visibleTimelineMinutes);
  const saveTimelineScroll = React.useCallback((position) => {
    window.clearTimeout(timelineScrollSaveRef.current);
    timelineScrollSaveRef.current = window.setTimeout(() => {
      setTimelineScrollPositions((previous) => {
        const current = previous[selected];
        if (current?.top === position.top && current?.left === position.left) return previous;
        return { ...previous, [selected]: position };
      });
    }, 120);
  }, [selected, setTimelineScrollPositions]);
  React.useEffect(() => () => {
    window.clearTimeout(timelineScrollSaveRef.current);
  }, []);
  const updateDraggedTimeline = (event) => {
    const track = event.currentTarget.parentElement;
    if (!track) return;
    const bounds = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    setDraggedTimelineMinutes(Math.round(ratio * timelineMinutes));
  };
  const changeDate = (value) => {
    if (!value) return;
    setSelected(value);
    setDraggedTimelineMinutes(null);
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
      <VisualTimeline
        events={timelineEvents}
        entries={entries}
        onSelectNote={onSelectNote}
        timelineHours={timelineHours}
        timelineStartHour={timelineStartHour}
        timelineEndHour={timelineEndHour}
        timelineMinutes={timelineMinutes}
        timelineWidth={timelineWidth}
        timelineRef={timelineRef}
        restoreKey={selected}
        timelineScrollPosition={timelineScrollPositions[selected]}
        onTimelineScroll={saveTimelineScroll}
        currentMinutes={currentMinutes}
        currentTimeTop={currentTimeTop}
        visibleTimelineMinutes={visibleTimelineMinutes}
        visibleTimelineTime={visibleTimelineTime}
        isToday={isToday}
        setDraggedTimelineMinutes={setDraggedTimelineMinutes}
        updateDraggedTimeline={updateDraggedTimeline}
      />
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
              setDraggedTimelineMinutes(null);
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
