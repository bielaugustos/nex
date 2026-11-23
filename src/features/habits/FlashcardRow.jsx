import React from 'react';
import { DotsThree, Trash } from '@phosphor-icons/react';
import { isNewCard, normalizeCard } from '../../models/flashcard.js';

const SWIPE = 70;
const LONG_PRESS_MS = 500;

export default function FlashcardRow({
  card, decks, selecting, selected, onToggleSelect, onLongPress, onMaster, onMove, onDelete, onTranslate,
}) {
  const [actions, setActions] = React.useState(false);
  const touch = React.useRef(null);
  const timer = React.useRef(null);
  const longPressed = React.useRef(false);
  const safe = normalizeCard(card);

  const clear = () => {
    clearTimeout(timer.current);
    timer.current = null;
  };
  const onTouchStart = (event) => {
    const point = event.touches[0];
    touch.current = { x: point.clientX, y: point.clientY };
    longPressed.current = false;
    timer.current = setTimeout(() => {
      longPressed.current = true;
      onLongPress(card.id);
    }, LONG_PRESS_MS);
  };
  const onTouchMove = (event) => {
    if (!touch.current) return;
    const point = event.touches[0];
    if (Math.abs(point.clientX - touch.current.x) > 10 || Math.abs(point.clientY - touch.current.y) > 10) clear();
  };
  const onTouchEnd = (event) => {
    clear();
    const start = touch.current;
    touch.current = null;
    if (!start || longPressed.current) return;
    const point = event.changedTouches[0];
    if (Math.abs(point.clientY - start.y) > 30) return;
    const dx = point.clientX - start.x;
    if (dx > SWIPE) onMaster(card.id);
    else if (dx < -SWIPE) setActions((value) => !value);
  };

  return (
    <li
      className={`fc-row ${selected ? 'is-selected' : ''}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={clear}
    >
      <div
        className="fc-row-main"
        role={selecting ? 'button' : undefined}
        tabIndex={selecting ? 0 : undefined}
        onClick={() => selecting && onToggleSelect(card.id)}
      >
        {selecting && (
          <input type="checkbox" checked={selected} aria-label={`Selecionar ${card.front}`} onChange={() => onToggleSelect(card.id)} />
        )}
        <strong>
          {card.front}
          {isNewCard(card) && <em className="fc-new">novo</em>}
        </strong>
        {card.back ? <span>{`→ ${card.back}`}</span> : (
          <button type="button" className="fc-link-btn" onClick={() => onTranslate(card)}>traduzir depois</button>
        )}
        {(card.tags ?? []).length > 0 && <span className="fc-tags">{card.tags.map((tag) => `#${tag}`).join(' ')}</span>}
        <span className="fc-box" aria-label={`Caixa ${safe.box} de 5`}>{'●'.repeat(safe.box)}{'○'.repeat(5 - safe.box)}</span>
      </div>
      {!selecting && (
        <button
          type="button"
          className="fc-icon"
          aria-expanded={actions}
          aria-label={`Mais ações para ${card.front}`}
          onClick={() => setActions((value) => !value)}
        >
          <DotsThree size={18} aria-hidden="true" />
        </button>
      )}
      {actions && !selecting && (
        <div className="fc-row-actions">
          <button type="button" className="fc-link-btn" onClick={() => onMaster(card.id)}>
            {safe.mastered ? 'desmarcar dominado' : 'marcar dominado'}
          </button>
          <select aria-label={`Mover ${card.front} para deck`} value={card.deckId} onChange={(event) => onMove(card.id, event.target.value)}>
            {decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}
          </select>
          <button
            type="button"
            className="fc-link-btn entry-action-delete"
            onClick={() => onDelete(card.id)}
            aria-label={`Excluir ${card.front}`}
            title="Excluir"
          >
            <Trash size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  );
}
