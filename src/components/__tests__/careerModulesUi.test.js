// @vitest-environment happy-dom
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { describe, expect, it, beforeEach } from 'vitest';
import CareerPlanCard from '../../features/diary/CareerPlanCard.jsx';
import ExplorationGuide from '../../features/habits/ExplorationGuide.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const put = (key, value) => localStorage.setItem(`nexo_${key}`, JSON.stringify(value));
const mount = async (element) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => { root.render(element); });
  return host;
};
const independent = { onboarding: { moment: 'freelance', area: 'Tecnologia', role: 'Desenvolvedor', completed: true, details: { firstAction: 'Publicar meu portfólio ou anúncio' } } };
const exploring = { onboarding: { moment: 'nao-sei', area: 'Saúde', role: '', completed: true, details: { interest: 'Cuidar e ajudar pessoas', nextAction: 'Pesquisar formações' } } };

beforeEach(() => { localStorage.clear(); document.body.innerHTML = ''; });

describe('cards de jornada', () => {
  it('plano aparece só para o independente e adiciona nota', async () => {
    put('professional-profile', independent);
    let entries = [];
    const host = await mount(React.createElement(CareerPlanCard, { setEntries: (fn) => { entries = fn(entries); }, setPlanItems: () => {}, onNotice: () => {} }));
    expect(host.textContent).toContain('Publicar meu portfólio ou anúncio');
    await act(async () => { host.querySelector('.career-plan-head').click(); });
    const buttons = host.querySelectorAll('.career-plan-body li button');
    expect(buttons).toHaveLength(3);
    await act(async () => { buttons[1].click(); });
    expect(entries).toHaveLength(1);
    expect(buttons[1].disabled).toBe(true);
  });
  it('não aparece para explorador', async () => {
    put('professional-profile', exploring);
    const host = await mount(React.createElement(CareerPlanCard, { setEntries: () => {}, setPlanItems: () => {} }));
    expect(host.innerHTML).toBe('');
  });
  it('guia do explorador cria deck e mostra progresso', async () => {
    put('professional-profile', exploring);
    let decks = []; let cards = [];
    const Wrapper = () => {
      const [d, setD] = React.useState(decks);
      const [c, setC] = React.useState(cards);
      return React.createElement(ExplorationGuide, { cards: c, setCards: setC, decks: d, setDecks: setD, onNotice: () => {}, onStudy: () => {} });
    };
    const host = await mount(React.createElement(Wrapper));
    expect(host.textContent).toContain('0 de 3');
    await act(async () => { host.querySelector('li button').click(); });
    expect(host.textContent).toContain('1 de 3');
  });
  it('cliques repetidos não duplicam notas, agenda, deck nem tarefas', async () => {
    put('professional-profile', independent);
    let entries = []; let plan = [];
    const card = await mount(React.createElement(CareerPlanCard, {
      setEntries: (fn) => { entries = fn(entries); }, setPlanItems: (fn) => { plan = fn(plan); }, onNotice: () => {},
    }));
    await act(async () => { card.querySelector('.career-plan-head').click(); });
    const buttons = card.querySelectorAll('.career-plan-body li button');
    await act(async () => { [0, 0, 0, 1, 1].forEach((i) => buttons[i].click()); });
    expect(plan).toHaveLength(1);
    expect(entries).toHaveLength(1);

    document.body.innerHTML = '';
    put('professional-profile', exploring);
    let cards = []; let decks = []; let planItems = [];
    const Wrapper = () => {
      const [d, setD] = React.useState(decks);
      const [c, setC] = React.useState(cards);
      cards = c; decks = d;
      return React.createElement(ExplorationGuide, { cards: c, setCards: setC, decks: d, setDecks: setD, onNotice: () => {}, onStudy: () => {} });
    };
    const host = await mount(React.createElement(Wrapper));
    const first = host.querySelector('li button');
    await act(async () => { first.click(); first.click(); first.click(); });
    expect(decks).toHaveLength(1);
    expect(cards.length).toBe(5);
    const task = [...host.querySelectorAll('li button')].find((b) => b.textContent.includes('tarefa'));
    const stored = () => JSON.parse(localStorage.getItem('nexo_plan-items') || '[]');
    await act(async () => { task.click(); task.click(); });
    planItems = stored();
    expect(planItems).toHaveLength(1);
    expect(host.textContent).toContain('2 de 3');
  });
  it('renderiza sem quebrar com props e estado salvos corrompidos', async () => {
    put('professional-profile', exploring);
    put('career-guide', null);
    const guide = await mount(React.createElement(ExplorationGuide, { cards: null, decks: undefined, setCards: () => {}, setDecks: () => {} }));
    expect(guide.textContent).toContain('0 de 3');
    put('professional-profile', independent);
    put('career-plan-card', 'lixo');
    const card = await mount(React.createElement(CareerPlanCard, { setEntries: () => {}, setPlanItems: () => {} }));
    expect(card.querySelector('.career-plan-head').getAttribute('aria-expanded')).toBe('false');
    put('professional-profile', null);
    const none = await mount(React.createElement(CareerPlanCard, { setEntries: () => {}, setPlanItems: () => {} }));
    expect(none.innerHTML).toBe('');
  });
});
