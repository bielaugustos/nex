import { describe, expect, it } from 'vitest';
import {
  addApplicationNote, changeStage, nextStage, normalizeEvents, pipelineCounts, stageOf,
} from '../applicationTracking.js';

describe('acompanhamento de candidaturas', () => {
  const job = { id: 'job-1', source: 'manual', status: 'Interesse' };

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
      { id: 'job-2', status: 'Entrevista' },
      { id: 'job-3', status: 'inexistente' },
    ];
    expect(stageOf(jobs[2])).toBe('Interesse');
    expect(normalizeEvents({ applicationEvents: [{ stage: 'inexistente', at: 1 }] })).toEqual([]);
    expect(pipelineCounts(jobs).map((item) => item.count)).toEqual([0, 2, 0, 0, 1, 0]);
  });

  it('exige uma observação quando não há texto', () => {
    expect(() => addApplicationNote(job, '  ')).toThrow('Escreva uma observação.');
  });
});
