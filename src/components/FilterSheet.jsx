import React from 'react';
import { CaretDown } from '@phosphor-icons/react';
import ChoiceGroup from './ChoiceGroup.jsx';
import NumberStepper from './NumberStepper.jsx';

export default function FilterSheet({
  open, onClose, filters, setFilter, reset, activeCount, visibleCount,
}) {
  const dialogRef = React.useRef(null);
  const openerRef = React.useRef(null);
  const durationValue = filters.maxMinutes ?? 120;
  const durationProgress = ((durationValue - 15) / (120 - 15)) * 100;

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) {
      openerRef.current = document.activeElement;
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
    return undefined;
  }, [open]);

  const close = () => {
    onClose();
    requestAnimationFrame(() => openerRef.current?.focus());
  };

  return (
    <dialog
      ref={dialogRef}
      className="nexo-filter-sheet"
      aria-labelledby="nexo-filter-sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="nexo-filter-sheet-content">
        <div className="nexo-filter-sheet-grabber" aria-hidden="true" />
        <div className="nexo-filter-sheet-header">
          <h2 id="nexo-filter-sheet-title">filtros</h2>
          <button type="button" aria-label="Fechar filtros" onClick={close}>
            <CaretDown size={18} weight="bold" />
          </button>
        </div>
        <div className="nexo-filter-sheet-scroll">
          <fieldset className="nexo-filter-sheet-section nexo-filter-sheet-priority nexo-task-priority">
            <legend>prioridade</legend>
            {[
              ['alta', 'alta'],
              ['media', 'média'],
              ['baixa', 'baixa'],
            ].map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="filter-priority"
                  value={value}
                  checked={filters.priority[0] === value}
                  onChange={() => setFilter('priority', [value])}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <section className="nexo-filter-sheet-section nexo-filter-sheet-view">
            <h3>visualização</h3>
            <ChoiceGroup
              label="visualização"
              value={filters.period}
              onChange={(value) => setFilter('period', value)}
              options={[
                { value: 'dia', label: 'lista' },
                { value: 'semana', label: 'semana' },
                { value: 'mes', label: 'mês' },
              ]}
            />
          </section>

          <section className="nexo-filter-sheet-section nexo-filter-sheet-duration">
            <div className="nexo-filter-sheet-section-heading">
              <h3>duração máxima</h3>
              <strong>{filters.maxMinutes === null ? 'sem limite' : `${filters.maxMinutes} min`}</strong>
            </div>
            <div className="nexo-filter-range-row">
              <input
                type="range"
                min="15"
                max="120"
                step="5"
                value={durationValue}
                style={{ '--duration-progress': `${durationProgress}%` }}
                aria-label="Duração máxima em minutos"
                onChange={(event) => setFilter('maxMinutes', Number(event.target.value))}
              />
              <NumberStepper
                value={filters.maxMinutes}
                onChange={(value) => setFilter('maxMinutes', value)}
              />
            </div>
            <div className="nexo-filter-presets" aria-label="Limites rápidos">
              {[15, 30, 60].map((minutes) => (
                <button
                  type="button"
                  key={minutes}
                  className={filters.maxMinutes === minutes ? 'is-selected' : ''}
                  onClick={() => setFilter('maxMinutes', minutes)}
                >
                  {minutes} min
                </button>
              ))}
              <button
                type="button"
                className={filters.maxMinutes === null ? 'is-selected' : ''}
                aria-label="Sem limite de duração"
                onClick={() => setFilter('maxMinutes', null)}
              >
                ∞
              </button>
            </div>
          </section>

          <section className="nexo-filter-sheet-section nexo-filter-sheet-sort">
            <h3>ordenar por</h3>
            <ChoiceGroup
              label="ordenar por"
              value={filters.sort.key}
              onChange={(key) => setFilter('sort', { key })}
              options={[
                { value: 'prioridade', label: 'prioridade' },
                { value: 'nome', label: 'nome' },
                { value: 'data', label: 'data' },
                { value: 'tempo', label: 'tempo' },
                { value: 'manual', label: 'ordem manual' },
              ]}
            />
          </section>

          <section className="nexo-filter-sheet-section nexo-filter-sheet-direction">
            <h3>ordem</h3>
            <div className="nexo-filter-direction" role="group" aria-label="Direção da ordenação">
              <button type="button" className={filters.sort.dir === 'asc' ? 'is-selected' : ''} onClick={() => setFilter('sort', { dir: 'asc' })}>ascendente</button>
              <button type="button" className={filters.sort.dir === 'desc' ? 'is-selected' : ''} onClick={() => setFilter('sort', { dir: 'desc' })}>descendente</button>
            </div>
          </section>

        </div>
        <div className="nexo-filter-sheet-footer">
          <button type="button" disabled={!activeCount} onClick={reset}>limpar tudo</button>
          <button type="button" className="primary start" onClick={close}>ver {visibleCount} tarefas</button>
        </div>
      </div>
    </dialog>
  );
}
