import { describe, expect, it } from 'vitest';
import {
  diversifyRecommendations, isJobHidden, normalizeHiddenJobs, setJobHidden,
} from '../jobDiscoveryControls.js';

const job = { id: 'a', source: 'community', status: 'Interesse' };

describe('28.6: controles de descoberta', () => {
  it('oculta e restaura sem alterar a candidatura', () => {
    const hidden = setJobHidden({}, job, true);
    expect(isJobHidden(job, hidden)).toBe(true);
    expect(setJobHidden(hidden, job, false)).toEqual({});
    expect(job.status).toBe('Interesse');
  });

  it('não oculta anúncios próprios e ignora valores inválidos', () => {
    expect(() => setJobHidden({}, { id: 'm', source: 'manual' }, true)).toThrow();
    expect(normalizeHiddenJobs({ a: true, b: false, c: 'true' })).toEqual({ a: true });
  });

  it('intercala categorias preservando ordem dentro de cada grupo', () => {
    const entries = ['T1', 'T2', 'T3', 'L1'].map((id) => ({
      job: { id, category: id[0] },
    }));
    expect(diversifyRecommendations(entries).map((item) => item.job.id))
      .toEqual(['T1', 'L1', 'T2', 'T3']);
  });
});
