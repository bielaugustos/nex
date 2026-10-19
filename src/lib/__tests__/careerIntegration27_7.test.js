import { describe, expect, it } from 'vitest';
import {
  canAccessJobPortal, createJob, editJob, isTrackableJob, savePreparation, setPreparationReviewed,
} from '../jobRecords.js';
import { compareProfileToJob } from '../jobMatching.js';
import { addApplicationNote, changeStage, pipelineCounts } from '../applicationTracking.js';
import { buildBackup, restoreBackup } from '../backup.js';

const complete = (moment = 'mudar-area') => ({
  name: 'Pessoa de teste',
  email: 'teste@example.com',
  summary: 'Profissional em transição',
  experience: 'Projetos pessoais',
  education: 'Formação registrada',
  featuredSkills: ['React', 'JavaScript'],
  compatibilityConsent: true,
  onboarding: {
    moment,
    area: 'Tecnologia',
    role: 'Desenvolvedor',
    completed: true,
  },
});

const community = (requirements = []) => ({
  id: 'community-1',
  source: 'community',
  title: 'Desenvolvedor',
  company: 'Empresa',
  status: 'Interesse',
  applicationPreparation: {
    requirements: requirements.map((text, index) => ({
      id: String(index),
      text,
      done: false,
    })),
  },
});

const own = () => createJob({ title: 'Anúncio próprio', company: 'Minha empresa' }, 1, 'manual-1');

const store = (initial = {}) => {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
};

describe('Etapa 27.7 — jornadas completas', () => {
  it.each(['primeiro-emprego', 'mudar-area', 'crescer'])(
    'libera portal somente com currículo completo (%s)',
    (moment) => {
      expect(canAccessJobPortal(complete(moment))).toBe(true);
      expect(canAccessJobPortal({ ...complete(moment), email: '', phone: '' })).toBe(false);
      expect(canAccessJobPortal({ ...complete(moment), experience: '' })).toBe(false);
      expect(canAccessJobPortal({
        ...complete(moment),
        onboarding: { ...complete(moment).onboarding, completed: false },
      })).toBe(false);
    },
  );

  it.each(['freelance', 'nao-sei'])(
    'não oferece portal na jornada %s',
    (moment) => {
      const profile = complete(moment);
      expect(canAccessJobPortal(profile)).toBe(false);
      expect(compareProfileToJob(profile, community(['React'])).available).toBe(false);
    },
  );

  it('não transforma anúncio próprio em candidatura após edição', () => {
    const ad = own();

    expect(editJob(ad, {
      title: 'Novo anúncio',
      company: 'Minha empresa',
      source: 'community',
    }, 3).source).toBe('manual');
    expect(isTrackableJob(ad)).toBe(false);
    expect(() => changeStage(ad, 'Entrevista')).toThrow();
    expect(() => addApplicationNote(ad, 'Contato')).toThrow();
    expect(() => savePreparation(ad, { resume: 'Currículo', coverLetter: 'Carta' })).toThrow();
    expect(() => setPreparationReviewed(ad, true)).toThrow();
  });

  it('permite acompanhar vaga da comunidade sem contar anúncios próprios', () => {
    const changed = changeStage(community(), 'Entrevista', 'Conversa', 10, 'event-1');
    expect(changed.applicationEvents[0].stage).toBe('Entrevista');

    const counts = pipelineCounts([changed, { ...own(), status: 'Entrevista' }]);
    expect(counts.find((item) => item.stage === 'Entrevista').count).toBe(1);
  });

  it('não confunde habilidades parciais com requisito composto', () => {
    const result = compareProfileToJob(
      complete(),
      community(['React e Python', 'JavaScript']),
    );

    expect(result.matched.map((item) => item.requirement)).toEqual(['JavaScript']);
    expect(result.missing.map((item) => item.requirement)).toEqual(['React e Python']);
    expect(result.percent).toBe(50);
  });

  it('preserva perfil e registros em backup e restauração', () => {
    const initial = store({
      'nexo_professional-profile': JSON.stringify(complete()),
      nexo_jobs: JSON.stringify([community(), own()]),
    });
    const backup = buildBackup(initial);
    const target = store();

    restoreBackup(backup, target);

    expect(JSON.parse(target.getItem('nexo_professional-profile')).featuredSkills)
      .toEqual(['React', 'JavaScript']);
    expect(JSON.parse(target.getItem('nexo_jobs')).map((item) => item.source))
      .toEqual(['community', 'manual']);
  });
});
