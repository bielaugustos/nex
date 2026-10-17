import { reviewMetrics, reviewPeriod } from './periodReviews.js';

export function reportData(sessions = [], reviews = [], plans = [], type = 'month', offset = 0, now = new Date()) {
  const period = reviewPeriod(type, offset, now);
  const filtered = (Array.isArray(sessions) ? sessions : [])
    .filter((session) => {
      const timestamp = Number(session?.timestamp);
      return Number.isFinite(timestamp)
        && timestamp >= period.start
        && timestamp < period.end
        && session.phase !== 'break'
        && session.category !== 'Descanso';
    })
    .sort((first, second) => Number(first.timestamp) - Number(second.timestamp));
  const review = (Array.isArray(reviews) ? reviews : []).find((item) => item.key === period.key) || null;
  return { period, sessions: filtered, review, metrics: reviewMetrics(filtered, plans, period) };
}

export function csvCell(value) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n');
  return `"${text.replace(/"/g, '""')}"`;
}

export function csvRows(rows) {
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(';')).join('\r\n')}\r\n`;
}

export function reportCsv(report) {
  const rows = [
    ['NEXO — Relatório', report.period.label],
    ['Indicador', 'Valor'],
    ['Tempo produtivo (segundos)', report.metrics.seconds],
    ['Sessões', report.metrics.sessions],
    ['Dias ativos', report.metrics.activeDays],
    ['Atividades planejadas', report.metrics.plannedTasks],
    ['Atividades concluídas (estado atual)', report.metrics.completedTasks],
    [],
    ['Data/hora', 'Objetivo', 'Modo', 'Título', 'Duração (segundos)', 'Avaliação', 'Anotação'],
    ...report.sessions.map((session) => [
      new Date(Number(session.timestamp)).toLocaleString('pt-BR'),
      session.category,
      session.focusName,
      session.title,
      Math.round(Number(session.actualSeconds ?? session.durationSeconds ?? (Number(session.duration) || 0) * 60)),
      session.rating,
      session.note,
    ]),
    [],
    ['Revisão', 'Texto'],
    ...[
      ['worked', 'O que funcionou bem'],
      ['challenges', 'Dificuldades'],
      ['learned', 'Aprendizados'],
      ['nextPriorities', 'Próximas prioridades'],
    ].map(([key, label]) => [label, report.review?.[key] || '']),
  ];
  return csvRows(rows);
}

export function reportFilename(report, extension) {
  if (!['csv', 'pdf'].includes(extension)) throw new Error('Formato inválido');
  return `nexo-relatorio-${report.period.key.replace(':', '-')}.${extension}`;
}
