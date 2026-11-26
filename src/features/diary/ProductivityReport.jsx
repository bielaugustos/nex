import React from 'react';
import { productivityReport } from '../../lib/productivityReport.js';
import '../../styles/productivityReport.css';

const formatTime = (seconds) => (
  `${Math.floor(seconds / 3600)}h ${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}m`
);

export default function ProductivityReport({ sessions, categoryColors = {} }) {
  const [days, setDays] = React.useState(7);
  const [chartMode, setChartMode] = React.useState('category');
  const [selectedKey, setSelectedKey] = React.useState(null);
  const categoryBarsRef = React.useRef(null);
  const dayBarsRef = React.useRef(null);
  const report = React.useMemo(() => productivityReport(sessions, days), [sessions, days]);
  const maxCategory = Math.max(1, ...report.categories.map((category) => category.seconds));
  const selectedEntry = selectedKey
    ? (chartMode === 'category'
      ? report.categories.find((category) => category.name === selectedKey)
      : report.daily.find((day) => day.key === selectedKey))
    : null;
  const maxDay = Math.max(1, ...report.daily.map((day) => day.seconds));

  React.useEffect(() => { setSelectedKey(null); }, [chartMode, days]);

  React.useEffect(() => {
    [categoryBarsRef, dayBarsRef].forEach((ref) => { if (ref.current) ref.current.scrollTop = 0; });
  }, [chartMode, days, report]);

  return (
    <section className="productivity-report" aria-label="Relatório de produtividade">
      <div className="productivity-report-head">
        <h3>RELATÓRIO DE PRODUTIVIDADE</h3>
        <div className="productivity-period">
          <span className="productivity-period-label">Período</span>
          <div className="productivity-period-chips" role="group" aria-label="Período">
            {[7, 30, 90].map((value) => (
              <button
                key={value}
                type="button"
                className={days === value ? 'is-selected' : ''}
                aria-pressed={days === value}
                onClick={() => setDays(value)}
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
        <p className="productivity-empty">registre sessões de foco para visualizar seus relatórios.</p>
      ) : (
        <>
          <div className="productivity-chart-heading">
            <h4>{chartMode === 'category' ? 'ATIVIDADE POR CATEGORIA' : 'ATIVIDADE POR DIA'}</h4>
            <div className="productivity-chart-mode" role="group" aria-label="Modo do gráfico">
              <button
                type="button"
                className={chartMode === 'category' ? 'is-selected' : ''}
                aria-pressed={chartMode === 'category'}
                onClick={() => setChartMode('category')}
              >
                Categorias
              </button>
              <button
                type="button"
                className={chartMode === 'day' ? 'is-selected' : ''}
                aria-pressed={chartMode === 'day'}
                onClick={() => setChartMode('day')}
              >
                Dias
              </button>
            </div>
          </div>
          <div
            ref={chartMode === 'category' ? categoryBarsRef : dayBarsRef}
            className="productivity-hbars"
            role="group"
            aria-label={chartMode === 'category'
              ? `Comparação de tempo produtivo por categoria nos últimos ${days} dias`
              : `Comparação de tempo produtivo por dia nos últimos ${days} dias`}
          >
            {(chartMode === 'category' ? report.categories : [...report.daily].reverse()).map((entry) => {
              const isCategory = chartMode === 'category';
              const seconds = entry.seconds;
              const max = isCategory ? maxCategory : maxDay;
              const title = isCategory
                ? `${entry.name}: ${formatTime(seconds)}`
                : `${entry.label}: ${formatTime(seconds)}${Object.keys(entry.categories).length ? ` · ${Object.keys(entry.categories).join(', ')}` : ''}`;
              return (
                <button
                  type="button"
                  key={isCategory ? entry.name : entry.key}
                  className={`productivity-hbar-row${selectedKey === (isCategory ? entry.name : entry.key) ? ' is-selected' : ''}`}
                  title={title}
                  aria-pressed={selectedKey === (isCategory ? entry.name : entry.key)}
                  onClick={() => setSelectedKey((current) => (current === (isCategory ? entry.name : entry.key) ? null : (isCategory ? entry.name : entry.key)))}
                >
                  <span className="productivity-hbar-label">{isCategory ? entry.name : `${entry.weekday} ${entry.label}`}</span>
                  <span className="productivity-hbar-track">
                    <span
                      className="productivity-hbar-fill"
                      style={{
                        width: `${seconds ? Math.max(4, (seconds / max) * 100) : 0}%`,
                        backgroundColor: isCategory ? (categoryColors[entry.name] || 'var(--color-accent)') : 'var(--color-accent)',
                      }}
                    />
                  </span>
                  <strong className="productivity-hbar-value">{formatTime(seconds)}</strong>
                </button>
              );
            })}
          </div>
          {selectedEntry && (
            <dl className="productivity-detail" aria-live="polite">
              <dt>{chartMode === 'category' ? selectedEntry.name : `${selectedEntry.weekday} ${selectedEntry.label}`}</dt>
              {chartMode === 'category' ? (
                <>
                  <dd><span>participação</span><strong>{report.seconds ? Math.round((selectedEntry.seconds / report.seconds) * 100) : 0}%</strong></dd>
                  <dd><span>sessões</span><strong>{selectedEntry.sessions}</strong></dd>
                  <dd><span>média por sessão</span><strong>{formatTime(selectedEntry.sessions ? Math.round(selectedEntry.seconds / selectedEntry.sessions) : 0)}</strong></dd>
                  <dd><span>dias ativos</span><strong>{report.daily.filter((day) => day.categories[selectedEntry.name]).length}</strong></dd>
                </>
              ) : (
                <>
                  <dd><span>sessões</span><strong>{selectedEntry.sessions}</strong></dd>
                  <dd><span>total</span><strong>{formatTime(selectedEntry.seconds)}</strong></dd>
                  {Object.entries(selectedEntry.categories).map(([name, total]) => (
                    <dd key={name}><span>{name}</span><strong>{formatTime(total)}</strong></dd>
                  ))}
                  {selectedEntry.sessions === 0 && <dd><span>nenhuma sessão neste dia</span></dd>}
                </>
              )}
            </dl>
          )}
        </>
      )}
      <p className="productivity-note">Somente sessões registradas. Descansos não entram nestes totais.</p>
    </section>
  );
}
