import React from 'react';
import { Gear, Target, Leaf, GraduationCap, PlusCircle } from '@phosphor-icons/react';
import { focusIcons } from './focusIcons';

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
        {modes.map((m) => {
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
    </>
  );
}
