import React from 'react';

export default function DurationStepper({
  value,
  min = 1,
  max = 180,
  step = 5,
  onChange,
  unit = 'min',
  ariaLabel = 'Duração em minutos',
}) {
  const current = Number(value) || 0;
  const update = (amount) => onChange(Math.min(max, Math.max(min, current + amount)));

  return (
    <div className="duration-stepper">
      <div className="duration-ios-stepper" role="group" aria-label="Ajustar duração">
        <button
          type="button"
          onClick={() => update(-step)}
          disabled={current <= min}
          aria-label={`Diminuir duração em ${step} ${unit}`}
        >
          −
        </button>
        <button
          type="button"
          onClick={() => update(step)}
          disabled={current >= max}
          aria-label={`Aumentar duração em ${step} ${unit}`}
        >
          +
        </button>
      </div>
      <div className="duration-ios-field">
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value ?? ''}
          aria-label={ariaLabel}
          onChange={(event) => onChange(event.target.value)}
        />
        <span aria-hidden="true">{unit}</span>
      </div>
    </div>
  );
}
