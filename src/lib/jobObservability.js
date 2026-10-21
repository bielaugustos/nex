// 31.5: eventos de interação locais, sem dados pessoais nem alegações de alcance público.
export const JOB_EVENT_TYPES = Object.freeze({
  CREATED: 'job_created', UPDATED: 'job_updated', PUBLISHED: 'job_shared_locally',
  UNSHARED: 'job_unshared_locally', DETAILS: 'job_details_opened',
  EXTERNAL: 'job_external_link_clicked', REMOVED: 'job_removed',
});
const known = new Set(Object.values(JOB_EVENT_TYPES));
export function appendJobEvent(events, type, jobId, time = Date.now()) {
  if (!known.has(type) || (typeof jobId !== 'string' && typeof jobId !== 'number')) return normalizeJobEvents(events);
  const previous = normalizeJobEvents(events);
  return [{ id: `${time}-${Math.random().toString(36).slice(2, 10)}`, type, jobId: String(jobId), at: time }, ...previous].slice(0, 500);
}
export function normalizeJobEvents(events) {
  if (!Array.isArray(events)) return [];
  return events.filter((event) => event && known.has(event.type)
    && typeof event.jobId === 'string' && Number.isFinite(event.at))
    .slice(0, 500).map((event) => ({ id: String(event.id ?? ''), type: event.type, jobId: event.jobId, at: event.at }));
}
export function summarizeJobEvents(events) {
  const counts = Object.fromEntries(Object.values(JOB_EVENT_TYPES).map((type) => [type, 0]));
  for (const event of normalizeJobEvents(events)) counts[event.type] += 1;
  return counts;
}
export const JOB_EVENT_LABELS = {
  job_created: 'Vaga criada', job_updated: 'Vaga editada',
  job_shared_locally: 'Vaga disponibilizada localmente',
  job_unshared_locally: 'Compartilhamento local desativado',
  job_details_opened: 'Detalhes abertos',
  job_external_link_clicked: 'Link externo acionado',
  job_removed: 'Vaga excluída',
};
