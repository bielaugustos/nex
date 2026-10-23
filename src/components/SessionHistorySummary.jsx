import React from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import '../styles/sessionHistorySummary.css';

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
  const [stackOrder, setStackOrder] = React.useState([]);
  const [dragOffset, setDragOffset] = React.useState(0);
  const dragRef = React.useRef(null);
  const recentSessions = [...sessions]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 3);
  const recentSessionById = new Map(recentSessions.map((session) => [session.id, session]));
  const orderedSessions = stackOrder.length
    ? stackOrder.map((id) => recentSessionById.get(id)).filter(Boolean)
    : recentSessions;

  React.useEffect(() => {
    setStackOrder((current) => {
      const recentIds = new Set(recentSessions.map((session) => session.id));
      const retained = current.filter((id) => recentIds.has(id));
      const added = recentSessions
        .map((session) => session.id)
        .filter((id) => !retained.includes(id));
      return [...retained, ...added];
    });
  }, [sessions]);

  const rotateTopCard = () => {
    setStackOrder((current) => (current.length > 1 ? [...current.slice(1), current[0]] : current));
  };

  const handlePointerDown = (event, index) => {
    if (index !== 0 || orderedSessions.length < 2) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX };
    setDragOffset(0);
  };

  const handlePointerMove = (event, index) => {
    if (index !== 0 || !dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    setDragOffset(event.clientX - dragRef.current.startX);
  };

  const handlePointerEnd = (event, index) => {
    if (index !== 0 || !dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    const shouldRotate = Math.abs(dragOffset) > 48;
    dragRef.current = null;
    setDragOffset(0);
    if (shouldRotate) rotateTopCard();
  };

  const handleCardKeyDown = (event, index) => {
    if (index !== 0 || orderedSessions.length < 2) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      rotateTopCard();
    }
  };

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
              {orderedSessions.map((session, index) => (
                <div
                  className={`session-history-item${index === 0 && dragOffset ? ' is-dragging' : ''}`}
                  key={session.id}
                  role="button"
                  tabIndex={index === 0 ? 0 : -1}
                  aria-label={index === 0 ? 'Arraste para trocar a sessão do histórico' : undefined}
                  style={index === 0 ? { '--session-drag-x': `${dragOffset}px` } : undefined}
                  onKeyDown={(event) => handleCardKeyDown(event, index)}
                  onPointerDown={(event) => handlePointerDown(event, index)}
                  onPointerMove={(event) => handlePointerMove(event, index)}
                  onPointerUp={(event) => handlePointerEnd(event, index)}
                  onPointerCancel={(event) => handlePointerEnd(event, index)}
                >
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
