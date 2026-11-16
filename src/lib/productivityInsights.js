const MIN_SAMPLE = 3;

function safeSessions(sessions) {
  return (Array.isArray(sessions) ? sessions : []).filter((session) => {
    const timestamp = Number(session?.timestamp);
    const seconds = Number.isFinite(Number(session?.actualSeconds))
      ? Number(session.actualSeconds)
      : Number(session?.minutes) * 60;
    return Number.isFinite(timestamp) && timestamp > 0 && Number.isFinite(seconds) && seconds >= 0;
  });
}

function dayKey(timestamp) {
  return new Date(timestamp).toLocaleDateString('en-CA');
}

export function deriveProductivityInsights(sessions, { now = Date.now(), days = 7 } = {}) {
  const valid = safeSessions(sessions);
  if (!valid.length) return { status: 'empty', sampleSize: 0, insights: [] };
  if (valid.length < MIN_SAMPLE) return { status: 'insufficientSample', sampleSize: valid.length, insights: [] };

  const cutoff = now - days * 24 * 60 * 60 * 1000;
  const recent = valid.filter((session) => session.timestamp >= cutoff && session.timestamp <= now);
  if (recent.length < MIN_SAMPLE) return { status: 'insufficientSample', sampleSize: recent.length, insights: [] };

  const activeDays = new Set(recent.map((session) => dayKey(session.timestamp))).size;
  const evaluated = recent.filter((session) => Number.isInteger(Number(session.rating)) && Number(session.rating) >= 1 && Number(session.rating) <= 5);
  const averageRating = evaluated.length ? evaluated.reduce((total, session) => total + Number(session.rating), 0) / evaluated.length : null;
  const insights = [];

  if (activeDays <= Math.ceil(days / 3)) {
    insights.push({
      id: 'focus-consistency',
      title: 'Seu foco está concentrado em poucos dias',
      description: 'Distribuir sessões menores ao longo da semana pode facilitar a continuidade.',
      evidence: activeDays + ' de ' + days + ' dias com registro',
      confidence: 'medium',
      action: { label: 'Planejar foco', target: 'Foco' },
    });
  }

  if (averageRating !== null && averageRating < 3) {
    insights.push({
      id: 'focus-reflection',
      title: 'Vale revisar o que está dificultando sua atenção',
      description: 'Suas últimas avaliações ficaram abaixo de 3 de 5. Uma nota curta pode ajudar a identificar o obstáculo.',
      evidence: 'média de ' + averageRating.toFixed(1) + '/5 em ' + evaluated.length + ' sessões',
      confidence: 'medium',
      action: { label: 'Abrir notas', target: 'Notas' },
    });
  }

  return { status: 'ready', sampleSize: recent.length, insights };
}

export { MIN_SAMPLE };
