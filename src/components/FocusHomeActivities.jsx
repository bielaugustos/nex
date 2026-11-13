import React from 'react';
import { Gear, PushPin, Plus } from '@phosphor-icons/react';
import { useStored } from '../hooks/useStored';
import { formatFocusHours, summarizeActivities } from '../lib/focusHome.js';

const MAX_VISIBLE = 5;

export default function FocusHomeActivities({
  sessions = [], goals = [], activeGoal = '', selectionLocked = false, onSelect, onNew, onManage,
}) {
  const [pinned, setPinned] = useStored('focus-pinned-activities', []);
  const [showAll, setShowAll] = React.useState(false);
  const pinnedNames = Array.isArray(pinned) ? pinned : [];
  const allActivities = React.useMemo(() => summarizeActivities(sessions, goals), [sessions, goals]);
  const activities = React.useMemo(() => {
    const ordered = [
      ...allActivities.filter((item) => pinnedNames.includes(item.name)),
      ...allActivities.filter((item) => !pinnedNames.includes(item.name)),
    ];
    return showAll ? ordered : ordered.slice(0, MAX_VISIBLE);
  }, [allActivities, pinnedNames, showAll]);
  const togglePin = (name) => setPinned((current) => {
    const list = Array.isArray(current) ? current : [];
    return list.includes(name) ? list.filter((item) => item !== name) : [...list, name];
  });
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
          <button
            type="button"
            className={`focus-home-pin${pinnedNames.includes(item.name) ? ' is-pinned' : ''}`}
            aria-pressed={pinnedNames.includes(item.name)}
            aria-label={`${pinnedNames.includes(item.name) ? 'Desafixar' : 'Fixar'} ${item.name}`}
            title={pinnedNames.includes(item.name) ? 'Desafixar' : 'Fixar'}
            onClick={() => togglePin(item.name)}
          >
            <PushPin size={12} weight={pinnedNames.includes(item.name) ? 'fill' : 'regular'} aria-hidden="true" />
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
    </section>
  );
}
