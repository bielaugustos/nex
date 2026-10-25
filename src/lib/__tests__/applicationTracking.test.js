import { describe, expect, it } from 'vitest';
import {
  addApplicationNote, changeStage, nextStage, normalizeEvents, pipelineCounts, stageOf,
} from '../applicationTracking.js';

describe('acompanhamento de candidaturas', () => {
  const job = { id: 'job-1', source: 'community', status: 'Interesse' };

  it('avança uma etapa sem ultrapassar a etapa final', () => {
    expect(nextStage('Interesse')).toBe('Candidatura preparada');
    expect(nextStage('Encerrada')).toBeNull();
  });

  it('avança a etapa e preserva o histórico mais recente primeiro', () => {
    const updated = changeStage(job, 'Candidatura preparada', 'Currículo revisado', 20, 'event-1');

    expect(updated.status).toBe('Candidatura preparada');
    expect(updated.applicationEvents).toEqual([{
      id: 'event-1',
      stage: 'Candidatura preparada',
      previous: 'Interesse',
      at: 20,
      details: 'Currículo revisado',
      kind: 'stage',
    }]);
  });

  it('avança sem depender de globalThis no Safari legado', () => {
    const root = globalThis;
    const descriptor = Object.getOwnPropertyDescriptor(root, 'globalThis');
    delete root.globalThis;
    let updated;

    try {
      updated = changeStage(job, 'Candidatura preparada', '', 20);
    } finally {
      Object.defineProperty(root, 'globalThis', descriptor);
    }

    expect(updated.applicationEvents[0].id).toMatch(/^20-/);
  });

  it('permite encerrar uma vaga compartilhada a partir da entrevista', () => {
    const updated = changeStage(
      { ...job, status: 'Entrevista' },
      'Encerrada',
      '',
      40,
      'event-closed',
    );

    expect(updated.status).toBe('Encerrada');
    expect(updated.applicationEvents[0]).toMatchObject({
      previous: 'Entrevista',
      stage: 'Encerrada',
      details: '',
    });
  });

  it('registra observação sem alterar a etapa', () => {
    const updated = addApplicationNote(job, 'Contato salvo', 30, 'event-2');

    expect(updated.status).toBe('Interesse');
    expect(updated.applicationEvents[0]).toMatchObject({
      id: 'event-2',
      stage: 'Interesse',
      kind: 'note',
      details: 'Contato salvo',
    });
  });

  it('normaliza histórico inválido e conta o funil', () => {
    const jobs = [
      job,
      { id: 'job-2', source: 'community', status: 'Entrevista' },
      { id: 'job-3', source: 'community', status: 'inexistente' },
    ];
    expect(stageOf(jobs[2])).toBe('Interesse');
    expect(normalizeEvents({ applicationEvents: [{ stage: 'inexistente', at: 1 }] })).toEqual([]);
    expect(pipelineCounts(jobs).map((item) => item.count)).toEqual([0, 2, 0, 0, 1, 0]);
  });

  it('ignora candidaturas cujo anúncio não existe mais no feed remoto', () => {
    const jobs = [
      { ...job, publicPostId: 'post-1', status: 'Disponível' },
      { ...job, publicPostId: 'post-2', status: 'Entrevista' },
    ];

    expect(pipelineCounts(jobs, new Set(['post-1'])).map((item) => item.count))
      .toEqual([1, 0, 0, 0, 0, 0]);
  });

  it('exige uma observação quando não há texto', () => {
    expect(() => addApplicationNote(job, '  ')).toThrow('Escreva uma observação.');
  });
});
