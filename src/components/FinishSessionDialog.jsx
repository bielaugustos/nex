import React from 'react';
import { ArrowCounterClockwise } from '@phosphor-icons/react';
import PeekRating from './PeekRating';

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
  showModeLabel = true,
  showTitle = true,
}) {
  const seconds = Math.max(0, Math.round(Number(elapsed) || 0));
  const [showNotes, setShowNotes] = React.useState(Boolean(notes));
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
        <span>{showModeLabel ? `modo ${normalizedMode}` : normalizedMode}</span>
      </p>
      {showTitle && (
        <label>
          título
          <input
            className="nexo-welcome-neobrutalist-input"
            value={normalizedTitle}
            onChange={(e) => onTitleChange(e.target.value.toLocaleLowerCase('pt-BR'))}
            placeholder="conhecer o aplicativo"
          />
        </label>
      )}
      <button
        type="button"
        className="finish-session-notes-toggle"
        aria-expanded={showNotes}
        onClick={() => setShowNotes((visible) => !visible)}
      >
        {showNotes ? 'ocultar reflexão (opcional)' : 'adicionar reflexão (opcional)'}
      </button>
      {showNotes && (
        <textarea
          className="nexo-welcome-neobrutalist-input finish-session-notes-input"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="como foi sua concentração?"
          aria-label="Reflexão opcional"
        />
      )}
      <fieldset className="rating" aria-label="Avaliação da sessão">
        <PeekRating
          value={rating ?? 0}
          count={5}
          shape="star"
          labels={['Ruim', 'Regular', 'Boa', 'Ótima', 'Excelente']}
          activeColor="#f5b400"
          idleColor="#52525b"
          tipColor="#27272a"
          tipTextColor="#f5f5f5"
          size={32}
          lift={7}
          magnify={1.15}
          riseDuration={320}
          popScale={1.3}
          showTip
          allowClear
          ariaLabel="Avaliação da sessão"
          onChange={(value) => onRatingChange(value === 0 ? null : value)}
          showLabels={false}
        />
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
