import React from 'react';
import { Plus } from '@phosphor-icons/react';
import { focusColors } from './focusColors';

export default function NewGoalDialog({ name, color, onNameChange, onColorChange, onSave }) {
  return (
    <>
      <h2>Novo objetivo</h2>
      <label>
        Nome do objetivo
        <input
          className="nexo-welcome-neobrutalist-input"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Ex.: Leitura"
        />
      </label>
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
      <button
        className="primary focus-settings-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
        disabled={!name.trim()}
        onClick={onSave}
      >
        Criar objetivo
        <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
          <Plus size={11} aria-hidden="true" />
        </span>
      </button>
    </>
  );
}
