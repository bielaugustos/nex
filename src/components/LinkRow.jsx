import React from 'react';
import { CaretDown, DotsThree, Trash } from '@phosphor-icons/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { StarIcon as RatingStarIcon } from '@hugeicons/core-free-icons';
import { collectionLabel, relativeTime } from '../models/link.js';

const SWIPE_DISTANCE = 70;
const LONG_PRESS_MS = 500;

export default function LinkRow({
  link, collections, selecting, selected, onToggleSelect, onLongPress,
  onOpen, onMove, onTrash, onFavorite,
}) {
  const [actions, setActions] = React.useState(false);
  const touch = React.useRef(null);
  const timer = React.useRef(null);
  const longPressed = React.useRef(false);
  const tags = link.tags ?? [];

  const clearTimer = () => {
    clearTimeout(timer.current);
    timer.current = null;
  };

  const onTouchStart = (event) => {
    const point = event.touches[0];
    touch.current = { x: point.clientX, y: point.clientY };
    longPressed.current = false;
    timer.current = setTimeout(() => {
      longPressed.current = true;
      onLongPress(link.id);
    }, LONG_PRESS_MS);
  };

  const onTouchMove = (event) => {
    if (!touch.current) return;
    const point = event.touches[0];
    if (Math.abs(point.clientX - touch.current.x) > 10 || Math.abs(point.clientY - touch.current.y) > 10) clearTimer();
  };

  const onTouchEnd = (event) => {
    clearTimer();
    const start = touch.current;
    touch.current = null;
    if (!start || longPressed.current) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - start.x;
    if (Math.abs(point.clientY - start.y) > 30) return;
    if (dx > SWIPE_DISTANCE) onFavorite(link.id);
    else if (dx < -SWIPE_DISTANCE) setActions((value) => !value);
  };

  const handleClick = (event) => {
    if (longPressed.current) {
      event.preventDefault();
      longPressed.current = false;
      return;
    }
    if (selecting) {
      event.preventDefault();
      onToggleSelect(link.id);
      return;
    }
    onOpen(event, link);
  };

  return (
    <li
      className={`links-row ${selected ? 'is-selected' : ''}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={clearTimer}
    >
      {selecting && (
        <input
          type="checkbox"
          checked={selected}
          aria-label={`Selecionar ${link.title}`}
          onChange={() => onToggleSelect(link.id)}
        />
      )}
      <a
        className="links-row-main"
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
      >
        <strong>
          {link.title}
          {!link.seen && <em className="links-new">novo</em>}
        </strong>
        <span>{`${link.domain} · ${relativeTime(link.createdAt)}`}</span>
        {tags.length > 0 && <span className="links-tags">{tags.map((tag) => `#${tag}`).join(' ')}</span>}
        {link.note && <span className="links-note">{link.note}</span>}
      </a>
      {!selecting && (
        <>
          <button
            type="button"
            className={`links-icon-btn ${link.favorite ? 'is-on' : ''}`}
            aria-pressed={Boolean(link.favorite)}
            aria-label={`Favoritar ${link.title}`}
            onClick={() => onFavorite(link.id)}
          >
            <HugeiconsIcon icon={RatingStarIcon} size={16} fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="links-icon-btn links-action-btn"
            aria-expanded={actions}
            aria-label={`Mais ações para ${link.title}`}
            onClick={() => setActions((value) => !value)}
          >
            <DotsThree size={18} aria-hidden="true" />
          </button>
        </>
      )}
      {actions && !selecting && (
        <div className="links-row-actions">
          <span className="nexo-task-select-control links-row-select-control">
            <select
              aria-label={`Mover ${link.title} para coleção`}
              value={link.collectionId || ''}
              onChange={(event) => onMove(link.id, event.target.value)}
            >
              <option value="">Sem pasta</option>
              {collections.map((item) => (
                <option key={item.id} value={item.id}>{collectionLabel(collections, item)}</option>
              ))}
            </select>
            <CaretDown className="nexo-task-select-icon" size={15} weight="bold" aria-hidden="true" />
          </span>
          <button type="button" className="links-icon-btn links-action-btn links-trash-btn" aria-label={`Mover ${link.title} para a lixeira`} onClick={() => onTrash(link.id)}>
            <Trash size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  );
}
