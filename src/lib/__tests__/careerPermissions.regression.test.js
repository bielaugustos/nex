import { describe, expect, it } from 'vitest';
import { compareProfileToJob } from '../jobMatching.js';
import {
  createJob, editJob, isApplicationRecord, isTrackableJob, savePreparation, setPreparationReviewed,
} from '../jobRecords.js';
import { addApplicationNote, changeStage, pipelineCounts } from '../applicationTracking.js';

const profile = {
  name: 'Pessoa',
  email: 'pessoa@example.com',
  summary: 'Projetos de interface',
  experience: 'Projetos próprios',
  education: 'Curso',
  featuredSkills: ['React'],
  onboarding: {
    moment: 'mudar-area',
    area: 'Tecnologia',
    role: 'Desenvolvedor',
    completed: true,
  },
  compatibilityConsent: true,
};

const jobWithRequirements = (requirements) => ({
  source: 'community',
  applicationPreparation: {
    requirements: requirements.map((text) => ({ text })),
  },
});

describe('Etapa 27.1 — comparação conservadora', () => {
  it('não considera um requisito composto atendido por uma única habilidade', () => {
    const result = compareProfileToJob(profile, jobWithRequirements(['Experiência em React e Python']));

    expect(result.matched).toHaveLength(0);
    expect(result.missing).toHaveLength(1);
  });

  it('não confunde Java com JavaScript ou SQL com NoSQL', () => {
    const result = compareProfileToJob(
      { ...profile, featuredSkills: ['Java', 'SQL'] },
      jobWithRequirements(['JavaScript', 'NoSQL']),
    );

    expect(result.matched).toHaveLength(0);
  });

  it('reconhece habilidade exata e não calcula sem requisitos', () => {
    expect(compareProfileToJob(profile, jobWithRequirements(['React'])).percent).toBe(100);
    expect(compareProfileToJob(profile, jobWithRequirements([])).percent).toBeNull();
  });
});

describe('Etapa 27.2 — separação de papéis', () => {
  const manual = createJob({ title: 'Designer', company: 'Empresa' }, 1, 'manual-1');
  const community = createJob({ title: 'Dev', company: 'Empresa', source: 'community' }, 2, 'community-1');

  it('preserva a origem manual ao editar', () => {
    const edited = editJob(manual, { title: 'Novo', company: 'Empresa', source: 'community' }, 3);

    expect(edited.source).toBe('manual');
    expect(() => editJob(community, { title: 'Novo', company: 'Empresa' })).toThrow();
  });

  it('bloqueia currículo, revisão e acompanhamento na vaga própria publicada', () => {
    const sharedManual = { ...manual, communityVisible: true, status: 'Disponível' };
    expect(isTrackableJob(manual)).toBe(false);
    expect(isTrackableJob(sharedManual)).toBe(false);
    expect(isApplicationRecord(sharedManual)).toBe(false);
    expect(() => savePreparation(sharedManual, { resume: 'CV', coverLetter: 'Carta' })).toThrow();
    expect(() => setPreparationReviewed(sharedManual, false)).toThrow();
    expect(() => changeStage(sharedManual, 'Entrevista')).toThrow();
    expect(() => addApplicationNote(sharedManual, 'Observação')).toThrow();
    expect(() => savePreparation(manual, { resume: 'CV', coverLetter: 'Carta' })).toThrow();
    expect(() => setPreparationReviewed(manual, true)).toThrow();
    expect(() => changeStage(manual, 'Entrevista')).toThrow();
    expect(() => addApplicationNote(manual, 'Observação')).toThrow();
  });

  it('bloqueia acompanhamento para vaga própria compartilhada encerrada', () => {
    const closedSharedManual = { ...manual, communityVisible: true, status: 'Encerrada' };

    expect(isTrackableJob(closedSharedManual)).toBe(false);
    expect(isApplicationRecord(closedSharedManual)).toBe(false);
    expect(() => savePreparation(closedSharedManual, { resume: 'CV' })).toThrow();
    expect(() => setPreparationReviewed(closedSharedManual, true)).toThrow();
    expect(() => changeStage(closedSharedManual, 'Entrevista')).toThrow();
    expect(() => addApplicationNote(closedSharedManual, 'Observação')).toThrow();
  });

  it('mantém candidaturas comunitárias e ignora histórico legado de vagas próprias no funil', () => {
    expect(isTrackableJob(community)).toBe(true);
    expect(changeStage(community, 'Interesse').status).toBe('Interesse');
    expect(pipelineCounts([
      { ...manual, status: 'Entrevista', applicationEvents: [{ stage: 'Entrevista', at: 1 }] },
      { ...manual, communityVisible: true, status: 'Entrevista' },
      { ...community, status: 'Entrevista' },
    ]).find((entry) => entry.stage === 'Entrevista').count).toBe(1);
  });
});
