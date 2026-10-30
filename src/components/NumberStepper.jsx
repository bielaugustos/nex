import React from 'react';

export default function NumberStepper({ value, onChange, label = 'tempo' }) {
  const display = value === null ? 'sem limite' : `até ${value}min`;
  return (
    <div className="nexo-number-stepper">
      <span>{label}</span>
      <strong>{display}</strong>
      <button
        type="button"
        aria-label={`Reduzir ${label}`}
        onClick={() => onChange(value === null ? 60 : Math.max(5, value - 5))}
      >
        −
      </button>
      <button
        type="button"
        aria-label={`Aumentar ${label}`}
        onClick={() => onChange(value === null ? 5 : value >= 480 ? null : value + 5)}
      >
        +
      </button>
      <input
        type="number"
        inputMode="numeric"
        min="5"
        max="480"
        step="5"
        value={value ?? ''}
        aria-label={`Valor de ${label}`}
        placeholder="∞"
        onChange={(event) => {
          const next = event.target.value === '' ? null : Number(event.target.value);
          onChange(next === null || Number.isNaN(next)
            ? null
            : Math.min(480, Math.max(5, Math.round(next / 5) * 5)));
        }}
      />
    </div>
  );
}
