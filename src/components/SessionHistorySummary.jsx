import React from 'react';
import '../styles/sessionHistorySummary.css';

function elapsedLabel(timestamp, now) {
  const seconds = Math.max(0, Math.floor((now - Number(timestamp)) / 1000));
  if (seconds < 60) return 'agora';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  return `há ${hours}h`;
}

export default function SessionHistorySummary({ sessions, goals }) {
  const [now, setNow] = React.useState(() => Date.now());
  const latestSession = [...(Array.isArray(sessions) ? sessions : [])]
    .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))[0];

  React.useEffect(() => {
    if (!latestSession) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, [latestSession?.id, latestSession?.timestamp]);

  if (!latestSession) return null;

  const goal = goals.find((item) => item.name === latestSession.category);
  const modeName = String(latestSession.focusName || 'foco');
  const categoryName = String(latestSession.category || 'sem objetivo');
  const modeColor = latestSession.focusColor || 'var(--color-text)';
  const goalColor = goal?.color || 'var(--color-text)';

  return (
    <p className="session-history-line" aria-label="Último foco registrado">
      <span className="session-history-label">foco registrado</span>
      <i aria-hidden="true">•</i>
      <span className="session-history-mode" style={{ color: modeColor }}>
        {modeName.toLocaleLowerCase('pt-BR')}
      </span>
      <i aria-hidden="true">•</i>
      <span className="session-history-goal" style={{ color: goalColor }}>
        {categoryName.toLocaleLowerCase('pt-BR')}
      </span>
      <span className="session-history-elapsed">{elapsedLabel(latestSession.timestamp, now)}</span>
    </p>
  );
}
