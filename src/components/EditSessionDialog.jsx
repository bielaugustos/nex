import React from 'react';
import { Check, Star } from '@phosphor-icons/react';

export default function EditSessionDialog({
  session,
  title,
  onTitleChange,
  notes,
  onNotesChange,
  rating,
  onRatingChange,
  onSave,
}) {
  return (
    <>
      <h2>Editar sessão</h2>
      <p>{session.category} · {session.minutes} min</p>
      <label>
        Título
        <input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="O que você realizou?"
        />
      </label>
      <label>
        Reflexão
        <textarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Como foi sua concentração?"
        />
      </label>
      <fieldset className="rating">
        <legend>Avaliação</legend>
        <div className="rating-options">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              className={value === rating ? 'rating-option selected' : 'rating-option'}
              onClick={() => onRatingChange(value)}
              aria-label={`${value} de 5`}
              aria-pressed={value === rating}
            >
              <Star className="rating-icon" size={20} weight={value <= rating ? 'fill' : 'regular'} aria-hidden="true" />
              <span>{value}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <button className="primary focus-settings-save" onClick={onSave} disabled={!title.trim()}>
        <Check size={17} /> Salvar alterações
      </button>
    </>
  );
}
