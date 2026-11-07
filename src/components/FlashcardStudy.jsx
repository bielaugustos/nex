import React, { useMemo, useState } from 'react';
import { ArrowClockwise, Check, Plus, Trash } from '@phosphor-icons/react';
import Modal from './Modal.jsx';
import '../styles/flashcardStudy.css';

const createCard = ({ front, back, language, deckId, hint = '' }) => ({
  id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  front: front.trim(),
  back: back.trim(),
  language,
  deckId,
  hint: hint.trim(),
  repetitions: 0,
  reviewHistory: [],
});

const normalizeAnswer = (value) => String(value || '')
  .trim()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR');

const cardReviews = (card) => (
  Array.isArray(card.reviewHistory)
    ? card.reviewHistory.filter((review) => review && review.at)
    : []
);

const isSameDay = (first, second = new Date()) => {
  const firstDate = new Date(first);
  return firstDate.toLocaleDateString('pt-BR') === second.toLocaleDateString('pt-BR');
};

const getStats = (cards) => {
  const reviews = cards.flatMap(cardReviews).sort((a, b) => new Date(a.at) - new Date(b.at));
  const correct = reviews.filter((review) => review.correct).length;
  const points = correct * 10;
  let sequence = 0;
  let bestSequence = 0;
  reviews.forEach((review) => {
    sequence = review.correct ? sequence + 1 : 0;
    bestSequence = Math.max(bestSequence, sequence);
  });
  let currentSequence = 0;
  for (let index = reviews.length - 1; index >= 0 && reviews[index].correct; index -= 1) {
    currentSequence += 1;
  }
  const todayReviews = reviews.filter((review) => isSameDay(review.at));
  return {
    points,
    level: Math.floor(points / 100) + 1,
    currentSequence,
    bestSequence,
    correct,
    totalReviews: reviews.length,
    accuracy: reviews.length ? Math.round((correct / reviews.length) * 100) : null,
    todayCorrect: todayReviews.filter((review) => review.correct).length,
    todayTotal: todayReviews.length,
  };
};

