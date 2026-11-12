import React from 'react';
import { CaretRight } from '@phosphor-icons/react';
import { sessionMinutes } from '../lib/analytics.js';
import { recentSessions } from '../lib/focusHome.js';
import { formatWhen } from '../models/session.js';

export default function FocusHomeRecent({ sessions = [], onOpen }) {
  const items = React.useMemo(() => recentSessions(sessions), [sessions]);
  if (items.length === 0) return null;

  return (
    <section className="focus-home-recent" aria-label="Últimas sessões">
      <h2 className="focus-home-section-title">últimas sessões</h2>
      <ul className="focus-home-recent-list">
        {items.map((session) => (
          <li key={session.id ?? session.timestamp}>
            <button type="button" className="focus-home-recent-item" onClick={() => onOpen?.(session.id)} disabled={!onOpen}>
              <span className="focus-home-recent-text">
                <strong>{String(session.title || session.category || 'sessão').toLocaleLowerCase('pt-BR')}</strong>
                <small>
                  {Math.max(1, Math.round(sessionMinutes(session)))} min · {formatWhen(session.timestamp).toLocaleLowerCase('pt-BR')}
                </small>
              </span>
              <CaretRight size={16} weight="bold" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
