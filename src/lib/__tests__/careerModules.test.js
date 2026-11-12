import { describe, expect, it } from 'vitest';
import {
  careerModulesFor, hasCareerModule, careerShortcut, switchCareerMoment,
  independentSuggestions, planItemFromSuggestion, buildExplorationDeck,
  explorationTask, explorationSteps,
} from '../careerModules.js';
import { normalizeProfessionalProfile, generateCareerSummary } from '../jobRecords.js';

const profile = (moment, details = {}, extra = {}) => normalizeProfessionalProfile({
  onboarding: { moment, area: 'Tecnologia', role: 'Desenvolvedor', completed: true, details },
  ...extra,
});

const independent = profile('freelance', {
  service: 'Produtos digitais', client: 'Pessoas físicas', channel: 'Redes sociais e portfólio',
  offer: 'Diagnóstico ou conversa inicial', deliverable: 'Um projeto piloto',
  firstAction: 'Publicar meu portfólio ou anúncio',
});
const exploring = profile('nao-sei', {
  interest: 'Cuidar e ajudar pessoas', preference: 'Aprender na prática', nextAction: 'Pesquisar formações',
});

describe('registro de módulos', () => {
  it('cada jornada aponta para uma tab', () => {
    expect(careerModulesFor(profile('crescer')).modules.every((m) => m.tab === 'Vagas')).toBe(true);
    expect(hasCareerModule(independent, 'Notas')).toBe(true);
    expect(hasCareerModule(independent, 'Regras')).toBe(false);
    expect(hasCareerModule(exploring, 'Regras', 'guia-exploracao')).toBe(true);
    expect(careerModulesFor(profile('')).modules).toEqual([]);
  });
  it('atalho só existe fora da jornada de vagas', () => {
    expect(careerShortcut(independent).tab).toBe('Notas');
    expect(careerShortcut(exploring).tab).toBe('Regras');
    expect(careerShortcut(profile('crescer'))).toBeNull();
  });
});

describe('switchCareerMoment', () => {
  it('descarta detalhes e resumo automático da jornada anterior', () => {
    const auto = { ...independent, summary: generateCareerSummary(independent) };
    const next = switchCareerMoment(auto, 'nao-sei');
    expect(next.onboarding.moment).toBe('nao-sei');
    expect(Object.values(next.onboarding.details).every((v) => v === '')).toBe(true);
    expect(next.summary).toBe('');
  });
  it('preserva resumo escrito pelo usuário', () => {
    const custom = { ...independent, summary: 'Meu texto próprio.' };
    expect(switchCareerMoment(custom, 'nao-sei').summary).toBe('Meu texto próprio.');
  });
  it('mantém detalhes ao escolher o mesmo momento', () => {
    expect(switchCareerMoment(independent, 'freelance').onboarding.details.offer).toBe('Diagnóstico ou conversa inicial');
  });
  it('limpa detalhes ao ir para emprego', () => {
    expect(Object.values(switchCareerMoment(exploring, 'crescer').onboarding.details).every((v) => v === '')).toBe(true);
  });
});

describe('sugestões do independente', () => {
  it('no máximo 3, com ação direta', () => {
    const list = independentSuggestions(independent, '2026-11-09');
    expect(list).toHaveLength(3);
    expect(list.map((s) => s.kind)).toEqual(['agenda', 'nota', 'nota']);
  });
  it('a ação da agenda vira uma tarefa válida amanhã', () => {
    const item = planItemFromSuggestion(independentSuggestions(independent, '2026-11-09')[0]);
    expect(item.date).toBe('2026-11-10');
    expect(item.title).toBe('Publicar meu portfólio ou anúncio');
  });
  it('sem plano independente não há sugestões', () => {
    expect(independentSuggestions(exploring)).toEqual([]);
  });
});

describe('guia do explorador', () => {
  it('monta deck e cartões coerentes com o interesse', () => {
    const { deck, cards } = buildExplorationDeck(exploring);
    expect(deck.name).toBe('guia · cuidar e ajudar pessoas');
    expect(cards.length).toBeGreaterThanOrEqual(5);
    expect(cards.every((card) => card.deckId === deck.id)).toBe(true);
  });
  it('tarefa do experimento é válida', () => {
    const task = explorationTask(exploring, '2026-11-09');
    expect(task.title).toBe('Experimento: Pesquisar formações');
    expect(task.date).toBe('2026-11-11');
  });
  it('progresso dos passos', () => {
    expect(explorationSteps(exploring, {}).doneCount).toBe(0);
    const some = explorationSteps(exploring, { deckCreated: true, reviewed: 5 });
    expect(some.doneCount).toBe(2);
    expect(some.complete).toBe(false);
    expect(explorationSteps(exploring, { deckCreated: true, reviewed: 9, taskCreated: true }).complete).toBe(true);
  });

  it('perfis corrompidos ou parciais não quebram as funções do módulo', () => {
    const broken = [null, undefined, 'x', 7, [], { onboarding: null }, { onboarding: 'x' },
      { onboarding: { moment: 5, details: 'x' }, summary: 42 }, { onboarding: { moment: 'freelance', details: null } }];
    broken.forEach((value) => {
      expect(() => careerShortcut(value)).not.toThrow();
      expect(() => independentSuggestions(value)).not.toThrow();
      expect(() => explorationSteps(value, null)).not.toThrow();
      const next = switchCareerMoment(value, 'nao-sei');
      expect(next.onboarding.moment).toBe('nao-sei');
      expect(typeof next.summary).toBe('string');
    });
    expect(independentSuggestions(null)).toEqual([]);
    expect(careerShortcut(null)).toBeNull();
  });

  it('troca de momento preserva resumo escrito e remove só o resumo automático', () => {
    const own = { ...independent, summary: 'Meu texto próprio' };
    expect(switchCareerMoment(own, 'nao-sei').summary).toBe('Meu texto próprio');
    const auto = { ...independent, summary: generateCareerSummary(independent) };
    expect(switchCareerMoment(auto, 'nao-sei').summary).toBe('');
    const again = switchCareerMoment(switchCareerMoment(independent, 'nao-sei'), 'nao-sei');
    expect(again.onboarding.moment).toBe('nao-sei');
    expect(again.onboarding.details.service).toBe('');
  });
});
