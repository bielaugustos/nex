import { isTrackableJob, isCommunityJob } from './jobRecords.js';

export const STAGES = [
  'Disponível',
  'Interesse',
  'Candidatura preparada',
  'Candidatura enviada',
  'Entrevista',
  'Encerrada',
];

const clean = (value) => String(value ?? '').trim();

export function stageOf(job) {
  return STAGES.includes(job?.status) ? job.status : 'Interesse';
}

export function nextStage(stage) {
  const index = STAGES.indexOf(stage);
  return index >= 0 && index < STAGES.length - 1 ? STAGES[index + 1] : null;
}

export function normalizeEvents(job) {
  return (Array.isArray(job?.applicationEvents) ? job.applicationEvents : [])
    .filter((event) => event && STAGES.includes(event.stage) && Number.isFinite(event.at))
    .slice()
    .sort((left, right) => right.at - left.at);
}

export function changeStage(
  job,
  stage,
  details = '',
  at = Date.now(),
  id,
) {
  if (!isTrackableJob(job)) throw new Error('Acompanhamento permitido apenas para vagas compartilhadas e não encerradas.');
  if (!STAGES.includes(stage)) throw new Error('Etapa inválida.');
  if (!Number.isFinite(at)) throw new Error('Data inválida.');

  const previous = stageOf(job);
  if (stage === previous) return job;

  const event = {
    id: id === undefined ? createApplicationEventId(at) : id,
    stage,
    previous,
    at,
    details: clean(details).slice(0, 500),
    kind: 'stage',
  };

  return {
    ...job,
    status: stage,
    applicationEvents: [event, ...normalizeEvents(job)],
    updatedAt: at,
  };
}

export function addApplicationNote(
  job,
  details,
  at = Date.now(),
  id,
) {
  if (!isTrackableJob(job)) throw new Error('Acompanhamento permitido apenas para vagas compartilhadas e não encerradas.');
  const note = clean(details);
  if (!note) throw new Error('Escreva uma observação.');
  if (!Number.isFinite(at)) throw new Error('Data inválida.');

  return {
    ...job,
    applicationEvents: [{
      id: id === undefined ? createApplicationEventId(at) : id,
      stage: stageOf(job),
      previous: null,
      at,
      details: note.slice(0, 500),
      kind: 'note',
    }, ...normalizeEvents(job)],
    updatedAt: at,
  };
}

function createApplicationEventId(at) {
  const cryptoApi = typeof globalThis === 'undefined' ? null : globalThis.crypto;
  return cryptoApi && typeof cryptoApi.randomUUID === 'function'
    ? cryptoApi.randomUUID()
    : `${at}-${Math.random()}`;
}

export function pipelineCounts(jobs, activePublicPostIds = null) {
  const activeIds = activePublicPostIds instanceof Set
    ? new Set([...activePublicPostIds].map((id) => String(id)))
    : null;
  return STAGES.map((stage) => ({
    stage,
    count: (Array.isArray(jobs) ? jobs : [])
      .filter((job) => (
        isCommunityJob(job)
        && (!activeIds || activeIds.has(String(job?.publicPostId || '')))
        && stageOf(job) === stage
      ))
      .length,
  }));
}
