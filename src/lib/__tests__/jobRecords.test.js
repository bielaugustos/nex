import { describe, expect, it } from 'vitest';
import {
  createJob, editJob, filterJobs, normalizePreparation, savePreparation, setPreparationReviewed,
  normalizeProfessionalProfile, profileResumeText, validateJob, validateProfessionalProfile,
  branchSteps, generateCareerSummary, independentActionPlan, normalizeCareerDetails,
  careerJourney, resumeRequirements, canAccessJobPortal,
  isApplicationRecord, isCommunityJob, isTrackableJob, jobLabel,
} from '../jobRecords.js';

describe('cadastro de oportunidades', () => {
  const data = {
    title: ' Front-End Jr ',
    company: ' Empresa ',
    url: 'https://example.com/vaga',
    category: 'Tecnologia',
    modality: 'Remoto',
  };

  it('exige cargo e empresa', () => {
    expect(() => validateJob({ title: 'x' })).toThrow();
    expect(() => validateJob({ company: 'x' })).toThrow();
  });

  it('aceita apenas URLs http(s)', () => {
    expect(() => validateJob({ ...data, url: 'javascript:alert(1)' })).toThrow();
  });

  it('cria e atualiza sem trocar id', () => {
    const job = createJob(data, 100, 'id1');
    expect(job.source).toBe('manual');
    expect(job.title).toBe('Front-End Jr');
    const updated = editJob(job, { ...data, title: 'Dev React' }, 200);
    expect(updated.id).toBe('id1');
    expect(updated.updatedAt).toBe(200);
  });

  it('diferencia oportunidades próprias, compartilhadas e exemplos', () => {
    const shared = createJob({ ...data, source: 'community' }, 100, 'shared-1');
    const example = { ...data, source: 'seed', id: 'example-1' };
    expect(isCommunityJob(shared)).toBe(true);
    expect(isTrackableJob(shared)).toBe(true);
    expect(jobLabel(shared)).toBe('Compartilhada');
    expect(jobLabel(example)).toBe('Exemplo');
  });

  it('filtra sem modificar o array original', () => {
    const jobs = [
      createJob(data, 1, 'a'),
      createJob({ title: 'Operador', company: 'B', category: 'Logística' }, 2, 'b'),
    ];
    expect(filterJobs(jobs, { category: 'Tecnologia' })).toHaveLength(1);
    expect(filterJobs(jobs, { query: 'operador' })[0].id).toBe('b');
    expect(jobs).toHaveLength(2);
  });

  it('filtra por origem própria ou compartilhada', () => {
    const jobs = [
      createJob(data, 1, 'manual-1'),
      createJob({ ...data, source: 'community' }, 2, 'community-1'),
    ];
    expect(filterJobs(jobs, { source: 'manual' }).map((job) => job.id)).toEqual(['manual-1']);
    expect(filterJobs(jobs, { source: 'community' }).map((job) => job.id)).toEqual(['community-1']);
    expect(filterJobs(jobs, { source: 'Todas' })).toHaveLength(2);
    expect(filterJobs(jobs, { source: 'community', category: 'Tecnologia' })).toHaveLength(1);
    expect(filterJobs(jobs, { source: '', category: '' })).toHaveLength(2);
  });

  it('não inclui exemplos nos filtros de situação da candidatura', () => {
    const jobs = [
      { ...createJob({ ...data, source: 'community' }, 1, 'tracked'), status: 'Entrevista' },
      { ...data, id: 'example', source: 'seed' },
    ];
    expect(filterJobs(jobs, { status: 'Entrevista' }).map((job) => job.id)).toEqual(['tracked']);
  });

  it('reconhece histórico antigo como registro acompanhado', () => {
    expect(isApplicationRecord({
      source: 'manual',
      applicationEvents: [{ kind: 'stage', stage: 'Encerrada' }],
    })).toBe(true);
  });

  it('salva preparação e requisitos sem alterar a etapa', () => {
    const job = createJob({ ...data, status: 'Interesse' }, 1, 'prep-1');
    const prepared = savePreparation(job, {
      resume: 'CV adaptado',
      coverLetter: 'Carta específica',
      requirements: [{ id: 'req-1', text: 'React', done: true }],
    }, 2);

    expect(prepared.status).toBe('Interesse');
    expect(normalizePreparation(prepared).requirements[0].done).toBe(true);
  });

  it('marca revisão explicitamente e invalida o selo quando o conteúdo muda', () => {
    const job = createJob(data, 1, 'prep-2');
    const saved = savePreparation(job, { resume: 'CV', coverLetter: 'Carta' }, 2);
    const reviewed = setPreparationReviewed(saved, true, 3);
    const changed = savePreparation(reviewed, { resume: 'CV novo', coverLetter: 'Carta' }, 4);

    expect(normalizePreparation(reviewed).reviewed).toBe(true);
    expect(normalizePreparation(changed).reviewed).toBe(false);
  });

  it('impede preparação em vaga de exemplo e revisão incompleta', () => {
    expect(() => savePreparation({ source: 'seed' }, {
      resume: 'CV',
      coverLetter: 'Carta',
    })).toThrow();

    const job = createJob(data, 1, 'prep-3');
    expect(() => setPreparationReviewed(job, true)).toThrow();
  });

  it('aceita currículo anexado e limita requisitos a três', () => {
    const job = createJob(data, 1, 'prep-4');
    const prepared = savePreparation(job, {
      resumeFile: {
        name: 'curriculo.pdf',
        type: 'application/pdf',
        size: 12,
        data: 'data:application/pdf;base64,AA==',
      },
      coverLetter: 'Carta',
      requirements: [
        { id: '1', text: 'React' },
        { id: '2', text: 'JavaScript' },
        { id: '3', text: 'Testes' },
      ],
    }, 2);

    expect(normalizePreparation(prepared).resumeFile.name).toBe('curriculo.pdf');
    expect(() => savePreparation(job, {
      coverLetter: 'Carta',
      requirements: [
        { id: '1', text: 'A' },
        { id: '2', text: 'B' },
        { id: '3', text: 'C' },
        { id: '4', text: 'D' },
      ],
    })).toThrow('Limite de requisitos excedido.');
  });

  it('normaliza o perfil e monta texto reutilizável', () => {
    const profile = normalizeProfessionalProfile({
      name: 'Ana',
      skills: 'React',
      ignored: 'não persistir',
    });

    expect(profile.ignored).toBeUndefined();
    expect(profileResumeText(profile)).toContain('COMPETÊNCIAS\nReact');
    expect(() => validateProfessionalProfile({ name: 'a'.repeat(121) })).toThrow();
  });

  it('preserva dados legados e limita habilidades em destaque', () => {
    const profile = normalizeProfessionalProfile({
      name: 'Ana',
      skills: 'React, JavaScript, Figma, Excel',
      experience: 'Loja',
      onboarding: { area: 'Tecnologia', role: 'QA' },
    });

    expect(profile.experience).toBe('Loja');
    expect(profile.featuredSkills).toEqual(['React', 'JavaScript', 'Figma']);
    expect(profileResumeText(profile)).toContain('QA');
  });

  it('normaliza ramificações do onboarding sem criar outra chave', () => {
    const profile = normalizeProfessionalProfile({
      onboarding: {
        moment: 'freelance',
        details: { service: 'Produtos digitais' },
      },
    });

    expect(branchSteps('freelance').map((step) => step.key)).toEqual([
      'service', 'client', 'channel', 'offer', 'deliverable', 'firstAction',
    ]);
    expect(branchSteps('nao-sei').map((step) => step.key)).toEqual(['interest', 'preference', 'nextAction']);
    expect(branchSteps('crescer')).toEqual([]);
    expect(normalizeCareerDetails(profile.onboarding.details).service).toBe('Produtos digitais');
    expect(generateCareerSummary(profile)).toContain('público a definir');
  });

  it('permite explorar possibilidades sem cargo', () => {
    const profile = normalizeProfessionalProfile({
      onboarding: {
        moment: 'nao-sei',
        area: 'Educação',
        details: { nextAction: 'Testar uma atividade' },
      },
    });

    expect(generateCareerSummary(profile)).toContain('Testar uma atividade');
  });

  it('expande o plano independente sem alterar exploração', () => {
    const profile = normalizeProfessionalProfile({
      onboarding: {
        moment: 'freelance',
        area: 'Tecnologia',
        details: {
          service: 'Produtos digitais',
          client: 'Pequenas empresas',
          channel: 'Portfólio',
          offer: 'Projeto sob orçamento',
          deliverable: 'Um projeto piloto',
          firstAction: 'Criar um exemplo do meu trabalho',
        },
      },
    });

    expect(branchSteps('freelance').map((step) => step.key)).toEqual([
      'service', 'client', 'channel', 'offer', 'deliverable', 'firstAction',
    ]);
    expect(independentActionPlan(profile).firstAction).toBe('Criar um exemplo do meu trabalho');
    expect(generateCareerSummary(profile)).toContain('Oferta inicial: Projeto sob orçamento.');
    expect(independentActionPlan({ onboarding: { moment: 'crescer' } })).toBeNull();
  });

  it('separa as jornadas e libera vagas apenas com currículo completo', () => {
    expect(careerJourney({})).toBe('onboarding');
    expect(careerJourney({ onboarding: { moment: 'freelance' } })).toBe('independent');
    expect(careerJourney({ onboarding: { moment: 'nao-sei' } })).toBe('exploration');

    const incomplete = normalizeProfessionalProfile({
      name: 'Ana',
      email: 'ana@example.com',
      summary: 'Resumo',
      onboarding: { moment: 'crescer', area: 'Tecnologia', role: 'Desenvolvedora', completed: true },
      featuredSkills: ['JavaScript'],
    });
    expect(resumeRequirements(incomplete).find((item) => item.key === 'experience').complete).toBe(false);
    expect(canAccessJobPortal(incomplete)).toBe(false);

    const complete = normalizeProfessionalProfile({
      ...incomplete,
      experience: 'Projeto voluntário de desenvolvimento',
      education: 'Curso técnico',
    });
    expect(canAccessJobPortal(complete)).toBe(true);
  });
});
