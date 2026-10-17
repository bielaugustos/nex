import React from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react';

function formatSessionDate(timestamp) {
  const date = new Date(timestamp);
  const pad = (value) => String(value).padStart(2, '0');

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${String(date.getFullYear()).slice(-2)} • ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatDuration(session) {
  if (session.actualSeconds == null) return `${session.minutes} min`;
  const seconds = Math.max(0, Math.round(Number(session.actualSeconds)));
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

export default function SessionHistorySummary({ sessions, goals }) {
  const [isHidden, setIsHidden] = React.useState(false);
  const recentSessions = [...sessions]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 3);

  return (
    <section className="session-history-section" aria-label="Histórico recente de sessões">
      <div className="session-history-section-head">
        <h3>HISTÓRICO RECENTE</h3>
        <div className="session-history-actions">
          <button
            type="button"
            className="session-history-toggle"
            onClick={() => setIsHidden((hidden) => !hidden)}
            aria-label={isHidden ? 'Mostrar histórico recente' : 'Ocultar histórico recente'}
            title={isHidden ? 'Mostrar histórico' : 'Ocultar histórico'}
          >
            {isHidden ? <Eye size={15} /> : <EyeSlash size={15} />}
          </button>
        </div>
      </div>
      <div className="session-history-summary">
        <div className={`session-history-content${isHidden ? ' is-fully-hidden' : ''}`}>
          {recentSessions.length === 0 ? (
            <p className="session-history-empty">Suas sessões concluídas aparecerão aqui.</p>
          ) : (
            <div className="session-history-list">
              {recentSessions.map((session) => (
                <div className="session-history-item" key={session.id}>
                  <div className="session-history-copy">
                    <strong>{session.title}</strong>
                    <span
                      className="session-history-meta"
                      style={{ '--session-goal-color': goals.find((goal) => goal.name === session.category)?.color || 'var(--color-accent)' }}
                    >
                      {session.category} <i aria-hidden="true">•</i> {formatSessionDate(session.timestamp)}
                    </span>
                  </div>
                  <b>{formatDuration(session)}</b>
                </div>
              ))}
            </div>
          )}
          <div className={`session-history-glass${isHidden ? ' is-visible' : ''}`} aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
