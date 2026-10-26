import React from 'react';
import { CaretDown, Plus, Target } from '@phosphor-icons/react';
import { focusIconOptions, focusIcons } from './focusIcons';
import { focusColors } from './focusColors';

export default function NewFocusDialog({
  name, duration, color, icon, onNameChange, onDurationChange, onColorChange, onIconChange, onSave,
}) {
  const [personalizationOpen, setPersonalizationOpen] = React.useState(false);
  const SelectedIcon = focusIcons[icon] || Target;

  return (
    <>
      <header className="focus-create-intro">
        <h2 id="new-focus-title">Novo foco</h2>
        <p>Defina uma atividade para começar sua próxima sessão.</p>
      </header>
      <label>
        Nome do foco
        <input
          className="nexo-welcome-neobrutalist-input"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Ex.: Leitura"
        />
      </label>
      <label>
        Duração (minutos)
        <input
          className="nexo-welcome-neobrutalist-input"
          type="number"
          min="1"
          max="180"
          value={duration}
          onChange={(event) => onDurationChange(event.target.value)}
        />
      </label>
      <button
        type="button"
        className="focus-personalization-toggle"
        aria-expanded={personalizationOpen}
        aria-controls="focus-personalization"
        onClick={() => setPersonalizationOpen((open) => !open)}
      >
        <span>Personalização</span>
        <span className="focus-personalization-summary">
          <i style={{ '--focus-color': color }} aria-hidden="true" />
          <SelectedIcon size={21} aria-hidden="true" />
          <CaretDown size={16} aria-hidden="true" />
        </span>
      </button>
      {personalizationOpen && (
        <div id="focus-personalization">
          <fieldset className="focus-colors">
            <legend>Cor</legend>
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
            <legend>Ícone</legend>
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
      <button
        className="primary focus-settings-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
        disabled={!name.trim() || Number(duration) < 1}
        onClick={onSave}
      >
        Criar foco
        <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
          <Plus size={11} aria-hidden="true" />
        </span>
      </button>
    </>
  );
}
