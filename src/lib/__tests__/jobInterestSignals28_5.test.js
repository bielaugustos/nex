import { describe, expect, it } from 'vitest';
import { interestSignalsForJob } from '../jobInterestSignals.js';
import { normalizeJobPreferences } from '../jobPreferences.js';

const jobs = [
  { id: '1', source: 'community', category: 'Tecnologia', modality: 'Remoto' },
  { id: '2', source: 'community', category: 'Tecnologia', modality: 'Remoto' },
  { id: '3', source: 'community', category: 'Tecnologia', modality: 'Remoto' },
  { id: '4', source: 'manual', category: 'Tecnologia', modality: 'Remoto' },
];
const interests = { '1': { saved: true }, '2': { saved: true } };

describe('Etapa 28.5 — interesse explícito', () => {
  it('fica desligado por padrão', () => {
    expect(normalizeJobPreferences().useSavedInterests).toBe(false);
    expect(interestSignalsForJob(jobs[2], jobs, interests)).toEqual([]);
  });

  it('exige opt-in e duas vagas salvas distintas', () => {
    expect(interestSignalsForJob(jobs[2], jobs, interests, true).map((item) => item.type))
      .toEqual(['interest-category', 'interest-modality']);
    expect(interestSignalsForJob(jobs[2], jobs, { '1': { saved: true } }, true)).toEqual([]);
  });

  it('não usa anúncios próprios nem a vaga avaliada como evidência', () => {
    expect(interestSignalsForJob(jobs[3], jobs, interests, true)).toEqual([]);
    expect(interestSignalsForJob(jobs[0], jobs, interests, true)).toEqual([]);
  });

  it('não trata campos ausentes como afinidade', () => {
    expect(interestSignalsForJob({ id: '5', source: 'community' }, jobs, interests, true))
      .toEqual([]);
  });
});
