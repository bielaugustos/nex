import React from 'react';
import { productivityReport } from '../lib/productivityReport.js';

const formatTime = (seconds) => (
  `${Math.floor(seconds / 3600)}h ${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}m`
);

export default function ProductivityReport({ sessions, categoryColors = {} }) {
  const [days, setDays] = React.useState(7);
  const report = React.useMemo(() => productivityReport(sessions, days), [sessions, days]);
  const maxDay = Math.max(1, ...report.daily.map((day) => day.seconds));

  return (
    <section className="productivity-report" aria-label="Relatório de produtividade">
      <div className="productivity-report-head">
        <h3>RELATÓRIO DE PRODUTIVIDADE</h3>
        <label className="productivity-period">
          Período
          <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value={7}>7 dias</option>
            <option value={30}>30 dias</option>
            <option value={90}>90 dias</option>
          </select>
        </label>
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
            className="productivity-bars"
            role="img"
            aria-label={`Tempo produtivo por dia nos últimos ${days} dias`}
          >
            {report.daily.map((day) => (
              <div
                key={day.key}
                className="productivity-bar-column"
                title={`${day.label}: ${formatTime(day.seconds)}`}
              >
                <span
                  style={{ height: `${Math.max(day.seconds ? 5 : 2, (day.seconds / maxDay) * 100)}%` }}
                  className={day.seconds ? 'has-focus' : ''}
                />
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
