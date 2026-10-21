import { describe, it, expect } from 'vitest';
import { appendJobEvent, summarizeJobEvents, normalizeJobEvents, JOB_EVENT_TYPES } from '../jobObservability.js';

describe('31.5 — observabilidade local de vagas', () => {
  it('registra ações verificáveis com identificador de vaga, sem conteúdo da vaga', () => {
    const events = appendJobEvent([], JOB_EVENT_TYPES.CREATED, 'job-1', 123);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'job_created', jobId: 'job-1', at: 123 });
    expect(Object.keys(events[0]).sort()).toEqual(['at', 'id', 'jobId', 'type']);
  });

  it('contabiliza apenas eventos conhecidos e não inventa candidaturas', () => {
    const events = appendJobEvent([], JOB_EVENT_TYPES.PUBLISHED, 'job-1', 100);
    expect(summarizeJobEvents(events).job_shared_locally).toBe(1);
    expect(normalizeJobEvents([{ type: 'job_application_sent', jobId: 'job-1', at: 100 }])).toEqual([]);
  });

  it('limita o histórico a 500 registros', () => {
    let events = [];
    for (let i = 0; i < 520; i += 1) events = appendJobEvent(events, JOB_EVENT_TYPES.DETAILS, 'job-1', i);
    expect(events).toHaveLength(500);
  });
});
