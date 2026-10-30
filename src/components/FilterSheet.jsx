import React from 'react';
import { X } from '@phosphor-icons/react';
import ChoiceGroup from './ChoiceGroup.jsx';
import NumberStepper from './NumberStepper.jsx';

export default function FilterSheet({
  open, onClose, filters, setFilter, reset, activeCount, visibleCount,
}) {
  const dialogRef = React.useRef(null);
  const openerRef = React.useRef(null);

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
          <button type="button" className="nexo-filter-clear" disabled={!activeCount} onClick={reset}>
            limpar
          </button>
          <h2 id="nexo-filter-sheet-title">filtros</h2>
          <button type="button" aria-label="Fechar filtros" onClick={close}><X size={19} /></button>
        </div>
        <div className="nexo-filter-sheet-scroll">
          <section className="nexo-filter-sheet-section nexo-filter-sheet-priority">
            <h3>prioridade</h3>
            <ChoiceGroup
              label="prioridade"
              value={filters.priority}
              multiple
              onChange={(value) => setFilter('priority', value)}
              options={[
                { value: 'alta', label: 'alta' },
                { value: 'media', label: 'média' },
                { value: 'baixa', label: 'baixa' },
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
                value={filters.maxMinutes ?? 120}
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
          <button type="button" className="primary" onClick={close}>ver {visibleCount} tarefas</button>
        </div>
      </div>
    </dialog>
  );
}
