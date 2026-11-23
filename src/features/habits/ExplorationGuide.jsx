import React, { useEffect, useRef } from 'react';
import { Check, Circle } from '@phosphor-icons/react';
import { useStored } from '../../hooks/useStored';
import {
  hasCareerModule, explorationSteps, buildExplorationDeck, explorationTask,
} from '../../lib/careerModules.js';
import { normalizeProfessionalProfile } from '../../lib/jobRecords.js';
import { cardReviews } from '../../models/flashcard.js';
import '../../styles/careerModules.css';

export const GUIDE_DECK_ID = 'career-guide-deck';

/** Tab Regras · jornada de exploração: guia de 3 passos ligado aos flashcards. */
export default function ExplorationGuide({
  cards: cardsProp, setCards, decks: decksProp, setDecks, onStudy, onNotice,
}) {
  const cards = Array.isArray(cardsProp) ? cardsProp.filter(Boolean) : [];
  const decks = Array.isArray(decksProp) ? decksProp.filter(Boolean) : [];
  const [profile] = useStored('professional-profile', normalizeProfessionalProfile({}));
  const [, setPlanItems] = useStored('plan-items', []);
  const [stored, setState] = useStored('career-guide', { taskCreated: false, dismissed: false });
  const state = stored && typeof stored === 'object' ? stored : {};
  const creating = useRef({ deck: false, task: false });
  const deckExists = decks.some((deck) => deck.id === GUIDE_DECK_ID);
  useEffect(() => { creating.current.deck = false; }, [deckExists]);
  useEffect(() => { creating.current.task = false; }, [state.taskCreated]);
  if (!hasCareerModule(profile, 'Regras', 'guia-exploracao') || state.dismissed) return null;

  const deckCreated = decks.some((deck) => deck.id === GUIDE_DECK_ID);
  const reviewed = cards.filter((card) => card.deckId === GUIDE_DECK_ID && cardReviews(card).length > 0).length;
  const guide = explorationSteps(profile, { deckCreated, reviewed, taskCreated: state.taskCreated });
  const details = normalizeProfessionalProfile(profile).onboarding.details;

  const createDeck = () => {
    if (deckCreated || creating.current.deck) return;
    creating.current.deck = true;
    const { deck, cards: seed } = buildExplorationDeck(profile);
    setDecks((current) => (current.some((item) => item.id === deck.id) ? current : [...current, deck]));
    setCards((current) => (current.some((card) => card.deckId === deck.id) ? current : [...current, ...seed]));
    onNotice?.('Deck criado com cartões para começar.');
  };
  const createTask = () => {
    if (state.taskCreated || creating.current.task) return;
    creating.current.task = true;
    try {
      setPlanItems((items) => [explorationTask(profile), ...items]);
      setState((current) => ({ ...current, taskCreated: true }));
      onNotice?.('Experimento adicionado ao planejamento.');
    } catch (error) {
      creating.current.task = false;
      onNotice?.(error?.message || 'Não foi possível criar a tarefa.');
    }
  };

  const actions = {
    deck: guide.steps[0].done ? null : { label: 'criar', run: createDeck },
    estudar: !deckCreated || guide.steps[1].done ? null : { label: 'estudar', run: () => onStudy?.(GUIDE_DECK_ID) },
    experimento: guide.steps[2].done ? null : { label: '→ tarefa', run: createTask },
  };

  if (guide.complete) {
    return (
      <section className="exploration-guide is-complete" aria-label="Guia de exploração">
        <span>guia concluído</span>
        <button type="button" onClick={() => setState((current) => ({ ...current, dismissed: true }))}>ocultar</button>
      </section>
    );
  }

  return (
    <section className="exploration-guide" aria-label="Guia de exploração">
      <header>
        <small>seu guia · {guide.doneCount} de {guide.steps.length}</small>
        <strong>{details.interest || 'Descubra possibilidades'}</strong>
        {details.preference && <p>Como você prefere explorar: {details.preference.toLocaleLowerCase('pt-BR')}.</p>}
      </header>
      <ol>
        {guide.steps.map((step) => {
          const action = actions[step.id];
          return (
            <li key={step.id} className={step.done ? 'is-done' : ''}>
              {step.done ? <Check size={16} weight="bold" aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
              <span>{step.title}</span>
              {action && <button type="button" onClick={action.run}>{action.label}</button>}
            </li>
          );
        })}
      </ol>
      <div className="exploration-guide-bar" aria-hidden="true">
        <i style={{ width: `${(guide.doneCount / guide.steps.length) * 100}%` }} />
      </div>
      <button type="button" className="exploration-guide-dismiss" onClick={() => setState((current) => ({ ...current, dismissed: true }))}>
        dispensar
      </button>
    </section>
  );
}
