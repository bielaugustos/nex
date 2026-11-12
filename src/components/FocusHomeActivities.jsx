import React from 'react';
import { Gear, Plus } from '@phosphor-icons/react';
import { formatFocusHours, summarizeActivities } from '../lib/focusHome.js';

export default function FocusHomeActivities({ sessions = [], goals = [], activeGoal = '', onSelect, onNew, onManage }) {
  const activities = React.useMemo(() => summarizeActivities(sessions, goals), [sessions, goals]);

  return (
    <section className="focus-home-activities" aria-label="Minhas atividades">
      <div className="focus-home-section-head">
        <h2 className="focus-home-section-title">minhas atividades</h2>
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
      </div>
      <div className="focus-home-activity-grid">
        {activities.map((item) => (
          <button
            key={item.name}
            type="button"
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
              {item.badge && <em>{item.badge}</em>}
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
