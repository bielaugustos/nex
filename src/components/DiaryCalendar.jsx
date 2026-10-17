import React from 'react';
import { PencilSimple, Trash } from '@phosphor-icons/react';
import { daysWithActivity, localDayKey, monthDays, timelineForDay } from '../lib/diaryTimeline.js';
import '../styles/diaryCalendar.css';

const weekdays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function DiaryCalendar({
  sessions,
  entries,
  onEditNote,
  onDeleteNote,
  sectionRef,
}) {
  const [selected, setSelected] = React.useState(() => localDayKey(Date.now()));
  const [month, setMonth] = React.useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const year = month.getFullYear();
  const index = month.getMonth();
  const dates = monthDays(year, index);
  const offset = new Date(year, index, 1).getDay();
  const active = daysWithActivity(sessions, entries);
  const events = timelineForDay(sessions, entries, selected);
  const changeMonth = (delta) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  };
  const readable = new Date(`${selected}T12:00:00`).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section ref={sectionRef} className="diary-calendar" aria-label="Calendário e linha do tempo">
      <div className="diary-calendar-header">
        <div>
          <h3>CALENDÁRIO</h3>
          <p>Explore suas sessões e anotações por dia.</p>
        </div>
        <div className="diary-calendar-nav">
          <button type="button" className="secondary" aria-label="Mês anterior" onClick={() => changeMonth(-1)}>‹</button>
          <strong>{month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
          <button type="button" className="secondary" aria-label="Próximo mês" onClick={() => changeMonth(1)}>›</button>
        </div>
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
            onClick={() => setSelected(day)}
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
                  {item.type === 'session' ? 'Foco' : 'Anotação'}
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
                      <span>Editar</span>
                    </button>
                    <button
                      className="entry-action-delete"
                      type="button"
                      onClick={() => onDeleteNote?.(entries.find((entry) => entry.id === item.entryId))}
                      aria-label={`Excluir ${item.title}`}
                      title="Excluir anotação"
                    >
                      <Trash size={17} aria-hidden="true" />
                      <span>Excluir</span>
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
