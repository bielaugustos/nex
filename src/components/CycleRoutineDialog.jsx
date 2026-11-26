import React from 'react';
import { Minus, Plus } from '@phosphor-icons/react';
import DurationStepper from './DurationStepper.jsx';

export default function CycleRoutineDialog({
  routine,
  error,
  onChange,
  onSave,
  isEditing = false,
}) {
  const [previewCompleted, setPreviewCompleted] = React.useState(0);
  const focusCount = Math.max(1, Number(routine.focusCount) || 1);

  React.useEffect(() => {
    setPreviewCompleted((current) => Math.min(current, focusCount));
  }, [focusCount]);

  return (
    <>
      <h2>{isEditing ? 'editar ciclo' : 'novo ciclo'}</h2>
      {!isEditing && (
        <p className="cycle-routine-description">defina um ciclo para começar.</p>
      )}
      <form
        className="cycle-routine-form"
        aria-label="Editor de rotina"
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <label>
          nome
          <input
            className="nexo-welcome-neobrutalist-input cycle-routine-name-input"
            required
            maxLength={60}
            placeholder="ex: pomodoro de estudos"
            value={routine.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>
        {[
          ['focusMinutes', 'foco (minutos)', 1, 480],
          ['focusCount', 'focos por sequência', 1, 10],
          ['shortBreakMinutes', 'descanso curto (minutos; 0 = sem pausa)', 0, 60],
          ['longBreakMinutes', 'descanso longo (minutos; 0 = sem pausa)', 0, 60],
        ].map(([key, label, min, max]) => (
          <label key={key}>
            {key === 'shortBreakMinutes' || key === 'longBreakMinutes'
              ? (
                <>
                  {key === 'shortBreakMinutes' ? 'descanso curto' : 'descanso longo'}
                  <br />
                  (minutos; 0 = sem pausa)
                </>
              )
              : label}
            <DurationStepper
              value={routine[key]}
              min={min}
              max={max}
              step={key === 'focusCount' ? 1 : 5}
              unit={key === 'focusCount' ? 'un' : 'min'}
              ariaLabel={key === 'focusCount' ? 'Focos por sequência' : label}
              onChange={(value) => onChange({ [key]: value })}
            />
          </label>
        ))}
        {error && <p className="cycle-routine-error" role="alert">{error}</p>}
        <div className="cycle-routine-form-actions focus-start-row">
          <button type="submit" className="primary start focus-settings-save">
            salvar ciclo
          </button>
        </div>
        {!isEditing && (
          <section className="cycle-routine-preview" aria-label="pré-visualização da rotina">
            <div className="cycle-routine-preview-progress cycle-stepper-preview">
              <span className="cycle-stepper-label">progresso atual</span>
              <div className="cycle-stepper-progress">
                <strong>
                  {previewCompleted} de {focusCount} ciclos
                </strong>
                <small>• sequência {previewCompleted}/{focusCount}</small>
                {routine.shortBreakMinutes > 0 && (
                  <span className="cycle-next-break-pill">
                    descanso em {routine.shortBreakMinutes}min
                  </span>
                )}
              </div>
              <div className="cycle-stepper-dots" aria-hidden="true">
                {Array.from({ length: focusCount }).map((_, index) => (
                  <i
                    className={`cycle-stepper-dot${index < previewCompleted ? ' is-complete' : ''}`}
                    key={index}
                  />
                ))}
              </div>
              <div className="cycle-routine-preview-controls">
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
                <strong>{routine.name || 'nome da rotina'}</strong>
                <span>exemplo</span>
              </div>
              <p>
                {routine.focusMinutes || 0} min foco · {routine.shortBreakMinutes || 0} min pausa curta ·{' '}
                {routine.longBreakMinutes || 0} min pausa longa · {routine.focusCount || 0} focos
              </p>
            </article>
          </section>
        )}
      </form>
    </>
  );
}
