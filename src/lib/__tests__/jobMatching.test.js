import { describe, expect, it } from 'vitest';
import { compareProfileToJob, extractJobRequirements, rankJobsForProfile } from '../jobMatching.js';

const profile = {
  name: 'Pessoa',
  email: 'a@b.com',
  summary: 'Desenvolvimento',
  experience: 'Projetos',
  education: 'Curso',
  featuredSkills: ['React', 'JavaScript', 'Inglês'],
  onboarding: {
    moment: 'mudar-area',
    area: 'Tecnologia',
    role: 'Desenvolvedor',
    completed: true,
  },
  compatibilityConsent: true,
};

const job = {
  applicationPreparation: {
    requirements: [{ text: 'React' }, { text: 'Python' }, { text: 'JavaScript' }],
  },
};

describe('compatibilidade de oportunidades', () => {
  it('compara somente requisitos explícitos', () => {
    const result = compareProfileToJob(profile, job);
    expect(result.percent).toBe(67);
    expect(result.matched).toHaveLength(2);
    expect(result.missing).toHaveLength(1);
  });

  it('usa palavras-chave da descrição quando não há requisitos registrados', () => {
    expect(extractJobRequirements({ description: 'React' })).toEqual([]);
    expect(compareProfileToJob(profile, { description: 'React' }).percent).toBeGreaterThan(0);
  });

  it('limita a triagem textual a três palavras-chave e não lista ausências', () => {
    const result = compareProfileToJob(profile, {
      title: 'React JavaScript Inglês Python Acessibilidade',
      category: 'Tecnologia',
      description: 'Desenvolvimento de interfaces e testes.',
    });

    expect(result.mode).toBe('keywords');
    expect(result.matched).toHaveLength(3);
    expect(result.total).toBe(3);
    expect(result.percent).toBe(100);
    expect(result.missing).toEqual([]);
  });

  it('não calcula porcentagem sem requisitos', () => {
    expect(compareProfileToJob(profile, {}).percent).toBeNull();
  });

  it('não acessa o currículo sem consentimento explícito', () => {
    const result = compareProfileToJob(
      { ...profile, compatibilityConsent: false },
      job,
    );

    expect(result.available).toBe(false);
    expect(result.percent).toBeNull();
    expect(result.reason).toContain('Permita o uso');
  });

  it('bloqueia a jornada autônoma', () => {
    expect(compareProfileToJob({
      ...profile,
      onboarding: { ...profile.onboarding, moment: 'freelance' },
    }, job).available).toBe(false);
  });

  it('não usa correspondência parcial', () => {
    expect(compareProfileToJob({
      ...profile,
      featuredSkills: ['Java'],
    }, {
      applicationPreparation: { requirements: [{ text: 'JavaScript' }] },
    }).matched).toHaveLength(0);
  });

  it('compara requisitos com o conteúdo completo do perfil', () => {
    const result = compareProfileToJob({
      ...profile,
      featuredSkills: ['Inglês'],
      skills: '',
      summary: 'Experiência com acessibilidade e testes de interface',
    }, {
      applicationPreparation: {
        requirements: [{ text: 'acessibilidade' }, { text: 'Python' }],
      },
    });
    expect(result.matched.map((item) => item.requirement)).toEqual(['acessibilidade']);
    expect(result.missing.map((item) => item.requirement)).toEqual(['Python']);
  });

  it('prioriza vagas comunitárias próximas às habilidades em destaque', () => {
    const ranked = rankJobsForProfile([
      { id: 'other', source: 'community', title: 'Analista', category: 'Administração' },
      { id: 'near', source: 'community', title: 'Desenvolvedor React', category: 'Tecnologia' },
    ], profile);

    expect(ranked.map((job) => job.id)).toEqual(['near', 'other']);
  });
});
