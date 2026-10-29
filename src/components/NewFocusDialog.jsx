import React from 'react';
import { ArrowDown, Hand, HandGrabbing, Target } from '@phosphor-icons/react';
import DurationStepper from './DurationStepper.jsx';
import { focusIconOptions, focusIcons } from './focusIcons';
import { focusColors } from './focusColors';

export default function NewFocusDialog({
  name, duration, color, icon, onNameChange, onDurationChange, onColorChange, onIconChange, onSave, onClose,
}) {
  const [personalizationOpen, setPersonalizationOpen] = React.useState(false);
  const SelectedIcon = focusIcons[icon] || Target;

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
            <ArrowDown size={18} weight="bold" aria-hidden="true" />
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
        <button
          type="button"
          className="focus-personalization-toggle"
          aria-expanded={personalizationOpen}
          aria-controls="focus-personalization"
          onClick={() => setPersonalizationOpen((open) => !open)}
        >
          <strong className="focus-personalization-label">misc</strong>
          <span className="focus-personalization-summary">
            <i style={{ '--focus-color': color }} aria-hidden="true" />
            <SelectedIcon size={21} aria-hidden="true" />
          </span>
        </button>
      </div>
      <div className="new-focus-actions">
        <span className="focus-personalization-caption">personalização</span>
        <button
          type="button"
          className="focus-personalization-handle"
          aria-label={personalizationOpen ? 'Fechar personalização' : 'Abrir personalização'}
          aria-expanded={personalizationOpen}
          aria-controls="focus-personalization"
          onClick={() => setPersonalizationOpen((open) => !open)}
        >
          {personalizationOpen
            ? <HandGrabbing size={18} aria-hidden="true" />
            : <Hand size={18} aria-hidden="true" />}
        </button>
        <button
          className="primary start focus-settings-save"
          disabled={!name.trim() || Number(duration) < 1}
          onClick={onSave}
        >
          criar foco
        </button>
      </div>
      <div className={`focus-personalization-panel${personalizationOpen ? ' is-open' : ''}`}>
        {personalizationOpen && (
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
                    aria-label={label}
                    title={label}
                    onClick={() => onIconChange(iconName)}
                  >
                    <Icon size={18} />
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        )}
      </div>
    </>
  );
}
