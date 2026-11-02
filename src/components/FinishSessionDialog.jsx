import React from 'react';
import { ArrowCounterClockwise, Star } from '@phosphor-icons/react';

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
  const normalizedTitle = String(title || '').toLocaleLowerCase('pt-BR');
  const normalizedGoal = String(goal || 'Sem objetivo').toLocaleLowerCase('pt-BR');
  const normalizedMode = String(mode || 'foco profundo').toLocaleLowerCase('pt-BR');

  return (
    <>
      <h2>registrar sessão</h2>
      <p className="finish-session-summary">
        <span>{Math.floor(seconds / 60)}m {String(seconds % 60).padStart(2, '0')}s realizados</span>
        <span aria-hidden="true">·</span>
        <strong style={{ '--session-goal-color': goalColor }}>{normalizedGoal}</strong>
        <span aria-hidden="true">·</span>
        <span>modo {normalizedMode}</span>
      </p>
      <label>
        título
        <input
          className="nexo-welcome-neobrutalist-input"
          value={normalizedTitle}
          onChange={(e) => onTitleChange(e.target.value.toLocaleLowerCase('pt-BR'))}
          placeholder="conhecer o aplicativo"
        />
      </label>
      <label>
        reflexão
        <textarea
          className="nexo-welcome-neobrutalist-input"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="como foi sua concentração?"
        />
      </label>
      <fieldset className="rating">
        <legend>avaliação {requireRating ? "· obrigatória para concluir a introdução" : ""}</legend>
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
        <button
          className="secondary focus-settings-save"
          onClick={() => {
            if (window.confirm('Deseja descartar esta sessão?')) onDiscard();
          }}
        >
          descartar sessão <ArrowCounterClockwise size={16} />
        </button>
        <button
          className="primary start focus-settings-save"
          onClick={onSave}
          disabled={requireRating && rating == null}
        >
          salvar em notas
        </button>
      </div>
    </>
  );
}
