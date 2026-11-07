import React, { useMemo, useState } from 'react';
import { ArrowClockwise, Check, Plus, Trash } from '@phosphor-icons/react';
import '../styles/flashcardStudy.css';

const createCard = ({ front, back, language, deckId }) => ({
  id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  front: front.trim(),
  back: back.trim(),
  language,
  deckId,
  repetitions: 0,
});

const normalizeAnswer = (value) => String(value || '')
  .trim()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR');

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

  React.useEffect(() => {
    setResponse(currentCard?.response || '');
  }, [currentCard]);

  const addCard = (event) => {
    event.preventDefault();
    if (!front.trim() || !back.trim()) return;
    setCards((previous) => [...previous, createCard({
      front,
      back,
      language,
      deckId: activeDeckId,
    })]);
    setFront('');
    setBack('');
    setFlipped(false);
  };

  const review = (remembered) => {
    if (!currentCard) return;
    setCards((previous) => previous.map((card) => (
      card.id === currentCard.id
        ? { ...card, repetitions: card.repetitions + (remembered ? 1 : 0) }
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

  return (
    <section className="flashcard-study" aria-label="Estudo com flashcards">
      <div className="flashcard-study-decks" aria-label="Decks de flashcards">
        {decks.map((deck) => (
          <button
            type="button"
            key={deck.id}
            className={deck.id === activeDeckId ? 'is-active' : ''}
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
        ))}
      </div>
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
            <button type="button" onClick={() => review(true)} disabled={disabled}>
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

      <form className="flashcard-study-form" onSubmit={addCard}>
        <input
          value={front}
          onChange={(event) => setFront(event.target.value)}
          placeholder="palavra ou frase"
          aria-label="Palavra ou frase do cartão"
          disabled={disabled}
        />
        <input
          value={back}
          onChange={(event) => setBack(event.target.value)}
          placeholder="tradução"
          aria-label="Tradução do cartão"
          disabled={disabled}
        />
        <select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Idioma" disabled={disabled}>
          <option>inglês</option>
          <option>espanhol</option>
          <option>francês</option>
          <option>português</option>
        </select>
        <button type="submit" aria-label="Adicionar flashcard" disabled={disabled || !activeDeckId || !front.trim() || !back.trim()}>
          <Plus size={14} />
        </button>
      </form>
    </section>
  );
}