export default function FlashcardStudy({
  cards,
  setCards,
  decks = [],
  setDecks,
  disabled = false,
}) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [language, setLanguage] = useState('inglês');
  const [activeDeckId, setActiveDeckId] = useState(decks[0]?.id || '');
  const [newDeckName, setNewDeckName] = useState('');
  const [response, setResponse] = useState('');
  const [flipped, setFlipped] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCardForm, setShowCardForm] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [hint, setHint] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [swappedPreview, setSwappedPreview] = useState(false);
  const [keepCardFormOpen, setKeepCardFormOpen] = useState(true);
  const [batchDraft, setBatchDraft] = useState('');

  React.useEffect(() => {
    if (!decks.some((deck) => deck.id === activeDeckId)) {
      setActiveDeckId(decks[0]?.id || '');
    }
  }, [activeDeckId, decks]);

  const deckCards = useMemo(
    () => cards.filter((card) => card.deckId === activeDeckId),
    [cards, activeDeckId],
  );
  const currentCard = useMemo(
    () => deckCards[currentIndex % Math.max(deckCards.length, 1)],
    [deckCards, currentIndex],
  );
  const stats = useMemo(() => getStats(cards), [cards]);
  const deckStats = useMemo(() => {
    const learned = deckCards.filter((card) => card.repetitions >= 3).length;
    const deckReviews = getStats(deckCards);
    return {
      ...deckReviews,
      learned,
      remaining: Math.max(0, deckCards.length - learned),
    };
  }, [deckCards]);

  React.useEffect(() => {
    setResponse(currentCard?.response || '');
  }, [currentCard]);

  const addCard = (event) => {
    event.preventDefault();
    const newCards = batchMode
      ? batchDraft.split('\n').map((line) => {
        const [batchFront, batchBack] = line.split(/\s*(?:\||\t| - )\s*/);
        return batchFront && batchBack ? createCard({
          front: batchFront,
          back: batchBack,
          language,
          deckId: activeDeckId,
        }) : null;
      }).filter(Boolean)
      : front.trim() && back.trim()
        ? [createCard({ front, back, language, deckId: activeDeckId, hint })]
        : [];
    if (!newCards.length || !activeDeckId) return;
    setCards((previous) => [...previous, ...newCards]);
    setFront('');
    setBack('');
    setHint('');
    setBatchDraft('');
    setFlipped(false);
    if (!keepCardFormOpen) setShowCardForm(false);
  };

  const review = (remembered) => {
    if (!currentCard) return;
    const reviewRecord = { at: new Date().toISOString(), correct: remembered };
    setCards((previous) => previous.map((card) => (
      card.id === currentCard.id
        ? {
          ...card,
          repetitions: card.repetitions + (remembered ? 1 : 0),
          reviewHistory: [...cardReviews(card), reviewRecord].slice(-100),
        }
        : card
    )));
    setCurrentIndex((index) => (index + 1) % deckCards.length);
    setFlipped(false);
  };

  const removeCard = () => {
    if (!currentCard || !globalThis.confirm?.('Excluir este flashcard?')) return;
    setCards((previous) => previous.filter((card) => card.id !== currentCard.id));
    setCurrentIndex((index) => Math.min(index, Math.max(0, deckCards.length - 2)));
    setFlipped(false);
  };

  const resetScore = () => {
    if (!globalThis.confirm?.('Zerar o placar dos flashcards? Os cartões e decks serão mantidos.')) return;
    setCards((previous) => previous.map((card) => ({
      ...card,
      repetitions: 0,
      reviewHistory: [],
    })));
    setCurrentIndex(0);
    setFlipped(false);
  };

  const addDeck = (event) => {
    event.preventDefault();
    const name = newDeckName.trim();
    if (!name || !setDecks) return;
    const deck = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      name,
    };
    setDecks((previous) => [...previous, deck]);
    setActiveDeckId(deck.id);
    setNewDeckName('');
    setCurrentIndex(0);
    setFlipped(false);
  };

  const removeDeck = (deck) => {
    if (!globalThis.confirm?.(`Excluir o deck "${deck.name}" e seus cartões?`)) return;
    const remaining = decks.filter((item) => item.id !== deck.id);
    setDecks(remaining);
    if (deck.id === activeDeckId) {
      setActiveDeckId(remaining[0]?.id || '');
      setCurrentIndex(0);
      setFlipped(false);
    }
    setCards((previous) => previous.filter((card) => card.deckId !== deck.id));
  };

  return (
    <section className="flashcard-study" aria-label="Estudo com flashcards">
      <div className="flashcard-study-heading">
        <div>
          <span className="flashcard-study-kicker">flashcards</span>
          <h2>seu placar</h2>
        </div>
        <div className="flashcard-study-heading-actions">
          <span className="flashcard-study-level">nível {stats.level}</span>
          <button type="button" className="flashcard-study-reset" onClick={resetScore} disabled={disabled}>
            <ArrowClockwise size={13} /> zerar
          </button>
        </div>
      </div>
      <article className="flashcard-study-score">
        <div>
          <strong>{stats.points}</strong>
          <span>pontos</span>
        </div>
        <span>{Math.max(0, 100 - (stats.points % 100))} pts para o nível {stats.level + 1}</span>
        <div className="flashcard-study-progress">
          <span style={{ width: `${stats.points % 100}%` }} />
        </div>
      </article>
      <div className="flashcard-study-metrics">
        <article><span>sequência</span><strong>{stats.currentSequence}</strong></article>
        <article><span>melhor</span><strong>{stats.bestSequence}</strong></article>
        <article><span>precisão</span><strong>{stats.accuracy == null ? '—' : `${stats.accuracy}%`}</strong></article>
        <article><span>hoje</span><strong>{stats.todayCorrect}/{stats.todayTotal}</strong></article>
      </div>
      <div className="flashcard-study-deck-header">
        <span>deck</span>
        <form className="flashcard-study-deck-form" onSubmit={addDeck}>
          <input
            value={newDeckName}
            onChange={(event) => setNewDeckName(event.target.value)}
            placeholder="nome do novo deck"
            aria-label="Nome do novo deck"
            disabled={disabled}
          />
          <button type="submit" disabled={disabled || !newDeckName.trim()}>
            <Plus size={13} /> deck
          </button>
        </form>
      </div>
      <div className="flashcard-study-decks" aria-label="Decks de flashcards">
        {decks.map((deck) => (
          <div className={`flashcard-study-deck-item${deck.id === activeDeckId ? ' is-active' : ''}`} key={deck.id}>
            <button
              type="button"
              className="flashcard-study-deck-select"
              onClick={() => {
                setActiveDeckId(deck.id);
                setCurrentIndex(0);
                setFlipped(false);
              }}
              disabled={disabled}
            >
              <span>{deck.name}</span>
              <small>{cards.filter((card) => card.deckId === deck.id).length}</small>
            </button>
            <button
              type="button"
              className="flashcard-study-deck-delete"
              onClick={() => removeDeck(deck)}
              disabled={disabled}
              aria-label={`Excluir deck ${deck.name}`}
              title="Excluir deck"
            >
              <Trash size={12} />
            </button>
          </div>
        ))}
      </div>
      <div className="flashcard-study-hint">
        <strong>dica: começa com</strong>
        <span>{deckStats.learned} de {deckCards.length} aprendidos</span>
        <span>{deckStats.remaining} restantes</span>
      </div>
      {currentCard && (
        <>
          <button
            type="button"
            className={`flashcard-study-card${flipped ? ' is-flipped' : ''}`}
            onClick={() => setFlipped((value) => !value)}
            aria-label={flipped ? 'Mostrar frente do cartão' : 'Virar cartão'}
            disabled={disabled}
          >
            <span className="flashcard-study-language">{currentCard.language}</span>
            <strong>{flipped ? currentCard.back : currentCard.front}</strong>
            <small>{flipped ? 'tradução' : 'toque para revelar'}</small>
          </button>
          {flipped && (
            <div className={`flashcard-study-comparison${response.trim() && normalizeAnswer(response) === normalizeAnswer(currentCard.back) ? ' is-correct' : ''}`}>
              {!response.trim()
                ? 'compare sua resposta com a tradução acima.'
                : normalizeAnswer(response) === normalizeAnswer(currentCard.back)
                  ? 'resposta correta!'
                  : `sua resposta: ${response} · correto: ${currentCard.back}`}
            </div>
          )}
          <div className="flashcard-study-response">
            <input
              value={response}
              onChange={(event) => {
                const nextResponse = event.target.value;
                setResponse(nextResponse);
                setCards((previous) => previous.map((card) => (
                  card.id === currentCard.id ? { ...card, response: nextResponse.trim() } : card
                )));
              }}
              placeholder="digite sua resposta ou anotação..."
              aria-label="Resposta ou anotação do flashcard"
              disabled={disabled}
            />
          </div>
          <div className="flashcard-study-actions">
            <button type="button" onClick={() => review(false)} disabled={disabled}>
              <ArrowClockwise size={13} /> novamente
            </button>
            <button type="button" className="flashcard-study-learn" onClick={() => review(true)} disabled={disabled}>
              <Check size={13} /> aprendi
            </button>
            <button
              type="button"
              className="flashcard-study-delete"
              onClick={removeCard}
              disabled={disabled}
              aria-label="Excluir flashcard"
              title="Excluir flashcard"
            >
              <Trash size={15} />
            </button>
          </div>
        </>
      )}

      <button
        type="button"
        className="flashcard-study-new-card"
        onClick={() => setShowCardForm(true)}
        disabled={disabled || !activeDeckId}
      >
        <Plus size={18} /> novo cartão
      </button>
      <Modal
        open={showCardForm}
        onClose={() => setShowCardForm(false)}
        variant="drawer"
        className="flashcard-new-card-modal"
      >
        <form className="flashcard-new-card" onSubmit={addCard}>
          <h2>novo cartão</h2>
          <div className="flashcard-new-card-mode" role="tablist" aria-label="Modo de criação">
            <button type="button" className={!batchMode ? 'is-active' : ''} onClick={() => setBatchMode(false)}>um cartão</button>
            <button type="button" className={batchMode ? 'is-active' : ''} onClick={() => setBatchMode(true)}>em lote</button>
          </div>
          {batchMode ? (
            <label>
              cartões em lote
              <textarea
                value={batchDraft}
                onChange={(event) => setBatchDraft(event.target.value)}
                placeholder={'ex: incrível - incredible\nfoco - focus'}
                rows={5}
                autoFocus
              />
              <small>use uma linha por cartão, separando frente e verso por “ - ” ou “|”.</small>
            </label>
          ) : (
            <>
              <label>
                palavra ou frase
                <input className="flashcard-new-card-main-input" value={front} onChange={(event) => setFront(event.target.value)} placeholder="ex: incrível" autoFocus />
              </label>
              <label>
                tradução
                <button type="button" className="flashcard-new-card-swap" onClick={() => setSwappedPreview((value) => !value)}>
                  ⇄ trocar
                </button>
                <input className="flashcard-new-card-main-input" value={back} onChange={(event) => setBack(event.target.value)} placeholder="ex: incredible" />
              </label>
              <button type="button" className="flashcard-new-card-hint-toggle" onClick={() => setShowHint((value) => !value)}>
                dica e exemplo (opcional) <Plus size={18} />
              </button>
              {showHint && (
                <textarea className="flashcard-new-card-hint-input" value={hint} onChange={(event) => setHint(event.target.value)} placeholder="adicione uma dica ou exemplo" rows={3} />
              )}
            </>
          )}
          {!batchMode && (
            <>
              <span className="flashcard-new-card-label">prévia</span>
              <div className="flashcard-new-card-preview">
                <article><span>frente</span><strong>{swappedPreview ? (front || 'palavra') : (back || 'tradução')}</strong></article>
                <article><span>verso</span><strong>{swappedPreview ? (back || 'tradução') : (front || 'palavra')}</strong></article>
              </div>
            </>
          )}
          <div className="flashcard-new-card-fields">
            <label>
              idioma
              <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                <option>inglês</option>
                <option>espanhol</option>
                <option>francês</option>
                <option>português</option>
              </select>
            </label>
            <label>
              deck
              <select value={activeDeckId} onChange={(event) => setActiveDeckId(event.target.value)}>
                {decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flashcard-new-card-keep-open">
            <button
              type="button"
              className={`flashcard-new-card-checkbox${keepCardFormOpen ? ' is-completed' : ''}`}
              role="checkbox"
              aria-checked={keepCardFormOpen}
              onClick={() => setKeepCardFormOpen((value) => !value)}
              aria-label="Manter aberto para adicionar vários"
            >
              {keepCardFormOpen && <Check size={13} weight="bold" aria-hidden="true" />}
            </button>
            <span>manter aberto para adicionar vários</span>
          </div>
          <button type="submit" className="flashcard-new-card-submit" disabled={batchMode ? !batchDraft.trim() : !front.trim() || !back.trim()}>
            <Plus size={20} /> adicionar
          </button>
        </form>
      </Modal>
    </section>
  );
}
