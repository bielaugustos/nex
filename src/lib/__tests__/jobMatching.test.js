import { describe, expect, it } from 'vitest';
import { compareProfileToJob, extractJobRequirements } from '../jobMatching.js';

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

  it('não infere requisitos da descrição', () => {
    expect(extractJobRequirements({ description: 'React' })).toEqual([]);
  });

  it('não calcula porcentagem sem requisitos', () => {
    expect(compareProfileToJob(profile, {}).percent).toBeNull();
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
});
