import { describe, expect, it } from 'vitest';
import {
  advanceTracking34_99,
  beginTracking34_99,
  markPreparationTracking34_99,
  removeMissingTracking34_99,
  removeTracking34_99,
  trackingId34_99,
} from './communityTracking34_99.mjs';

describe('acompanhamento privado da comunidade', () => {
  it('começa por interesse sem modificar a vaga pública', () => {
    const job = { id: 'public:abc', title: 'Dev' };
    const result = beginTracking34_99({}, job, 1);

    expect(result.abc.stage).toBe('Interesse');
    expect(result.abc.history).toEqual([{
      id: 'abc:interest:1',
      kind: 'started',
      stage: 'Interesse',
      at: 1,
    }]);
    expect(job.status).toBeUndefined();
  });

  it('avança até encerrada e bloqueia avanços extras', () => {
    let result = beginTracking34_99({}, { publicPostId: 'abc' }, 1);
    for (let index = 0; index < 4; index += 1) {
      result = advanceTracking34_99(result, 'abc', 'nota', index + 2);
    }

    expect(result.abc.stage).toBe('Encerrada');
    expect(result.abc.history).toHaveLength(5);
    expect(result.abc.history[1]).toMatchObject({
      kind: 'advanced',
      previous: 'Interesse',
      stage: 'Candidatura preparada',
      details: 'nota',
      at: 2,
    });
    expect(advanceTracking34_99(result, 'abc')).toBe(result);
  });

  it('não usa id local sem publicação', () => {
    expect(trackingId34_99({ id: 'local-1' })).toBe('');
  });

  it('inicia o acompanhamento na fase de candidatura preparada', () => {
    const prepared = markPreparationTracking34_99({}, { publicPostId: 'abc', title: 'Dev' }, 1);
    const unchanged = markPreparationTracking34_99({
      abc: { id: 'abc', stage: 'Entrevista' },
    }, { publicPostId: 'abc' }, 2);

    expect(prepared.abc.stage).toBe('Candidatura preparada');
    expect(unchanged.abc.stage).toBe('Entrevista');
  });

  it('remove acompanhamentos de anúncios ausentes do feed', () => {
    const result = removeMissingTracking34_99({
      active: { stage: 'Interesse' },
      deleted: { stage: 'Entrevista' },
    }, new Set(['active']));

    expect(result).toEqual({ active: { stage: 'Interesse' } });
  });

  it('exclui somente o acompanhamento individual encerrado', () => {
    const result = removeTracking34_99({
      closed: { stage: 'Encerrada' },
      active: { stage: 'Entrevista' },
    }, 'closed');

    expect(result).toEqual({ active: { stage: 'Entrevista' } });
  });
});
