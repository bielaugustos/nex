import React from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { localDate } from '../models/plan.js';

export default function DateStepper({ value, onChange }) {
  const inputRef = React.useRef(null);
  const date = new Date(`${value}T12:00:00`);
  const monthLabel = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  const dayLabel = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    weekday: 'short',
  }).format(date);

  const moveMonth = (amount) => {
    const next = new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(date.getDate(), lastDay));
    onChange(localDate(next));
  };

  return (
    <div className="nexo-date-stepper" aria-label="Selecionar data">
      <button type="button" aria-label="Mês anterior" onClick={() => moveMonth(-1)}>
        <CaretLeft size={17} weight="bold" />
      </button>
      <div className="nexo-date-stepper-center">
        <span className="nexo-date-stepper-month">{monthLabel}</span>
        <span className="nexo-date-stepper-day">{dayLabel}</span>
        <input
          ref={inputRef}
          type="date"
          value={value}
          aria-label="Data de referência"
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <button type="button" aria-label="Próximo mês" onClick={() => moveMonth(1)}>
        <CaretRight size={17} weight="bold" />
      </button>
    </div>
  );
}
