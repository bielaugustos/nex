import { describe, expect, it } from 'vitest';
import {
  normalizeJobPreferences, parseJobSalary, preferenceSignals,
} from '../jobPreferences.js';
import { discoverJobs, explainJobRelevance } from '../jobMatching.js';

const profile = {
  onboarding: {
    moment: 'mudar-area',
    area: 'Tecnologia',
    role: 'Desenvolvedor',
    completed: true,
  },
  name: 'Pessoa',
  email: 'teste@example.com',
  headline: 'Dev',
  summary: 'Busco emprego',
  experience: 'Projeto de estudo',
  education: 'Curso',
  featuredSkills: ['React'],
  compatibilityConsent: true,
};

const job = (overrides = {}) => ({
  source: 'community',
  title: 'Desenvolvedor React',
  category: 'Tecnologia',
  description: 'React',
  modality: 'Remoto',
  location: 'São Paulo',
  ...overrides,
});

describe('etapa 28.1 — preferências e relevância', () => {
  it('normaliza entradas inválidas e mantém campos opcionais', () => {
    expect(normalizeJobPreferences({ modality: 'Teletransporte', minimumSalary: '-100' }))
      .toMatchObject({ modality: 'Indiferente', minimumSalary: '' });
  });

  it('interpreta apenas remunerações em formato BRL inequívoco', () => {
    expect(parseJobSalary('R$ 3.500 por mês')).toBe(3500);
    expect(parseJobSalary('a combinar')).toBeNull();
    expect(parseJobSalary('2500')).toBeNull();
  });

  it('não considera informação ausente como correspondência', () => {
    const signals = preferenceSignals(
      job({ modality: 'Não informado', location: '', salary: '' }),
      { modality: 'Remoto', location: 'São Paulo', minimumSalary: '2500' },
    );
    expect(signals).toEqual([]);
  });

  it('explica modalidade, localização e salário informados', () => {
    const signals = preferenceSignals(
      job({ salary: 'R$ 3.500' }),
      { modality: 'Remoto', location: 'São Paulo', minimumSalary: '2500' },
    );
    expect(signals.map((signal) => signal.type)).toEqual(['modality', 'location', 'salary']);
  });

  it('ordena sugestões usando preferências sem recomendar anúncios próprios', () => {
    const entries = discoverJobs([
      job({ id: 1, modality: 'Presencial' }),
      job({ id: 2, modality: 'Remoto' }),
      job({ id: 3, source: 'manual' }),
    ], profile, { modality: 'Remoto' });
    expect(entries.map((entry) => entry.job.id)).toEqual([2, 1]);
    expect(explainJobRelevance(profile, job({ source: 'manual' }), { modality: 'Remoto' }).eligible)
      .toBe(false);
  });

  it('não recomenda sem consentimento', () => {
    expect(discoverJobs(
      [job()],
      { ...profile, compatibilityConsent: false },
      { modality: 'Remoto' },
    )).toEqual([]);
  });
});
