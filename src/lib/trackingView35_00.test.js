import { describe, expect, it } from 'vitest';
import {
  advanceTracking34_99,
  beginTracking34_99,
} from './communityTracking34_99.mjs';
import { trackingCards35_00 } from './trackingView35_00.mjs';

describe('visão de acompanhamento 35.00', () => {
  it('exibe somente vagas escolhidas', () => {
    const first = { id: 'public:first', publicPostId: 'first', title: 'Primeira' };
    const second = { id: 'public:second', publicPostId: 'second', title: 'Segunda' };

    expect(trackingCards35_00({}, [first, second])).toEqual([]);
    expect(trackingCards35_00(beginTracking34_99({}, first), [first, second]))
      .toHaveLength(1);
  });

  it('filtra pela etapa privada sem alterar o status público', () => {
    const job = { id: 'public:first', publicPostId: 'first', status: 'Disponível' };
    const initial = beginTracking34_99({}, job, 1);
    const next = advanceTracking34_99(initial, 'first', '', 2);

    expect(trackingCards35_00(next, [job], 'Interesse')).toHaveLength(0);
    expect(trackingCards35_00(next, [job], 'Candidatura preparada')).toHaveLength(1);
    expect(job.status).toBe('Disponível');
  });

  it('mantém vaga retirada usando o snapshot', () => {
    const job = { id: 'public:first', publicPostId: 'first', title: 'Vaga retirada' };
    const [card] = trackingCards35_00(beginTracking34_99({}, job), []);

    expect(card.trackingUnavailable35_00).toBe(true);
    expect(card.title).toBe('Vaga retirada');
  });

  it('permite acompanhar vaga manual sem publicação pública', () => {
    const job = { id: 'manual-1', source: 'manual', title: 'Vaga local' };
    const stored = beginTracking34_99({}, job, 1);
    const [card] = trackingCards35_00(stored, [job]);

    expect(stored['local:manual-1'].stage).toBe('Interesse');
    expect(card.title).toBe('Vaga local');
    expect(card.publicPostId).toBeUndefined();
  });
});
