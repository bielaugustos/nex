import React from 'react';
import { Gear, Target, Leaf, GraduationCap, PlusCircle } from '@phosphor-icons/react';
import { focusIcons } from './focusIcons';
import FocusPagination from './FocusPagination.jsx';

const defaultModeIcons = {
  'Foco profundo': Target,
  Leve: Leaf,
  Estudo: GraduationCap,
  Novo: PlusCircle,
};

export default function ModeSelector({
  modes,
  mode,
  onModeChange,
  onNewMode,
  onManageModes,
  modeColors = {},
  modeIcons = {},
  durations = {},
}) {
  const [page, setPage] = React.useState(0);
  const regularModes = modes.filter((item) => item !== 'Novo');
  const pageSize = 3;
  const pages = Math.max(1, Math.ceil(regularModes.length / pageSize));
  const visibleModes = regularModes.slice(page * pageSize, (page + 1) * pageSize);

  React.useEffect(() => {
    setPage((current) => Math.min(current, pages - 1));
  }, [pages]);

  React.useEffect(() => {
    const activeIndex = regularModes.indexOf(mode);
    if (activeIndex >= 0) setPage(Math.floor(activeIndex / pageSize));
  }, [mode, regularModes]);

  const selectedDuration = durations[mode];
  const selectedDurationLabel = Number.isFinite(selectedDuration)
    ? `${Math.round(selectedDuration / 60)} min`
    : '';

  return (
    <>
      <div className="focus-modes-title">
        <h3>
          MODOS DE FOCO
          {selectedDurationLabel && (
            <span className="mode-section-duration">· {selectedDurationLabel}</span>
          )}
        </h3>
        <button type="button" onClick={onManageModes} aria-label="Ajustar modos de foco" title="Ajustar modos de foco">
          <Gear size={16} />
        </button>
      </div>
      <div className="mode-grid">
        {[...visibleModes, 'Novo'].map((m) => {
          const Icon = focusIcons[modeIcons[m]] || modeIcons[m] || defaultModeIcons[m] || PlusCircle;
          const isActive = mode === m;
          const isNew = m === 'Novo';
          return (
            <button
              key={m}
              className={'mode ' + (isActive ? 'active ' : '') + (
                isNew ? 'mode-new' : m === 'Leve' ? 'mode-light' : m === 'Estudo' ? 'mode-study' : modeColors[m] ? 'mode-custom' : ''
              )}
              style={modeColors[m] ? { '--mode-color': modeColors[m] } : undefined}
              onClick={() => (isNew ? onNewMode() : onModeChange(isActive ? null : m))}
            >
              <Icon size={20} />
              <b>{m}</b>
            </button>
          );
        })}
      </div>
      <FocusPagination
        pages={pages}
        page={page}
        onChange={setPage}
        label="Paginação dos modos de foco"
      />
    </>
  );
}
