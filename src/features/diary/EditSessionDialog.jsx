import ExpandableTextarea from '../../components/ExpandableTextarea.jsx';
import React from 'react';
import PeekRating from '../../components/PeekRating';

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
      <h2>editar sessão</h2>
      <p className="finish-session-summary">
        <span>{duration} realizados</span>
        <span aria-hidden="true">·</span>
        <strong style={{ '--session-goal-color': goalColor }}>{session.category || 'Sem objetivo'}</strong>
        <span aria-hidden="true">·</span>
        <span>Modo {mode || 'Foco profundo'}</span>
      </p>
      <label>
        título
        <input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="conhecer o aplicativo"
        />
      </label>
      <label>
        reflexão
        <ExpandableTextarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="como foi sua concentração?"
        />
      </label>
      <fieldset className="rating">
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
      <button
        className="primary start focus-settings-save"
        onClick={onSave}
        disabled={!title.trim()}
      >
        salvar alterações
      </button>
    </>
  );
}
