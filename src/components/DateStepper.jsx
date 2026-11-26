import React from 'react';
import { CalendarBlank, CaretDown, CaretLeft, CaretRight } from '@phosphor-icons/react';
import { localDate, shiftDate } from '../models/plan.js';

export default function DateStepper({
  value, onChange, step = 'month', showToday = false, onPickMonth,
  leadingAction = null, navigationHidden = false,
}) {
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
    if (step === 'day' || step === 'week') {
      onChange(shiftDate(value, amount * (step === 'week' ? 7 : 1)));
      return;
    }
    const next = new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(date.getDate(), lastDay));
    onChange(localDate(next));
  };

  const labels = {
    month: { prev: 'Mês anterior', next: 'Próximo mês' },
    week: { prev: 'Semana anterior', next: 'Próxima semana' },
    day: { prev: 'Dia anterior', next: 'Próximo dia' },
  };
  const today = localDate();

  return (
    <div className={`nexo-date-stepper${showToday && value !== today && !navigationHidden ? ' has-today' : ''}${navigationHidden ? ' is-navigation-hidden' : ''}${leadingAction ? ' has-leading-action' : ''}`} aria-label="Selecionar data">
      {leadingAction && (
        <div className="nexo-date-stepper-leading-action">
          {leadingAction}
        </div>
      )}
      {!navigationHidden && (
        <button type="button" aria-label={labels[step].prev} onClick={() => moveMonth(-1)}>
          <CaretLeft size={17} weight="bold" />
        </button>
      )}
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
        {onPickMonth && (
          <button type="button" className="nexo-date-stepper-picker" aria-label="Escolher mês" onClick={onPickMonth}>
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>
      {!navigationHidden && (
        <button type="button" aria-label={labels[step].next} onClick={() => moveMonth(1)}>
          <CaretRight size={17} weight="bold" />
        </button>
      )}
      {!navigationHidden && showToday && value !== today && (
        <button
          type="button"
          className="nexo-date-stepper-today"
          aria-label="Ir para hoje"
          title="Ir para hoje"
          onClick={() => onChange(today)}
        >
          <CalendarBlank size={15} weight="bold" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
