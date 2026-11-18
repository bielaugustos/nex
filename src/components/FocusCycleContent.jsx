import React from 'react';
import { ArrowRight, PencilSimple, Sparkle, Trash } from '@phosphor-icons/react';
import FocusPagination from './FocusPagination.jsx';
import WaveDivider from './WaveDivider.jsx';
import { ROUTINE_PRESETS, plannedBreakMinutes } from '../lib/focusCycle.js';

const cyclePresetKeys = ['classic', 'extended', 'regular'];
const PAGE_SIZE = 4;

export default function FocusCycleContent({
  cycle,
  customRoutines = [],
  cycleHistory = [],
  onConfigure,
  onSetDuration,
  onNewRoutine,
  onEditRoutine,
  onDeleteRoutine,
  routineActionsDisabled = false,
  disabled = false,
}) {
  const [page, setPage] = React.useState(0);
  const routines = React.useMemo(() => [
    ...cyclePresetKeys.map((preset) => ({ ...ROUTINE_PRESETS[preset], id: preset, preset })),
    ...customRoutines.map((item) => ({ ...item, preset: `custom:${item.id}` })),
  ], [customRoutines]);
  const pages = Math.max(1, Math.ceil(routines.length / PAGE_SIZE));
  const visibleRoutines = routines.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const routine = cycle.routine || ROUTINE_PRESETS.classic;

  React.useEffect(() => {
    setPage((current) => Math.min(current, pages - 1));
  }, [pages]);

  return (
    <section className="cycle-controls" aria-label="Ciclos">
      <div className="cycle-controls-content">
        <div className="cycle-mode-section">
          <div className="cycle-mode-heading">
            <div className="cycle-mode-heading-title">
              <strong>modos de ciclos</strong>
              <div className="cycle-mode-heading-actions">
                {onNewRoutine && (
                  <button
                    type="button"
                    className="text-action cycle-new-button"
                    disabled={disabled}
                    onClick={onNewRoutine}
                  >
                    <Sparkle size={13} weight="fill" aria-hidden="true" />
                    novo ciclo
                  </button>
                )}
                {pages > 1 && (
                  <button
                    type="button"
                    className="cycle-mode-page-next-button"
                    aria-label="Próxima página de modos de ciclos"
                    title="Próxima página"
                    onClick={() => setPage((current) => (current + 1) % pages)}
                  >
                    <ArrowRight size={14} weight="bold" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <span>• {routine.focusMinutes}min | {routine.shortBreakMinutes}min | {routine.longBreakMinutes}min ({routine.focusCount} atividades)</span>
          </div>
          <div className="cycle-mode-pagination">
            <div className="cycle-mode-options" role="listbox" aria-label="Modos de ciclos">
              {visibleRoutines.map((item) => {
                const selected = cycle.preset === item.preset;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`cycle-mode-option${selected ? ' is-selected' : ''}`}
                    disabled={disabled || (cycle.completedFocus || 0) > 0}
                    onClick={() => {
                      onConfigure({
                        preset: item.preset,
                        routine: item,
                        completedFocus: 0,
                        pendingBreak: false,
                      });
                      onSetDuration(item.focusMinutes * 60);
                    }}
                  >
                    <span>{(item.name || item.label).toLowerCase()}</span>
                  </button>
                );
              })}
            </div>
            <FocusPagination
              pages={pages}
              page={page}
              onChange={setPage}
              label="Paginação dos modos de ciclos"
            />
          </div>
        </div>
        <WaveDivider color="#1e1e1e" waves={18} amplitude={9} strokeWidth={2} />
        <section className="cycle-routine-library" aria-label="Biblioteca de rotinas">
          <div className="cycle-routine-library-heading">
            <strong>biblioteca de ciclos</strong>
            <span>{routines.length}</span>
          </div>
          <div className="cycle-routine-list">
            {routines.map((item) => (
              <article
                className={`cycle-routine-card${cycle.preset === item.preset ? ' is-selected' : ''}${item.preset.startsWith('custom:') && (onEditRoutine || onDeleteRoutine) ? ' has-actions' : ''}`}
                key={item.id}
              >
                <div className="cycle-routine-card-heading">
                  {cycle.preset === item.preset && (
                    <span className="cycle-routine-in-use" aria-label="Em uso" title="Em uso" />
                  )}
                  <strong>{(item.name || item.label).toLowerCase()}</strong>
                </div>
                <p>
                  {item.focusMinutes}min foco · {item.shortBreakMinutes}min pausa curta
                  <br />
                  · {item.focusCount} atividades
                </p>
                {item.preset.startsWith('custom:') && (onEditRoutine || onDeleteRoutine) && (
                  <div className="cycle-routine-card-actions rule-entry-actions">
                    {onEditRoutine && (
                      <button
                        type="button"
                        aria-label={`Editar rotina ${item.name || item.label}`}
                        title="Editar rotina"
                        disabled={routineActionsDisabled}
                        onClick={() => onEditRoutine(item)}
                      >
                        <PencilSimple size={15} aria-hidden="true" />
                      </button>
                    )}
                    {onDeleteRoutine && (
                      <button
                        type="button"
                        className="entry-action-delete"
                        aria-label={`Remover rotina ${item.name || item.label}`}
                        title="Remover rotina"
                        disabled={routineActionsDisabled}
                        onClick={() => onDeleteRoutine(item)}
                      >
                        <Trash size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
        {cycleHistory.length > 0 && (
          <p className="session-history-line cycle-history-line" aria-label="Resumo do histórico de ciclos">
            {cycleHistory.length} registros de ciclo
          </p>
        )}
      </div>
    </section>
  );
}
