import React from 'react';
import { Check, Star } from '@phosphor-icons/react';

export default function EditSessionDialog({
  session,
  goalColor,
  mode,
  title,
  onTitleChange,
  notes,
  onNotesChange,
  rating,
  onRatingChange,
  onSave,
}) {
  const seconds = Math.max(0, Math.round(Number(session.actualSeconds) || 0));
  const duration = session.actualSeconds != null
    ? `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`
    : `${session.minutes} min`;

  return (
    <>
      <h2>Editar sessão</h2>
      <p className="finish-session-summary">
        <span>{duration} realizados</span>
        <span aria-hidden="true">·</span>
        <strong style={{ '--session-goal-color': goalColor }}>{session.category || 'Sem objetivo'}</strong>
        <span aria-hidden="true">·</span>
        <span>Modo {mode || 'Foco profundo'}</span>
      </p>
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
        <legend>Avaliação (opcional)</legend>
        <div className="rating-options">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              className={value === rating ? 'rating-option selected' : 'rating-option'}
              onClick={() => onRatingChange(value === rating ? null : value)}
              aria-label={`${value} de 5`}
              aria-pressed={value === rating}
            >
              <Star className="rating-icon" size={20} weight={rating != null && value <= rating ? 'fill' : 'regular'} aria-hidden="true" />
              <span>{value}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <button
        className="primary focus-settings-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
        onClick={onSave}
        disabled={!title.trim()}
      >
        Salvar alterações
        <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
          <Check size={11} aria-hidden="true" />
        </span>
      </button>
    </>
  );
}
