import React from 'react';
import { focusColors } from './focusColors';

export default function NewGoalDialog({ name, color, onNameChange, onColorChange, onSave }) {
  return (
    <>
      <header className="focus-create-intro">
        <h2>nova atividade</h2>
        <p>defina uma atividade para começar.</p>
      </header>
      <label>
        nome
        <input
          className="nexo-welcome-neobrutalist-input"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="ex: atividade de casa"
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
        className="primary start focus-settings-save"
        disabled={!name.trim()}
        onClick={onSave}
      >
        criar atividade
      </button>
    </>
  );
}
