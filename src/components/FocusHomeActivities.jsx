import React from 'react';
import { Gear, Plus } from '@phosphor-icons/react';
import { sessionMinutes } from '../lib/analytics.js';
import { formatFocusHours, recentSessions, summarizeActivities } from '../lib/focusHome.js';

const MAX_VISIBLE = 5;

export default function FocusHomeActivities({
  sessions = [], goals = [], colors = {}, activeGoal = '', selectionLocked = false,
  onSelect, onNew, onManage, onViewAll,
}) {
  const [showAll, setShowAll] = React.useState(false);
  const allActivities = React.useMemo(() => summarizeActivities(sessions, goals), [sessions, goals]);
  const activities = React.useMemo(() => {
    return showAll ? allActivities : allActivities.slice(0, MAX_VISIBLE);
  }, [allActivities, showAll]);
  const lastSessionCategory = React.useMemo(() => sessions
    .filter((session) => session && Number.isFinite(Number(session.timestamp)) && session.category)
    .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))[0]?.category || '', [sessions]);
  const recent = React.useMemo(() => recentSessions(sessions, 2), [sessions]);
  const goalColors = React.useMemo(
    () => Object.fromEntries((Array.isArray(goals) ? goals : [])
      .filter((item) => item && typeof item.name === 'string')
      .map((item) => [item.name, item.color])),
    [goals],
  );
  const formatRecentDate = (timestamp) => new Date(Number(timestamp)).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).replace('.', '');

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
            <Gear size={16} weight="fill" aria-hidden="true" />
          </button>
        )}
        <h2 className="focus-home-section-title">minhas atividades</h2>
        {onViewAll && (
          <button type="button" className="focus-home-view-all" onClick={onViewAll}>
            ver todas em notas
          </button>
        )}
      </div>
      <div className="focus-home-activity-grid">
        {activities.map((item) => (
          <div key={item.name} className="focus-home-activity-wrap">
          <button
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
          </div>
        ))}
        <button type="button" className="focus-home-activity is-new" onClick={onNew}>
          <Plus size={16} weight="bold" aria-hidden="true" />
          <strong>nova atividade</strong>
        </button>
        {allActivities.length > MAX_VISIBLE && (
          <button type="button" className="focus-home-activity is-new" onClick={() => setShowAll((value) => !value)}>
            <strong>{showAll ? 'mostrar menos' : `ver todas (${allActivities.length})`}</strong>
          </button>
        )}
      </div>
      {recent.length > 0 && (
        <section className="focus-home-session-history" aria-label="Histórico recente">
          <div className="focus-home-session-history-head">
            <h3 className="focus-home-session-history-title">histórico recente</h3>
            {onViewAll && (
              <button type="button" className="focus-home-view-all" onClick={onViewAll}>
                ver todas em notas
              </button>
            )}
          </div>
          <ul className="focus-home-session-history-list">
            {recent.map((session, index) => {
              const focusName = String(session.focusName || session.category || 'foco');
              const categoryName = String(session.category || '');
              const color = session.focusColor || colors[focusName] || goalColors[categoryName] || '#ff7015';
              const timestamp = Number(session.timestamp);
              const duration = formatFocusHours(sessionMinutes(session) / 60);
              return (
                <li
                  key={session.id ?? `${timestamp}-${index}`}
                  className="focus-home-session-history-item"
                  style={{ '--recent-focus-color': color }}
                >
                  <span className="focus-home-session-history-dot" aria-hidden="true" />
                  <span className="focus-home-session-history-content">
                    <strong>{focusName.toLocaleLowerCase('pt-BR')}</strong>
                    <small>
                      {categoryName.toLocaleLowerCase('pt-BR')}
                      {categoryName && ' • '}
                      {duration}
                    </small>
                  </span>
                  <time dateTime={new Date(timestamp).toISOString()}>{formatRecentDate(timestamp)}</time>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </section>
  );
}
