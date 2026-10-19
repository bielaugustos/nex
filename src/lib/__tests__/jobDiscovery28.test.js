import { describe, expect, it } from 'vitest';
import { discoverJobs, explainJobRelevance } from '../jobMatching.js';

const profile = {
  onboarding: { moment: 'mudar-area', area: 'Tecnologia', role: 'Desenvolvedor', completed: true },
  name: 'Pessoa',
  email: 'teste@example.com',
  summary: 'Busco emprego',
  experience: 'Projeto de estudo',
  education: 'Curso',
  featuredSkills: ['React', 'JavaScript'],
  compatibilityConsent: true,
};

const job = (overrides = {}) => ({
  source: 'community',
  title: 'Desenvolvedor React',
  description: 'Vaga para React e JavaScript',
  category: 'Tecnologia',
  ...overrides,
});

describe('descoberta personalizada — etapa 28', () => {
  it('não recomenda anúncios próprios', () => {
    expect(explainJobRelevance(profile, job({ source: 'manual' })).eligible).toBe(false);
  });

  it('não recomenda sem consentimento', () => {
    expect(discoverJobs([job()], { ...profile, compatibilityConsent: false })).toEqual([]);
  });

  it('não recomenda apenas por substring de habilidade', () => {
    const result = explainJobRelevance(
      profile,
      job({ title: 'Analista', description: 'ReactNative', category: 'Outros' }),
    );
    expect(result.reasons.some((item) => item.type === 'skills')).toBe(false);
  });

  it('explica sinais identificados e mantém ordenação estável', () => {
    const result = discoverJobs([
      job({ id: 1 }),
      job({ id: 2 }),
      job({ id: 3, title: 'Outro', description: 'Sem requisitos', category: 'Outros' }),
    ], profile);

    expect(result.map((entry) => entry.job.id)).toEqual([1, 2]);
    expect(result[0].relevance.reasons.length).toBeGreaterThan(0);
  });
});
