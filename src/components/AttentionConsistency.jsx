import React from 'react';
import { attentionConsistency } from '../lib/attentionConsistency.js';
import '../styles/attentionConsistency.css';

export default function AttentionConsistency({ sessions }) {
  const [days, setDays] = React.useState(7);
  const [expanded, setExpanded] = React.useState(false);
  const [periodOpen, setPeriodOpen] = React.useState(false);
  const periodRef = React.useRef(null);
  const data = React.useMemo(() => attentionConsistency(sessions, days), [sessions, days]);

  React.useEffect(() => {
    const closePeriod = (event) => {
      if (!periodRef.current?.contains(event.target)) setPeriodOpen(false);
    };
    document.addEventListener('pointerdown', closePeriod);
    return () => document.removeEventListener('pointerdown', closePeriod);
  }, []);

  return (
    <section className="attention-consistency" aria-label="Indicadores de atenção e consistência">
      <header className="attention-consistency-head">
        <div>
          <h3>ATENÇÃO E CONSISTÊNCIA</h3>
          <p>Frequência de foco e avaliações voluntárias</p>
        </div>
        <div ref={periodRef} className={`attention-consistency-period nexo-welcome-select${periodOpen ? ' is-open' : ''}`}>
          <span className="sr-only">Período</span>
          <button
            type="button"
            className="nexo-welcome-select-trigger"
            aria-haspopup="listbox"
            aria-expanded={periodOpen}
            aria-label="Período"
            onClick={() => setPeriodOpen((open) => !open)}
          >
            {days} dias
          </button>
          <div
            className={`nexo-welcome-select-menu${periodOpen ? ' is-visible' : ''}`}
            role="listbox"
            aria-label="Período"
            aria-hidden={!periodOpen}
          >
            {[7, 30, 90].map((value) => (
              <button
                key={value}
                type="button"
                role="option"
                aria-selected={days === value}
                className={days === value ? 'is-selected' : ''}
                onClick={() => {
                  setDays(value);
                  setPeriodOpen(false);
                }}
              >
                {value} dias
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="attention-consistency-metrics">
        <div><span>Dias com foco</span><strong>{data.activeDays}/{days}</strong></div>
        <div><span>Consistência</span><strong>{data.consistencyPercent}%</strong></div>
        <div><span>Atenção média</span><strong>{data.averageRating === null ? '—' : `${data.averageRating.toFixed(1)}/5`}</strong></div>
        <div><span>Sessões avaliadas</span><strong>{data.ratedSessions}/{data.sessionCount}</strong></div>
      </div>
      <div
        className="attention-consistency-track"
        role="img"
        aria-label={`${data.consistencyPercent}% dos dias com sessões de foco`}
      >
        <span style={{ width: `${data.consistencyPercent}%` }} />
      </div>
      <button
        className="attention-consistency-toggle"
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? 'Ocultar detalhes' : 'Ver detalhes de consistência'}
      </button>
      {expanded && (
        <div className="attention-consistency-details">
          <p>Sequência atual no período: <strong>{data.currentStreak} dias</strong></p>
          <p>Maior sequência no período: <strong>{data.longestStreak} dias</strong></p>
          <div className="attention-consistency-days" aria-label="Dias com sessões de foco">
            {data.daily.map((day) => (
              <span key={day.date} className={day.count ? 'has-focus' : ''} title={`${day.date}: ${day.count} sessões`} />
            ))}
          </div>
        </div>
      )}
      <p className="attention-consistency-note">
        Notas são opcionais e representam apenas sua percepção. Descansos não entram nos cálculos.
      </p>
    </section>
  );
}
