import React from 'react';
import { Check, Minus, Plus } from '@phosphor-icons/react';

export default function CycleRoutineDialog({
  routine,
  error,
  onChange,
  onSave,
  onClose,
}) {
  const [previewCompleted, setPreviewCompleted] = React.useState(0);
  const focusCount = Math.max(1, Number(routine.focusCount) || 1);

  React.useEffect(() => {
    setPreviewCompleted((current) => Math.min(current, focusCount));
  }, [focusCount]);

  return (
    <>
      <h2>{routine.id ? 'Editar rotina' : 'Nova rotina'}</h2>
      <form
        className="cycle-routine-form"
        aria-label="Editor de rotina"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <label>
          Nome
          <input
            className="nexo-welcome-neobrutalist-input"
            required
            maxLength={60}
            placeholder="Ex.: Rotina de estudos"
            value={routine.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>
        {[
          ['focusMinutes', 'Foco (minutos)', 1, 480],
          ['shortBreakMinutes', 'Descanso curto (minutos; 0 = sem pausa)', 0, 60],
          ['longBreakMinutes', 'Descanso longo (minutos; 0 = sem pausa)', 0, 60],
          ['focusCount', 'Focos por sequência', 1, 10],
        ].map(([key, label, min, max]) => (
          <label key={key}>
            {label}
            <input
              className="nexo-welcome-neobrutalist-input"
              type="number"
              required
              min={min}
              max={max}
              step="1"
              value={routine[key]}
              onChange={(event) => onChange({ [key]: event.target.value })}
            />
          </label>
        ))}
        {error && <p className="cycle-routine-error" role="alert">{error}</p>}
        <div className="cycle-routine-form-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="primary nexo-welcome-neobrutalist-button">
            Salvar rotina
            <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
              <Check size={11} aria-hidden="true" />
            </span>
          </button>
        </div>
        <section className="cycle-routine-preview" aria-label="Pré-visualização da rotina">
          <strong>Pré-visualização</strong>
          <div className="cycle-routine-preview-progress">
            <div className="cycle-routine-preview-heading">
              <span>Progresso da rotina</span>
              <span>{previewCompleted}/{routine.focusCount || 0}</span>
            </div>
            <div className="cycle-routine-preview-dots" aria-hidden="true">
              {Array.from({ length: focusCount }).map((_, index) => (
                <i className={index < previewCompleted ? 'is-complete' : ''} key={index} />
              ))}
            </div>
            <div className="cycle-routine-preview-controls">
              <span>Exemplo visual</span>
              <div>
                <button
                  type="button"
                  aria-label="Diminuir progresso de exemplo"
                  title="Diminuir progresso"
                  disabled={previewCompleted === 0}
                  onClick={() => setPreviewCompleted((current) => Math.max(0, current - 1))}
                >
                  <Minus size={12} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Aumentar progresso de exemplo"
                  title="Aumentar progresso"
                  disabled={previewCompleted >= focusCount}
                  onClick={() => setPreviewCompleted((current) => Math.min(focusCount, current + 1))}
                >
                  <Plus size={12} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
          <article className="cycle-routine-preview-library">
            <div className="cycle-routine-card-heading">
              <strong>{routine.name || 'Nome da rotina'}</strong>
              <span>Exemplo</span>
            </div>
            <p>
              {routine.focusMinutes || 0} min foco · {routine.shortBreakMinutes || 0} min pausa curta ·{' '}
              {routine.longBreakMinutes || 0} min pausa longa · {routine.focusCount || 0} focos
            </p>
          </article>
        </section>
      </form>
    </>
  );
}
