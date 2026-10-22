import React from 'react';
import { productivityReport } from '../lib/productivityReport.js';
import '../styles/productivityReport.css';

const formatTime = (seconds) => (
  `${Math.floor(seconds / 3600)}h ${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}m`
);

export default function ProductivityReport({ sessions, categoryColors = {} }) {
  const [days, setDays] = React.useState(7);
  const [periodOpen, setPeriodOpen] = React.useState(false);
  const periodRef = React.useRef(null);
  const barsRef = React.useRef(null);
  const report = React.useMemo(() => productivityReport(sessions, days), [sessions, days]);
  const maxDay = Math.max(1, ...report.daily.map((day) => day.seconds));

  React.useEffect(() => {
    if (days > 7 && barsRef.current) barsRef.current.scrollLeft = barsRef.current.scrollWidth;
  }, [days, report]);

  React.useEffect(() => {
    const closePeriod = (event) => {
      if (!periodRef.current?.contains(event.target)) setPeriodOpen(false);
    };
    document.addEventListener('pointerdown', closePeriod);
    return () => document.removeEventListener('pointerdown', closePeriod);
  }, []);

  return (
    <section className="productivity-report" aria-label="Relatório de produtividade">
      <div className="productivity-report-head">
        <h3>RELATÓRIO DE PRODUTIVIDADE</h3>
        <div ref={periodRef} className={`productivity-period nexo-welcome-select${periodOpen ? ' is-open' : ''}`}>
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
      </div>
      <div className="productivity-metrics">
        <div><span>Tempo produtivo</span><strong>{formatTime(report.seconds)}</strong></div>
        <div><span>Sessões</span><strong>{report.count}</strong></div>
        <div><span>Média por sessão</span><strong>{formatTime(report.averageSeconds)}</strong></div>
        <div><span>Dias com foco</span><strong>{report.activeDays}/{days}</strong></div>
      </div>
      {report.count === 0 ? (
        <p className="productivity-empty">Registre sessões de foco para visualizar seus relatórios.</p>
      ) : (
        <>
          <h4>ATIVIDADE POR DIA</h4>
          <div
            ref={barsRef}
            className={`productivity-bars${days > 7 ? ' is-extended' : ''}`}
            role="img"
            aria-label={`Tempo produtivo por dia nos últimos ${days} dias`}
          >
            {report.daily.map((day) => (
              <div
                key={day.key}
                className="productivity-bar-column"
                title={`${day.label}: ${formatTime(day.seconds)}${Object.keys(day.categories).length ? ` · ${Object.keys(day.categories).join(', ')}` : ''}`}
              >
                <div
                  className={`productivity-bar-stack${day.seconds ? ' has-focus' : ''}`}
                  style={{ height: `${Math.max(day.seconds ? 5 : 2, (day.seconds / maxDay) * 86)}px` }}
                >
                  {Object.entries(day.categories).map(([name, seconds]) => (
                    <span
                      key={name}
                      title={`${name}: ${formatTime(seconds)}`}
                      style={{
                        height: `${day.seconds ? (seconds / day.seconds) * 100 : 0}%`,
                        backgroundColor: categoryColors[name] || 'var(--color-accent)',
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="productivity-bar-labels">
            <span>{report.daily[0].label}</span>
            <span>{report.daily[report.daily.length - 1].label}</span>
          </div>
          <h4>TEMPO POR OBJETIVO</h4>
          <div className="productivity-categories">
            {report.categories.map((category) => (
              <div key={category.name}>
                <div className="productivity-category-row">
                  <span>{category.name}</span>
                  <strong>{formatTime(category.seconds)}</strong>
                </div>
                <div className="productivity-track">
                  <span
                    style={{
                      width: `${report.seconds ? (category.seconds / report.seconds) * 100 : 0}%`,
                      backgroundColor: categoryColors[category.name] || 'var(--color-accent)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      <p className="productivity-note">Somente sessões registradas. Descansos não entram nestes totais.</p>
    </section>
  );
}
