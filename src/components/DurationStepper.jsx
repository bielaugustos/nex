import React from 'react';
import { Minus, Plus } from '@phosphor-icons/react';

export default function DurationStepper({
  value,
  min = 1,
  max = 180,
  onChange,
  unit = 'min',
  ariaLabel = 'Duração em minutos',
}) {
  const parsedValue = Number(value);
  const duration = Number.isFinite(parsedValue)
    ? Math.min(max, Math.max(min, Math.round(parsedValue)))
    : min;
  const digitCount = Math.min(3, Math.max(1, String(value ?? '').replace(/\D/g, '').length));
  const valueWidth = 76 + digitCount * 10;
  const inputWidth = Math.max(40, digitCount * 14 + 12);

  const updateDuration = (amount) => {
    onChange(Math.min(max, Math.max(min, duration + amount)));
  };

  return (
    <div className="duration-stepper">
      <div className="duration-stepper-value" style={{ width: `${valueWidth}px` }}>
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          style={{ width: `${inputWidth}px`, minWidth: `${inputWidth}px`, flexBasis: `${inputWidth}px` }}
          onChange={(event) => onChange(event.target.value)}
          aria-label={ariaLabel}
        />
        <span aria-hidden="true">{unit}</span>
      </div>
      <div className="duration-stepper-controls" aria-label="Ajustar duração">
        <button
          type="button"
          onClick={() => updateDuration(-1)}
          disabled={duration <= min}
          aria-label="Diminuir duração em um minuto"
        >
          <Minus size={28} weight="bold" aria-hidden="true" />
        </button>
        <span aria-hidden="true" />
        <button
          type="button"
          onClick={() => updateDuration(1)}
          disabled={duration >= max}
          aria-label="Aumentar duração em um minuto"
        >
          <Plus size={28} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
