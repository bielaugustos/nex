import React from 'react';

const cycleColors = ['#ff7015', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function StepButton({ label, onClick, disabled, children }) {
  return (
    <button
      type="button"
      className="cycle-step-button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export default function CycleStepper({
  value,
  completed = 0,
  onChange,
  min = 0,
  max = 7,
  dots = 7,
  label = 'progresso atual',
  nextBreakMinutes = null,
  context = null,
  completedBreaks = 0,
  showControls = Boolean(onChange),
  disabled = false,
}) {
  const sequenceLength = Math.max(1, value || 0);
  const sequenceCompleted = value ? completed % value : 0;
  const remaining = Math.max(0, sequenceLength - sequenceCompleted);
  const visibleDots = Math.max(dots, sequenceLength);
  const completedColorIndex = completed >= visibleDots
    ? Math.floor(completed / visibleDots) % cycleColors.length
    : 0;
  const set = (nextValue) => onChange?.(clamp(nextValue, min, max));

  return (
    <section className="cycle-stepper" aria-label="Progresso da rotina">
      <div className="cycle-stepper-preview">
        {context && (
          <div className="cycle-stepper-context" aria-label="Contexto do ciclo">
            {[
              ['focus', context.focus, context.focusColor || '#ff7015'],
              ['category', context.category, context.categoryColor || '#22c55e'],
              ['routine', context.routine, '#3b82f6'],
            ].map(([kind, text, color]) => text && (
              <span
                className={`cycle-context-chip cycle-context-chip-${kind}`}
                style={{ '--cycle-chip-color': color }}
                key={kind}
              >
                <i aria-hidden="true" />
                {String(text).toLocaleLowerCase('pt-BR')}
              </span>
            ))}
          </div>
        )}
        <div className="cycle-stepper-progress">
          <div className="cycle-stepper-heading">
            <div>
              <strong>{sequenceCompleted} de {sequenceLength} ciclos</strong>
            </div>
            {nextBreakMinutes != null && (
              <span className="cycle-next-break-pill">descanso em {nextBreakMinutes}min</span>
            )}
          </div>
        </div>
        <div role="group" aria-label="Focos da sequência" className="cycle-stepper-dots">
          {Array.from({ length: visibleDots }, (_, index) => {
            const isSelected = index < value;
            const isComplete = index < sequenceCompleted;
            const color = index === 0
              ? cycleColors[completedColorIndex]
              : cycleColors[0];

            return (
              <button
                key={index}
                type="button"
                className={`cycle-stepper-dot${isSelected ? ' is-selected' : ''}${isComplete ? ' is-complete' : ''}`}
                style={{ '--cycle-dot-color': color }}
                aria-label={`Foco ${index + 1} de ${sequenceLength}`}
                aria-pressed={isSelected}
                disabled={disabled || !onChange}
                onClick={() => set(index + 1)}
              />
            );
          })}
        </div>
        <div className="cycle-stepper-stats" aria-label="Resumo do ciclo">
          <div>
            <strong>{sequenceCompleted}</strong>
            <span>focos</span>
          </div>
          <div>
            <strong>{completedBreaks}</strong>
            <span>pausas</span>
          </div>
          <div>
            <strong>{remaining}</strong>
            <span>restantes</span>
          </div>
        </div>
      </div>

      {showControls && (
        <>
          <span className="cycle-stepper-divider" aria-hidden="true" />
          <div className="cycle-stepper-controls">
            <StepButton label="Diminuir ciclos" onClick={() => set(value - 1)} disabled={disabled || value <= min}>
              <span aria-hidden="true">−</span>
            </StepButton>
            <output aria-live="polite" className="cycle-stepper-value" aria-label={value === 0 ? 'Ciclos desativados' : `${value} ciclos`}>
              {value === 0 ? <span className="cycle-stepper-disabled-mark">*</span> : value}
            </output>
            <StepButton label="Aumentar ciclos" onClick={() => set(value + 1)} disabled={disabled || value >= max}>
              <span aria-hidden="true">+</span>
            </StepButton>
          </div>
        </>
      )}
    </section>
  );
}
