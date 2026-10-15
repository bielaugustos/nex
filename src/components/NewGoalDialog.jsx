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
      <button className="primary focus-settings-save" disabled={!name.trim()} onClick={onSave}>
        <Plus size={17} /> Criar objetivo
      </button>
    </>
  );
}
