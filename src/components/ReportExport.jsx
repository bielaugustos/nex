import React from 'react';
import { useStored } from '../hooks/useStored';
import { reportData, reportCsv, reportFilename } from '../lib/reportExport.js';
import '../styles/reportExport.css';

const labels = [
  ['worked', 'O que funcionou bem'],
  ['challenges', 'Dificuldades'],
  ['learned', 'Aprendizados'],
  ['nextPriorities', 'Próximas prioridades'],
];

export default function ReportExport({ sessions }) {
  const [reviews] = useStored('period-reviews', []);
  const [plans] = useStored('plan-items', []);
  const [type, setType] = React.useState('month');
  const [offset, setOffset] = React.useState(0);
  const [periodTypeOpen, setPeriodTypeOpen] = React.useState(false);
  const periodTypeRef = React.useRef(null);
  const report = reportData(sessions, reviews, plans, type, offset);

  React.useEffect(() => {
    const closePeriodType = (event) => {
      if (!periodTypeRef.current?.contains(event.target)) setPeriodTypeOpen(false);
    };
    document.addEventListener('pointerdown', closePeriodType);
    return () => document.removeEventListener('pointerdown', closePeriodType);
  }, []);

  const downloadCsv = () => {
    const blob = new Blob([reportCsv(report)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = reportFilename(report, 'csv');
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const changeType = (value) => {
    setType(value);
    setOffset(0);
    setPeriodTypeOpen(false);
  };

  return (
    <section className="report-export" aria-label="Exportação de relatórios">
      <div className="report-export-head">
        <div>
          <h3>EXPORTAR RELATÓRIO</h3>
          <p>Leve suas sessões e revisões para fora do aplicativo.</p>
        </div>
        <div ref={periodTypeRef} className={`report-export-period nexo-welcome-select${periodTypeOpen ? ' is-open' : ''}`}>
          <span className="sr-only">Tipo de relatório</span>
          <button
            type="button"
            className="nexo-welcome-select-trigger"
            aria-haspopup="listbox"
            aria-expanded={periodTypeOpen}
            aria-label="Tipo de relatório"
            onClick={() => setPeriodTypeOpen((open) => !open)}
          >
            {type === 'week' ? 'Semanal' : 'Mensal'}
          </button>
          <div
            className={`nexo-welcome-select-menu${periodTypeOpen ? ' is-visible' : ''}`}
            role="listbox"
            aria-label="Tipo de relatório"
            aria-hidden={!periodTypeOpen}
          >
            {[
              ['week', 'Semanal'],
              ['month', 'Mensal'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="option"
                aria-selected={type === value}
                className={type === value ? 'is-selected' : ''}
                onClick={() => changeType(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="report-export-nav">
        <button
          type="button"
          className="secondary"
          aria-label="Relatório anterior"
          onClick={() => setOffset((value) => Math.max(-240, value - 1))}
        >
          ‹
        </button>
        <strong>{report.period.label}</strong>
        <button
          type="button"
          className="secondary"
          aria-label="Relatório seguinte"
          disabled={offset === 0}
          onClick={() => setOffset((value) => Math.min(0, value + 1))}
        >
          ›
        </button>
      </div>
      <p className="report-export-summary">
        {report.metrics.sessions} sessões · {Math.floor(report.metrics.seconds / 3600)}h {Math.floor((report.metrics.seconds % 3600) / 60)}m de foco · {report.review ? 'Revisão incluída' : 'Sem revisão escrita'}
      </p>
      <div className="report-export-actions">
        <button type="button" className="primary nexo-welcome-neobrutalist-button report-export-download" onClick={downloadCsv}>Baixar CSV</button>
        <button type="button" className="secondary nexo-welcome-neobrutalist-button report-export-print" onClick={() => window.print()}>Imprimir / salvar PDF</button>
      </div>
      <p className="report-export-hint">No diálogo de impressão, selecione “Salvar como PDF”. O CSV pode ser aberto em uma planilha.</p>
      <article className="nexo-print-report" aria-label="Relatório para impressão">
        <h1>NEXO — Relatório de produtividade</h1>
        <p>{report.period.label}</p>
        <h2>Resumo</h2>
        <p>Tempo produtivo: {Math.floor(report.metrics.seconds / 3600)}h {Math.floor((report.metrics.seconds % 3600) / 60)}m</p>
        <p>Sessões: {report.metrics.sessions} · Dias ativos: {report.metrics.activeDays}</p>
        <p>Atividades concluídas: {report.metrics.completedTasks}/{report.metrics.plannedTasks} (estado atual)</p>
        <h2>Sessões registradas</h2>
        {report.sessions.length ? (
          <table>
            <thead><tr><th>Data</th><th>Atividade</th><th>Minutos</th><th>Nota</th></tr></thead>
            <tbody>
              {report.sessions.map((session, index) => (
                <tr key={`${session.id || index}-${index}`}>
                  <td>{new Date(Number(session.timestamp)).toLocaleDateString('pt-BR')}</td>
                  <td>{session.title || session.category || 'Foco'}</td>
                  <td>{Math.round(Number(session.actualSeconds ?? session.durationSeconds ?? (Number(session.duration) || 0) * 60) / 60)}</td>
                  <td>{session.rating ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p>Nenhuma sessão neste período.</p>}
        <h2>Revisão do período</h2>
        {report.review
          ? labels.map(([key, label]) => <div key={key}><h3>{label}</h3><p>{report.review[key] || '—'}</p></div>)
          : <p>Não há revisão registrada para este período.</p>}
        <p className="nexo-print-footer">Relatório gerado localmente. Descansos não integram o tempo produtivo.</p>
      </article>
    </section>
  );
}
