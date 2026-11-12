import {
  normalizeProfessionalProfile, careerJourney, generateCareerSummary,
  independentActionPlan, branchSteps,
} from './jobRecords.js';
import { createCard, createDeck } from '../models/flashcard.js';
import { createPlanItem, localDate, shiftDate } from '../models/plan.js';

/**
 * Registro de módulos: cada jornada do onboarding decide em qual tab
 * os recursos dela aparecem. As telas só perguntam "qual módulo é meu?".
 */
export const JOURNEY_MODULES = {
  employment: [{ tab: 'Vagas', id: 'curriculo' }, { tab: 'Vagas', id: 'comunidade' }],
  independent: [{ tab: 'Notas', id: 'plano-independente' }],
  exploration: [{ tab: 'Regras', id: 'guia-exploracao' }],
  onboarding: [],
};

export function careerModulesFor(profile) {
  const journey = careerJourney(profile);
  return { journey, modules: JOURNEY_MODULES[journey] || [] };
}

export const hasCareerModule = (profile, tab, id) => careerModulesFor(profile)
  .modules.some((item) => item.tab === tab && (id === undefined || item.id === id));

/** Onde o usuário encontra o conteúdo da jornada dele (atalho na tab Vagas). */
export function careerShortcut(profile) {
  const { journey } = careerModulesFor(profile);
  if (journey === 'independent') return { tab: 'Notas', label: 'Seu plano de atuação está em Notas' };
  if (journey === 'exploration') return { tab: 'Regras', label: 'Seu guia de exploração está em Regras' };
  return null;
}

/**
 * Troca o momento do onboarding sem deixar sobras da jornada anterior.
 * - Detalhes: mantém só as chaves que a nova jornada usa.
 * - Resumo: só é apagado se foi gerado automaticamente (texto idêntico ao sugerido);
 *   um resumo escrito pelo usuário é preservado.
 */
export function switchCareerMoment(draft, momentId) {
  const current = normalizeProfessionalProfile(draft);
  if (current.onboarding.moment === momentId) return current;
  const wasAutoSummary = !current.summary.trim()
    || current.summary.trim() === generateCareerSummary(current).trim();
  const allowed = new Set(branchSteps(momentId).map((item) => item.key));
  const details = Object.fromEntries(
    Object.entries(current.onboarding.details).filter(([key]) => allowed.has(key)),
  );
  const next = {
    ...current,
    summary: wasAutoSummary ? '' : current.summary,
    onboarding: { ...current.onboarding, moment: momentId, details },
  };
  return normalizeProfessionalProfile(next);
}

/* ---------- Notas · jornada independente ---------- */

const trim = (value, max) => String(value || '').trim().slice(0, max);

/** No máximo 3 sugestões, cada uma com ação direta (agenda ou nota). */
export function independentSuggestions(profile, today = localDate()) {
  const plan = independentActionPlan(profile);
  if (!plan) return [];
  const area = normalizeProfessionalProfile(profile).onboarding.role || 'meu trabalho';
  return [
    {
      id: 'primeira-acao',
      kind: 'agenda',
      label: `Agendar: ${plan.firstAction}`,
      item: {
        title: trim(plan.firstAction, 120),
        notes: `Primeira ação do plano de atuação (${area}).`,
        date: shiftDate(today, 1),
        targetMinutes: 45,
        priority: 'alta',
        tags: ['plano'],
      },
    },
    {
      id: 'nota-oferta',
      kind: 'nota',
      label: 'Criar nota: oferta inicial',
      entry: {
        title: 'Minha oferta inicial',
        body: `Serviço/produto: ${plan.service}\nPúblico: ${plan.client}\nOferta inicial: ${plan.offer}\n\nEm uma frase: `,
      },
    },
    {
      id: 'nota-piloto',
      kind: 'nota',
      label: 'Criar nota: roteiro da entrega',
      entry: {
        title: 'Roteiro da entrega inicial',
        body: `Entrega: ${plan.deliverable}\nCanal: ${plan.channel}\n\nPassos:\n1. \n2. \n3. `,
      },
    },
  ];
}

export function planItemFromSuggestion(suggestion) {
  return createPlanItem(suggestion.item);
}

/* ---------- Regras · jornada de exploração ---------- */

