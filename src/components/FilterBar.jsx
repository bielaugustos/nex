import React from 'react';
import { Gear, GearSix, MagnifyingGlass, X } from '@phosphor-icons/react';
import ChoiceGroup from './ChoiceGroup.jsx';
import DateStepper from './DateStepper.jsx';
import FilterSheet from './FilterSheet.jsx';

export default function FilterBar({
  filters, query, setFilter, reset, activeCount, visibleCount, onPickMonth, onDateChange,
  controlsOpen, onControlsOpenChange, alwaysShowSearch = false,
}) {
  const inputRef = React.useRef(null);
  const gestureStartRef = React.useRef(null);
  React.useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onControlsOpenChange?.(true);
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onControlsOpenChange]);

  React.useEffect(() => {
    const onPointerDown = (event) => {
      if (event.pointerType !== 'touch') return;
      gestureStartRef.current = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event) => {
      const start = gestureStartRef.current;
      gestureStartRef.current = null;
      if (!start || event.pointerType !== 'touch') return;
      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;
      const startedAtLowerLeft = start.x <= 96 && start.y >= window.innerHeight - 140;
      if (startedAtLowerLeft && deltaX >= 60 && deltaY <= -30) {
        onControlsOpenChange?.(!controlsOpen);
          setSheetOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [controlsOpen, onControlsOpenChange]);

  const [sheetOpen, setSheetOpen] = React.useState(false);
  return (
    <div className={`nexo-filter-bar${controlsOpen ? '' : ' is-controls-hidden'}`}>
      <div className="nexo-filter-period-row">
        <DateStepper
          value={filters.date}
          onChange={(value) => {
            setFilter('date', value);
            onDateChange?.(value);
          }}
          step={filters.period === 'semana' ? 'week' : filters.period === 'mes' ? 'month' : 'day'}
          showToday
          navigationHidden={!controlsOpen}
          leadingAction={(
            <button
              type="button"
              className="diary-calendar-navigation-toggle"
              aria-label={controlsOpen ? 'Ocultar controles de planejamento' : 'Mostrar controles de planejamento'}
              aria-pressed={controlsOpen}
              onClick={() => onControlsOpenChange?.(!controlsOpen)}
            >
              <Gear size={14} weight="fill" aria-hidden="true" />
            </button>
          )}
        />
      </div>
      {(controlsOpen || alwaysShowSearch) && (
        <>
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
            {query && (
              <button
                type="button"
                className="nexo-filter-search-clear"
                aria-label="Limpar busca"
                onClick={() => setFilter('q', '')}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </label>
          {controlsOpen && <div className="nexo-filter-shortcuts">
            <ChoiceGroup
              label="status"
              value={filters.status}
              onChange={(value) => setFilter('status', value)}
              options={[
                { value: 'pendentes', label: 'pendentes' },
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
          </div>}
          {controlsOpen && <FilterSheet
            open={sheetOpen}
            onClose={() => setSheetOpen(false)}
            filters={filters}
            setFilter={setFilter}
            reset={reset}
            activeCount={activeCount}
            visibleCount={visibleCount}
          />}
        </>
      )}
    </div>
  );
}
