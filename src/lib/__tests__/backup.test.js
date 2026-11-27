import { describe, it, expect } from 'vitest';
import {
  buildBackup, clearNexoData, restoreBackup, validateBackup,
} from '../backup.js';

const makeStore = (entries = {}) => {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
};

describe('backup NEXO', () => {
  it('exporta e importa dados compatíveis', () => {
    const original = makeStore({
      nexo_sessions: JSON.stringify([{ id: 1, rating: null }]),
      'nexo_rule-events': JSON.stringify([{ id: 'event-1', status: 'shown' }]),
      'nexo_cycle-history': JSON.stringify([{ id: 'focus-1', type: 'focus', status: 'completed' }]),
    });
    const backup = buildBackup(original);
    expect(backup.data['rule-events']).toEqual([{ id: 'event-1', status: 'shown' }]);
    expect(backup.data['cycle-history']).toEqual([{ id: 'focus-1', type: 'focus', status: 'completed' }]);
    const target = makeStore();
    restoreBackup(backup, target);
    expect(JSON.parse(target.getItem('nexo_sessions'))[0].rating).toBeNull();
    expect(JSON.parse(target.getItem('nexo_rule-events'))[0].id).toBe('event-1');
    expect(JSON.parse(target.getItem('nexo_cycle-history'))[0].id).toBe('focus-1');
  });

  it('preserva tarefas persistidas pelo hook escopado', () => {
    const source = makeStore({
      nexo_tasks: JSON.stringify([{ id: 'task-1', title: 'Estudar', status: 'pending' }]),
    });
    const target = makeStore();

    restoreBackup(buildBackup(source), target);

    expect(JSON.parse(target.getItem('nexo_tasks'))).toEqual([
      { id: 'task-1', title: 'Estudar', status: 'pending' },
    ]);
  });

  it('inclui acompanhamentos privados da comunidade no backup', () => {
    const source = makeStore({
      'nexo_job-community-tracking-34_99': JSON.stringify({
        'post-1': { id: 'post-1', stage: 'Entrevista' },
      }),
    });

    const target = makeStore();
    restoreBackup(buildBackup(source), target);

    expect(JSON.parse(target.getItem('nexo_job-community-tracking-34_99')))
      .toEqual({
        'post-1': { id: 'post-1', stage: 'Entrevista' },
      });
  });

  it('rejeita arquivos não reconhecidos sem escrever', () => {
    const target = makeStore();
    expect(() => restoreBackup({ app: 'outro', data: {} }, target)).toThrow();
    expect(target.getItem('nexo_sessions')).toBeNull();
  });

  it('rejeita estruturas erradas', () => {
    expect(() => validateBackup({ app: 'nexo', version: 1, data: { sessions: {} } })).toThrow();
  });

  it('preserva a visualização escolhida para novo foco', () => {
    const source = makeStore({ 'nexo_new-focus-presentation': JSON.stringify('drawer') });
    const target = makeStore();

    restoreBackup(buildBackup(source), target);

    expect(JSON.parse(target.getItem('nexo_new-focus-presentation'))).toBe('drawer');
    expect(() => validateBackup({
      app: 'nexo',
      version: 1,
      data: { 'new-focus-presentation': 'lateral' },
    })).toThrow();
  });

  it('preserva preferências e estados adicionados após releases anteriores', () => {
    const source = makeStore({
      'nexo_feedback-360': JSON.stringify({ answers: { clarity: 4 } }),
      'nexo_career-plan-card': JSON.stringify({ open: true, done: ['passo-1'], dismissed: false }),
      'nexo_career-guide': JSON.stringify({ taskCreated: true, dismissed: false }),
      'nexo_focus-progress-view': JSON.stringify('duration'),
      'nexo_diary-calendar-view': JSON.stringify('week'),
      'nexo_rules-flashcards-enabled': JSON.stringify(true),
      'nexo_rules-last-module': JSON.stringify('cycles'),
      'nexo_focus-organization-hidden-cards': JSON.stringify(['foco']),
      'nexo_job-observability-local-v1': JSON.stringify([{ id: 'evento-1' }]),
    });
    const target = makeStore();

    restoreBackup(buildBackup(source), target);

    expect(JSON.parse(target.getItem('nexo_feedback-360')).answers.clarity).toBe(4);
    expect(JSON.parse(target.getItem('nexo_career-plan-card')).done).toEqual(['passo-1']);
    expect(JSON.parse(target.getItem('nexo_focus-progress-view'))).toBe('duration');
    expect(JSON.parse(target.getItem('nexo_diary-calendar-view'))).toBe('week');
    expect(JSON.parse(target.getItem('nexo_rules-flashcards-enabled'))).toBe(true);
    expect(JSON.parse(target.getItem('nexo_rules-last-module'))).toBe('cycles');
    expect(JSON.parse(target.getItem('nexo_focus-organization-hidden-cards'))).toEqual(['foco']);
    expect(JSON.parse(target.getItem('nexo_job-observability-local-v1'))).toEqual([{ id: 'evento-1' }]);
  });

  it('preserva a meta diária de foco e rejeita valores inválidos', () => {
    const target = makeStore();
    restoreBackup(buildBackup(makeStore({ 'nexo_focus-daily-goal': JSON.stringify(180) })), target);
    expect(JSON.parse(target.getItem('nexo_focus-daily-goal'))).toBe(180);
    [10, 900, 90.5, '120'].forEach((value) => {
      expect(() => validateBackup({ app: 'nexo', version: 1, data: { 'focus-daily-goal': value } })).toThrow();
    });
  });

  it('rejeita histórico de regras em formato inválido', () => {
    expect(() => validateBackup({
      app: 'nexo',
      version: 1,
      data: { 'rule-events': {} },
    })).toThrow();
  });

  it('não exporta silenciosamente dados locais corrompidos', () => {
    const store = makeStore({ nexo_jobs: '{quebrado' });

    expect(() => buildBackup(store)).toThrow(/jobs/);
  });

  it('recusa backup com chaves desconhecidas e arquivos acima do limite', () => {
    expect(() => validateBackup({
      app: 'nexo',
      version: 1,
      data: { 'chave-estranha': [] },
    })).toThrow(/Chave desconhecida/);

    expect(() => validateBackup({
      app: 'nexo',
      version: 1,
      data: { 'professional-profile': { summary: 'x'.repeat(5_000_001) } },
    })).toThrow(/5 MB/);
  });

  it('restaura os dados anteriores se uma escrita falhar', () => {
    const store = makeStore({
      nexo_jobs: '[{"id":"anterior"}]',
      nexo_sessions: '[]',
    });
    const setOriginal = store.setItem;
    let failed = false;
    store.setItem = (key, value) => {
      if (key === 'nexo_sessions' && !failed) {
        failed = true;
        throw new Error('QuotaExceeded');
      }
      setOriginal(key, value);
    };

    expect(() => restoreBackup({
      app: 'nexo',
      version: 1,
      data: { jobs: [{ id: 'novo' }], sessions: [{ id: 1 }] },
    }, store)).toThrow('QuotaExceeded');
    expect(JSON.parse(store.getItem('nexo_jobs'))).toEqual([{ id: 'anterior' }]);
    expect(store.getItem('nexo_sessions')).toBe('[]');
  });

  it('informa quando a recuperação também falha', () => {
    const store = makeStore({
      nexo_jobs: '[{"id":"anterior"}]',
      nexo_sessions: '[]',
    });
    const setOriginal = store.setItem;
    store.setItem = (key, value) => {
      if (key === 'nexo_sessions' || (key === 'nexo_jobs' && value.includes('anterior'))) {
        throw new Error('QuotaExceeded');
      }
      setOriginal(key, value);
    };

    expect(() => restoreBackup({
      app: 'nexo',
      version: 1,
      data: { jobs: [{ id: 'novo' }], sessions: [{ id: 1 }] },
    }, store)).toThrow(/recuperação dos dados anteriores/);
  });

  it('preserva campos extras existentes em perfis e candidaturas', () => {
    const original = makeStore({
      'nexo_professional-profile': JSON.stringify({
        name: 'Ana',
        onboarding: { momento: 'crescer' },
        skills: 'React',
      }),
      nexo_jobs: JSON.stringify([{
        id: 'v1',
        source: 'community',
        applicationPreparation: { resume: 'texto' },
        applicationEvents: [{ stage: 'Entrevista', details: 'agendada' }],
      }]),
    });
    const restored = makeStore();

    restoreBackup(buildBackup(original), restored);

    expect(JSON.parse(restored.getItem('nexo_professional-profile')).onboarding.momento)
      .toBe('crescer');
    expect(JSON.parse(restored.getItem('nexo_jobs'))[0].applicationPreparation.resume)
      .toBe('texto');
    expect(JSON.parse(restored.getItem('nexo_jobs'))[0].applicationEvents[0].stage)
      .toBe('Entrevista');
  });

  it('aceita histórico de regras e modos de foco como listas', () => {
    expect(validateBackup({
      app: 'nexo',
      version: 1,
      data: {
        'rule-events': [{ id: 'event-1' }],
        'focus-modes': [{ id: 'mode-1' }],
      },
    })).toEqual({
      'rule-events': [{ id: 'event-1' }],
      'focus-modes': [{ id: 'mode-1' }],
    });

    });

    it('aceita perfil profissional como objeto', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'professional-profile': { name: 'Ana', skills: 'React' },
        },
      })).toEqual({
        'professional-profile': { name: 'Ana', skills: 'React' },
      });
    });

    it('aceita rotinas personalizadas como lista', () => {
    expect(validateBackup({
      app: 'nexo',
      version: 1,
      data: {
        'custom-routines': [{
          id: 'routine-1',
          name: 'Minha rotina',
          focusMinutes: 30,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          focusCount: 3,
        }],
      },
    })).toEqual({
      'custom-routines': [{
        id: 'routine-1',
        name: 'Minha rotina',
        focusMinutes: 30,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        focusCount: 3,
      }],
    });
    });

    it('aceita atividades planejadas como lista', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'plan-items': [{
            id: 'plan-1',
            title: 'Estudar React',
            date: '2026-10-17',
            targetMinutes: 40,
            priority: 'alta',
            completed: false,
          }],
        },
      })).toEqual({
        'plan-items': [{
          id: 'plan-1',
          title: 'Estudar React',
          date: '2026-10-17',
          targetMinutes: 40,
          priority: 'alta',
          completed: false,
        }],
      });
    });

    it('preserva estilos laterais dos blocos ao exportar e restaurar atividades', () => {
      const source = makeStore({
        'nexo_plan-items': JSON.stringify([{
          id: 'plan-1',
          title: 'Notas coloridas',
          notes: 'Texto',
          noteBlockStyles: [{
            type: 'p',
            content: 'Texto',
            textColor: '#ef4444',
            backgroundColor: '#2d2443',
            fontSize: 28,
            fontFamily: 'dm-sans',
          }],
        }]),
      });
      const target = makeStore();

      restoreBackup(buildBackup(source), target);

      expect(JSON.parse(target.getItem('nexo_plan-items'))).toEqual([{
        id: 'plan-1',
        title: 'Notas coloridas',
        notes: 'Texto',
        noteBlockStyles: [{
          type: 'p',
          content: 'Texto',
          textColor: '#ef4444',
          backgroundColor: '#2d2443',
          fontSize: 28,
          fontFamily: 'dm-sans',
        }],
      }]);
    });

    it('aceita entradas do Diário como lista', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'diary-entries': [{
            id: 'entry-1',
            title: 'Ideia',
            body: 'Texto',
            createdAt: 100,
            updatedAt: 100,
          }],
        },
      })).toEqual({
        'diary-entries': [{
          id: 'entry-1',
          title: 'Ideia',
          body: 'Texto',
          createdAt: 100,
          updatedAt: 100,
        }],
      });
    });

    it('aceita histórico de ciclos como lista', () => {
      expect(validateBackup({
        app: 'nexo',
        version: 1,
        data: {
          'cycle-history': [{
            id: 'break-1',
            type: 'break',
            status: 'completed',
          }],
        },
      })).toEqual({
        'cycle-history': [{
          id: 'break-1',
          type: 'break',
          status: 'completed',
        }],
      });
    });

  it('remove somente os dados do NEXO', () => {
    const store = makeStore({
      nexo_sessions: '[]',
      nexo_rules: '[]',
      outra_aplicacao: 'preservar',
    });

    clearNexoData(store);

    expect(store.getItem('nexo_sessions')).toBeNull();
    expect(store.getItem('nexo_rules')).toBeNull();
    expect(store.getItem('outra_aplicacao')).toBe('preservar');
  });

  it('remove dados pessoais e preserva vagas do banco local', () => {
    const store = makeStore({
      nexo_rules: '[]',
      nexo_sessions: '[]',
      'nexo_professional-profile': '{}',
      nexo_jobs: JSON.stringify([
        { id: 'manual-1', source: 'manual', title: 'Minha vaga' },
        { id: 'community-1', source: 'community', title: 'Vaga compartilhada' },
      ]),
    });

    clearNexoData(store);

    expect(store.getItem('nexo_rules')).toBeNull();
    expect(store.getItem('nexo_sessions')).toBeNull();
    expect(store.getItem('nexo_professional-profile')).toBeNull();
    expect(JSON.parse(store.getItem('nexo_jobs'))).toEqual([
      { id: 'community-1', source: 'community', title: 'Vaga compartilhada' },
    ]);
  });
});
