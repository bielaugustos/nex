import React from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { monthCounts } from '../models/plan.js';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export default function PlannerMonthPicker({ items, value, onSelect, onClose }) {
  const [year, setYear] = React.useState(Number(value.slice(0, 4)));
  const counts = React.useMemo(() => monthCounts(items, year), [items, year]);
  const selectedMonth = Number(value.slice(5, 7)) - 1;
  const selectedYear = Number(value.slice(0, 4));

  const pick = (month) => {
    const last = new Date(year, month + 1, 0).getDate();
    const day = Math.min(Number(value.slice(8, 10)), last);
    onSelect(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    onClose();
  };

  return (
    <div
      className="nexo-planner-picker"
      role="dialog"
      aria-label="Escolher mês"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
    >
      <div className="nexo-planner-picker-year">
        <button type="button" aria-label="Ano anterior" onClick={() => setYear((current) => current - 1)}>
          <CaretLeft size={16} weight="bold" aria-hidden="true" />
        </button>
        <strong>{year}</strong>
        <button type="button" aria-label="Próximo ano" onClick={() => setYear((current) => current + 1)}>
          <CaretRight size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="nexo-planner-picker-grid">
        {MONTHS.map((label, month) => (
          <button
            key={label}
            type="button"
            className={year === selectedYear && month === selectedMonth ? 'is-selected' : ''}
            aria-label={`${label} de ${year}${counts[month] ? `, ${counts[month]} tarefa(s)` : ''}`}
            onClick={() => pick(month)}
          >
            {label}
            {counts[month] > 0 && <i aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p className="nexo-planner-picker-hint">
        <i aria-hidden="true" /> tem tarefas pendentes
      </p>
    </div>
  );
}
