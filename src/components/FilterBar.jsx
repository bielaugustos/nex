import React from 'react';
import { GearSix, MagnifyingGlass } from '@phosphor-icons/react';
import ChoiceGroup from './ChoiceGroup.jsx';
import DateStepper from './DateStepper.jsx';
import FilterSheet from './FilterSheet.jsx';

export default function FilterBar({
  filters, query, setFilter, reset, activeCount, visibleCount, onPickMonth,
}) {
  const inputRef = React.useRef(null);
  React.useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [sheetOpen, setSheetOpen] = React.useState(false);
  return (
    <div className="nexo-filter-bar">
      <label className="nexo-filter-search">
        <MagnifyingGlass size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="buscar tarefas..."
          aria-label="Buscar tarefas"
          onChange={(event) => setFilter('q', event.target.value)}
        />
      </label>
      <div className="nexo-filter-period-row">
        <DateStepper
          value={filters.date}
          onChange={(value) => setFilter('date', value)}
          step={filters.period === 'semana' ? 'week' : filters.period === 'mes' ? 'month' : 'day'}
          showToday
          onPickMonth={onPickMonth}
        />
        <ChoiceGroup
          label="visão"
          value={filters.period}
          onChange={(value) => setFilter('period', value)}
          options={[
            { value: 'dia', label: 'lista' },
            { value: 'semana', label: 'semana' },
            { value: 'mes', label: 'mês' },
          ]}
        />
      </div>
      <div className="nexo-filter-shortcuts">
        <ChoiceGroup
          label="status"
          value={filters.status}
          onChange={(value) => setFilter('status', value)}
          options={[
            { value: 'pendentes', label: 'pendentes' },
            { value: 'concluidas', label: 'concluídos' },
            { value: 'todas', label: 'todas' },
            { value: 'vinculadas', label: 'vinculadas' },
          ]}
        />
        <button
          type="button"
          className="nexo-filter-open-button"
          aria-label={`Abrir filtros${activeCount ? `, ${activeCount} ativos` : ''}`}
          onClick={() => setSheetOpen(true)}
        >
          <GearSix size={16} weight="fill" aria-hidden="true" />
          filtros{activeCount ? ` · ${activeCount}` : ''}
        </button>
      </div>
      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        setFilter={setFilter}
        reset={reset}
        activeCount={activeCount}
        visibleCount={visibleCount}
      />
    </div>
  );
}
