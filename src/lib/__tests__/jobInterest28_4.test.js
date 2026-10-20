import { describe, expect, it } from 'vitest';
import {
  interestKey, interestSummary, normalizeInterests, setJobInterest,
} from '../jobInterest.js';

const community = { id: 'community-1', source: 'community', status: 'Disponível' };
const manual = { id: 'manual-1', source: 'manual', status: 'Disponível' };

describe('interesse pessoal sem candidatura', () => {
  it('salva uma vaga sem alterar seu status', () => {
    const data = setJobInterest({}, community, { saved: true }, 123);
    expect(data['community-1']).toEqual({
      saved: true,
      updatedAt: 123,
    });
    expect(community.status).toBe('Disponível');
    expect(interestSummary([community, manual], data)).toEqual({ saved: 1 });
  });

  it('impede anúncios próprios', () => {
    expect(() => setJobInterest({}, manual, { saved: true })).toThrow();
  });

  it('remove a marcação quando a vaga deixa de ser salva', () => {
    const data = setJobInterest({}, community, { saved: true });
    expect(setJobInterest(data, community, { saved: false })).toEqual({});
  });

  it('ignora dados corrompidos e chaves inválidas', () => {
    expect(normalizeInterests([])).toEqual({});
    expect(normalizeInterests({ foo: null })).toEqual({});
    expect(interestKey({})).toBe('');
  });
});
