import React from 'react';
import { Check, Plus } from '@phosphor-icons/react';

export default function RuleFormDialog({
  name, description, category, categories, trigger, action, afterMinutes, isEditing = false, onNameChange,
  onDescriptionChange, onCategoryChange, onTriggerChange, onActionChange, onAfterMinutesChange, onSave, onClose,
}) {
  return (
    <>
      <h2>{isEditing ? 'Editar regra' : 'Nova regra'}</h2>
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
          <option value="focus_elapsed">Após tempo de foco</option>
          <option value="manual">Manual</option>
        </select>
      </label>
      {trigger === 'focus_elapsed' && (
        <label>
          Minutos de foco efetivo (1 a 480)
          <input type="number" min="1" max="480" step="1" value={afterMinutes} onChange={(e) => onAfterMinutesChange(e.target.value)} />
        </label>
      )}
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
        disabled={!name.trim() || (trigger === 'focus_elapsed' && (!Number.isInteger(Number(afterMinutes)) || Number(afterMinutes) < 1 || Number(afterMinutes) > 480))}
        onClick={() => {
          onSave(name, description, category, trigger, action, afterMinutes);
          onClose();
        }}
      >
        {isEditing ? <Check size={17} /> : <Plus size={17} />}
        {isEditing ? 'Salvar alterações' : 'Criar regra'}
      </button>
    </>
  );
}
