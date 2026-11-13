import React from 'react';
import { Gear, Plus } from '@phosphor-icons/react';
import { formatFocusHours, summarizeActivities } from '../lib/focusHome.js';

export default function FocusHomeActivities({
  sessions = [], goals = [], activeGoal = '', selectionLocked = false, onSelect, onNew, onManage,
}) {
  const activities = React.useMemo(() => summarizeActivities(sessions, goals), [sessions, goals]);
  const lastSessionCategory = React.useMemo(() => sessions
    .filter((session) => session && Number.isFinite(Number(session.timestamp)) && session.category)
    .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))[0]?.category || '', [sessions]);

  return (
    <section className="focus-home-activities" aria-label="Minhas atividades">
      <div className="focus-home-section-head">
        {onManage && (
          <button
            type="button"
            className="focus-home-gear"
            onClick={onManage}
            aria-label="Ajustar objetivos"
            title="Ajustar objetivos"
          >
            <Gear size={16} aria-hidden="true" />
          </button>
        )}
        <h2 className="focus-home-section-title">minhas atividades</h2>
      </div>
      <div className="focus-home-activity-grid">
        {activities.map((item) => (
          <button
            key={item.name}
            type="button"
            disabled={selectionLocked}
            className={`focus-home-activity${item.name === activeGoal ? ' is-active' : ''}`}
            style={{ '--activity-color': item.color || '#ff7015' }}
            aria-pressed={item.name === activeGoal}
            onClick={() => onSelect?.(item.name)}
          >
            <span className="focus-home-activity-tab" aria-hidden="true" />
            <strong>{item.name.toLocaleLowerCase('pt-BR')}</strong>
            <small>{item.count} {item.count === 1 ? 'sessão' : 'sessões'}</small>
            <span className="focus-home-activity-foot">
              <small>{formatFocusHours(item.hours)}</small>
              {item.name === lastSessionCategory ? (
                <span
                  className="focus-home-activity-dot"
                  style={{ '--activity-color': item.color || '#ff7015' }}
                  aria-label="última sessão registrada"
                  title="última sessão registrada"
                />
              ) : item.badge === 'NOVO' ? <em>{item.badge}</em> : null}
            </span>
          </button>
        ))}
        <button type="button" className="focus-home-activity is-new" onClick={onNew}>
          <Plus size={16} weight="bold" aria-hidden="true" />
          <strong>nova atividade</strong>
        </button>
      </div>
    </section>
  );
}
