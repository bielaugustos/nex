import React from 'react';
import { ArrowDown, ArrowUp, Trash } from '@phosphor-icons/react';
import DurationStepper from './DurationStepper.jsx';
import { WaveDivider } from './WaveDivider.jsx';
import { focusIconOptions, focusIcons } from './focusIcons';
import { focusColors } from './focusColors';

export default function FocusSettingsItem({ item, index, showDivider, update, move, remove }) {
  const SelectedIcon = focusIcons[item.icon] || focusIcons.target;

  return (
    <div className="focus-settings-item">
      <div className="focus-settings-fields">
        <label className="focus-settings-name-field">
          nome
          <input
            className="nexo-welcome-neobrutalist-input"
            value={item.name}
            aria-label="Nome do foco"
            onChange={(event) => update(index, 'name', event.target.value)}
          />
        </label>

        <div className="focus-settings-core">
          <label className="focus-settings-duration-field">
            duração
            <DurationStepper
              value={Math.round(item.duration / 60)}
              onChange={(value) => update(index, 'duration', Number(value) * 60)}
            />
          </label>

          <div className="focus-settings-misc">
            <span>misc</span>
            <div className="focus-settings-misc-controls">
              <i style={{ '--focus-color': item.color }} aria-hidden="true" />
              <SelectedIcon size={24} aria-hidden="true" />
              <div className="focus-settings-actions">
                <button type="button" onClick={() => move(index, -1)} aria-label="Mover para cima">
                  <ArrowUp size={15} />
                </button>
                <button type="button" onClick={() => move(index, 1)} aria-label="Mover para baixo">
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Excluir o foco "${item.name}"?`)) remove();
                  }}
                  aria-label="Excluir foco"
                >
                  <Trash size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="focus-settings-personalization">
          <div className="focus-settings-colors" aria-label="Cor do foco">
            {focusColors.map(({ name, value }) => (
              <button
                type="button"
                key={name}
                className={item.color === value ? 'selected' : ''}
                style={{ '--focus-color': value }}
                aria-label={name}
                title={name}
                onClick={() => update(index, 'color', value)}
              />
            ))}
          </div>
          <div className="focus-settings-icon-options">
            {focusIconOptions.map(({ name, label, Icon }) => (
              <button
                type="button"
                key={name}
                className={item.icon === name ? 'selected' : ''}
                aria-label={`Ícone ${label}`}
                title={label}
                onClick={() => update(index, 'icon', name)}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>
        </div>
      </div>
      {showDivider && <WaveDivider color="#8A8A8E" waves={18} amplitude={9} strokeWidth={2} />}
    </div>
  );
}
