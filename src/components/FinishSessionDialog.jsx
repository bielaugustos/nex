import React from 'react';
import { Check, ArrowCounterClockwise, Star } from '@phosphor-icons/react';

export default function FinishSessionDialog({
  elapsed,
  goal,
  goalColor,
  mode,
  title,
  onTitleChange,
  notes,
  onNotesChange,
  rating,
  onRatingChange,
  onSave,
  onDiscard,
  requireRating = false,
}) {
  const seconds = Math.max(0, Math.round(Number(elapsed) || 0));

  return (
    <>
      <h2>Registrar sessão</h2>
      <p className="finish-session-summary">
        <span>{Math.floor(seconds / 60)}m {String(seconds % 60).padStart(2, '0')}s realizados</span>
        <span aria-hidden="true">·</span>
        <strong style={{ '--session-goal-color': goalColor }}>{goal || 'Sem objetivo'}</strong>
        <span aria-hidden="true">·</span>
        <span>Modo {mode || 'Foco profundo'}</span>
      </p>
      <label>
        Título
        <input
          className="nexo-welcome-neobrutalist-input"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Conhecer o aplicativo"
        />
      </label>
      <label>
        Reflexão
        <textarea
          className="nexo-welcome-neobrutalist-input"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Como foi sua concentração?"
        />
      </label>
      <fieldset className="rating">
        <legend>Avaliação {requireRating ? "· obrigatória para concluir a introdução" : ""}</legend>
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
              <Star
                className="rating-icon"
                size={20}
                weight={rating != null && value <= rating ? 'fill' : 'regular'}
                aria-hidden="true"
              />
              <span>{value}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="session-actions">
        <button className="secondary focus-settings-save" onClick={onDiscard}>
          <ArrowCounterClockwise size={16} /> Descartar Sessão
        </button>
        <button
          className="primary focus-settings-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
          onClick={onSave}
          disabled={requireRating && rating == null}
        >
          Salvar em Notas
          <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
            <Check size={11} aria-hidden="true" />
          </span>
        </button>
      </div>
    </>
  );
}