const SEEDS = {
  'Criar e desenvolver': [
    ['O que é um protótipo?', 'Versão simples de um produto para testar uma ideia antes de construir de verdade.'],
    ['O que é portfólio?', 'Coleção de trabalhos que mostra o que você sabe fazer.'],
    ['O que é iteração?', 'Repetir o ciclo de criar, testar e melhorar.'],
    ['O que é briefing?', 'Documento curto com objetivo, público e prazo de um projeto.'],
    ['O que é referência visual?', 'Exemplo de trabalho existente usado como inspiração.'],
  ],
  'Resolver problemas': [
    ['O que é causa raiz?', 'A origem real de um problema, e não só o sintoma.'],
    ['O que é um requisito?', 'Algo que a solução precisa cumprir para ser útil.'],
    ['O que é um teste?', 'Verificação de que algo funciona como esperado.'],
    ['O que é depurar (debug)?', 'Procurar e corrigir a origem de um erro.'],
    ['O que é priorizar?', 'Escolher o que resolver primeiro com base no impacto.'],
  ],
  'Cuidar e ajudar pessoas': [
    ['O que é escuta ativa?', 'Ouvir com atenção total, sem interromper, confirmando o que entendeu.'],
    ['O que é empatia?', 'Compreender o que o outro sente a partir da perspectiva dele.'],
    ['O que é acolhimento?', 'Receber alguém com atenção e respeito às suas necessidades.'],
    ['O que é voluntariado?', 'Atividade de ajuda feita por escolha, sem remuneração.'],
    ['O que é ética profissional?', 'Regras de conduta que protegem quem é atendido.'],
  ],
  'Comunicar e ensinar': [
    ['O que é um público-alvo?', 'O grupo de pessoas para quem a mensagem é feita.'],
    ['O que é um plano de aula?', 'Roteiro com objetivo, atividades e avaliação de uma aula.'],
    ['O que é storytelling?', 'Contar uma ideia como história para ser lembrada.'],
    ['O que é feedback?', 'Retorno claro sobre o que está bom e o que pode melhorar.'],
    ['O que é clareza?', 'Dizer o essencial de modo que o outro entenda na primeira leitura.'],
  ],
  'Organizar e analisar': [
    ['O que é uma planilha?', 'Tabela com linhas, colunas e fórmulas para organizar e calcular dados.'],
    ['O que é uma métrica?', 'Número que mede o resultado de algo.'],
    ['O que é um processo?', 'Sequência de passos que leva a um resultado repetível.'],
    ['O que é um indicador?', 'Métrica acompanhada ao longo do tempo para decidir melhor.'],
    ['O que é um cronograma?', 'Plano com tarefas e datas.'],
  ],
  Empreender: [
    ['O que é uma proposta de valor?', 'O motivo pelo qual alguém escolheria o que você oferece.'],
    ['O que é MVP?', 'A versão mínima de um produto, para validar a ideia rápido.'],
    ['O que é um cliente ideal?', 'Perfil de quem mais se beneficia do que você oferece.'],
    ['O que é precificação?', 'Definir quanto cobrar considerando custo, valor e mercado.'],
    ['O que é validação?', 'Confirmar com pessoas reais que a ideia resolve um problema.'],
  ],
};

export const DEFAULT_SEED = SEEDS['Resolver problemas'];

export function explorationDeck(profile) {
  const normalized = normalizeProfessionalProfile(profile);
  const interest = normalized.onboarding.details.interest;
  const area = normalized.onboarding.area;
  const cards = SEEDS[interest] || DEFAULT_SEED;
  const name = trim(interest ? `guia · ${interest.toLocaleLowerCase('pt-BR')}` : `guia · ${area || 'exploração'}`, 40);
  return { name, cards, interest, area };
}

/** Cria o deck e os cartões iniciais (puro: devolve os objetos, quem chama persiste). */
export function buildExplorationDeck(profile, now = new Date()) {
  const seed = explorationDeck(profile);
  const deck = createDeck({
    name: seed.name, sourceLang: 'português', destLang: 'português', id: 'career-guide-deck',
  });
  const cards = seed.cards.map(([front, back]) => createCard({
    front, back, deckId: deck.id, language: 'português', tags: ['exploração'], now,
  }));
  return { deck, cards };
}

export function explorationTask(profile, today = localDate()) {
  const normalized = normalizeProfessionalProfile(profile);
  const action = normalized.onboarding.details.nextAction || 'Testar uma atividade';
  return createPlanItem({
    title: trim(`Experimento: ${action}`, 120),
    notes: `Próximo experimento da sua exploração profissional${normalized.onboarding.area ? ` em ${normalized.onboarding.area}` : ''}.`,
    date: shiftDate(today, 2),
    targetMinutes: 30,
    priority: 'media',
    tags: ['exploração'],
  });
}

/**
 * Estado dos 3 passos do guia a partir de dados reais do app.
 * progress = { deckCreated, reviewed (cartões revisados do deck), taskCreated, dismissed }
 */
export function explorationSteps(profile, progressInput = {}) {
  const progress = progressInput || {};
  const normalized = normalizeProfessionalProfile(profile);
  const { interest, nextAction } = normalized.onboarding.details;
  const steps = [
    { id: 'deck', title: `Criar o deck${interest ? ` “${interest}”` : ''}`, done: Boolean(progress.deckCreated) },
    { id: 'estudar', title: 'Estudar 5 cartões', done: Number(progress.reviewed) >= 5 },
    { id: 'experimento', title: nextAction || 'Planejar seu primeiro experimento', done: Boolean(progress.taskCreated) },
  ];
  const doneCount = steps.filter((step) => step.done).length;
  return {
    steps,
    doneCount,
    complete: doneCount === steps.length,
    dismissed: Boolean(progress.dismissed),
  };
}
