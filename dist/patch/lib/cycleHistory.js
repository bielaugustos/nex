/** Eventos independentes do Diário de sessões produtivas. */
export function createCycleEvent({ id, type, status, actualSeconds, plannedSeconds, routineName, routineId, timestamp = Date.now() }) {
  if (!['focus', 'break'].includes(type)) throw new Error('Tipo de ciclo inválido');
  if (!['completed', 'interrupted'].includes(status)) throw new Error('Estado de ciclo inválido');
  if (typeof id !== 'string' || !id) throw new Error('Identificador obrigatório');
  const safeSeconds = (value) => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return { id, type, status, actualSeconds: safeSeconds(actualSeconds), plannedSeconds: safeSeconds(plannedSeconds), routineName: String(routineName || 'Rotina'), routineId: routineId || null, timestamp };
}
export function appendCycleEvent(history, event) {
  if (history.some(item => item.id === event.id)) return history;
  return [event, ...history].slice(0, 1000);
}
export function cycleHistorySummary(history) {
  const breaks = history.filter(event => event.type === 'break');
  return {
    focusCount: history.filter(event => event.type === 'focus' && event.status === 'completed').length,
    completedBreaks: breaks.filter(event => event.status === 'completed').length,
    interruptedBreaks: breaks.filter(event => event.status === 'interrupted').length,
    breakSeconds: breaks.reduce((sum, event) => sum + event.actualSeconds, 0),
  };
}
