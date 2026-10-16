import React from 'react';
import { Plus, X } from '@phosphor-icons/react';

const categories = ['Programação', 'Escrita', 'Estudo', 'Design'];

export default function RuleFormDialog({
  name, description, category, trigger, action, onNameChange, onDescriptionChange, onCategoryChange, onTriggerChange, onActionChange, onSave, onClose,
}) {
  return (
    <>
      <h2>Nova regra</h2>
      <label>
        Nome da regra
        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Ex.: Modo Zen"
        />
      </label>
      <label>
        Categoria
        <select value={category} onChange={(e) => onCategoryChange(e.target.value)}>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label>
        Descrição / condição
        <textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Quando... então..."
        />
      </label>
      <button
        className="primary focus-settings-save"
        disabled={!name.trim()}
        onClick={() => {
          onSave(name, description, category, trigger, action);
          onClose();
        }}
      >
        <Plus size={17} /> Criar regra
      </button>
    </>
  );
}
