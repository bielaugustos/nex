import React from 'react';
import { Plus } from '@phosphor-icons/react';

export default function RuleFormDialog({
  name, description, category, categories, trigger, action, onNameChange,
  onDescriptionChange, onCategoryChange, onTriggerChange, onActionChange, onSave, onClose,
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
        Gatilho
        <select value={trigger} onChange={(e) => onTriggerChange(e.target.value)}>
          <option value="focus_start">Ao iniciar o foco</option>
          <option value="focus_end">Ao concluir o foco</option>
          <option value="manual">Manual</option>
        </select>
      </label>
      <label>
        Ação
        <select value={action} onChange={(e) => onActionChange(e.target.value)}>
          <option value="reminder">Lembrete</option>
          <option value="checklist">Confirmação</option>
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
