import React from 'react';
import { CaretDown } from '@phosphor-icons/react';
import DurationStepper from './DurationStepper.jsx';
import FocusTextLoop from './FocusTextLoop.jsx';
import { focusIconOptions } from './focusIcons';
import { focusColors } from './focusColors';

export default function NewFocusDialog({
  name, duration, color, icon, onNameChange, onDurationChange, onColorChange, onIconChange, onSave, onClose,
}) {
  const createButton = (
    <button
      type="button"
      className="primary start focus-settings-save"
      disabled={!name.trim() || Number(duration) < 1}
      onClick={onSave}
    >
      criar foco
    </button>
  );

  return (
    <>
      <header className="focus-create-intro">
        <div className="focus-create-title-row">
          <h2 id="new-focus-title">novo foco</h2>
          <button
            type="button"
            className="focus-create-close"
            aria-label="Fechar novo foco"
            onClick={onClose}
          >
            <CaretDown size={15} aria-hidden="true" />
          </button>
        </div>
        <p>defina uma atividade para começar.</p>
      </header>
      <label>
        nome
        <input
          className="nexo-welcome-neobrutalist-input"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="ex: foco de estudos"
        />
      </label>
      <div className="focus-setup-row">
        <label>
          duração
          <DurationStepper
            value={duration}
            onChange={onDurationChange}
          />
        </label>
        {createButton}
      </div>
      <FocusTextLoop className="new-focus-text-loop" />
      <div className="focus-personalization-panel is-open">
        <div id="focus-personalization">
          <fieldset className="focus-colors">
            <legend>cores</legend>
            <div className="focus-color-options">
              {focusColors.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={`focus-color-option ${color === item.value ? 'selected' : ''}`}
                  style={{ '--focus-color': item.value }}
                  aria-label={item.name}
                  aria-pressed={color === item.value}
                  title={item.name}
                  onClick={() => onColorChange(item.value)}
                />
              ))}
            </div>
          </fieldset>
          <fieldset className="focus-colors">
            <legend>ícones</legend>
            <div className="focus-icon-options">
              {focusIconOptions.map(({ name: iconName, label, Icon }) => (
                <button
                  key={iconName}
                  type="button"
                  className={`focus-icon-option ${icon === iconName ? 'selected' : ''}`}
                  style={{ '--focus-color': color }}
                  aria-label={label}
                  aria-pressed={icon === iconName}
                  title={label}
                  onClick={() => onIconChange(iconName)}
                >
                  <Icon size={18} />
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>
    </>
  );
}
