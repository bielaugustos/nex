import React from 'react';
import { Check, Plus } from '@phosphor-icons/react';

export default function RuleFormDialog({
<<<<<<< HEAD
  name, description, category, categories, trigger, action, afterMinutes, isEditing = false, onNameChange,
  onDescriptionChange, onCategoryChange, onTriggerChange, onActionChange, onAfterMinutesChange, onSave, onClose,
=======
  name, description, category, categories, trigger, action, afterMinutes, afterFocuses, isEditing = false, onNameChange,
  onDescriptionChange, onCategoryChange, onTriggerChange, onActionChange, onAfterMinutesChange, onAfterFocusesChange, onSave, onClose,
>>>>>>> feat/rules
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
        <select
          value={category}
          disabled={trigger === 'cycle_focus_count' || trigger === 'break_end'}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label>
        Gatilho
        <select value={trigger} onChange={(e) => onTriggerChange(e.target.value)}>
          <option value="focus_start">Ao iniciar o foco</option>
          <option value="focus_end">Ao concluir o foco</option>
          <option value="focus_elapsed">Após tempo de foco</option>
<<<<<<< HEAD
=======
          <option value="cycle_focus_count">A cada número de focos registrados</option>
          <option value="break_end">Ao concluir um descanso</option>
>>>>>>> feat/rules
          <option value="manual">Manual</option>
        </select>
      </label>
      {trigger === 'focus_elapsed' && (
        <label>
          Minutos de foco efetivo (1 a 480)
          <input type="number" min="1" max="480" step="1" value={afterMinutes} onChange={(e) => onAfterMinutesChange(e.target.value)} />
        </label>
      )}
<<<<<<< HEAD
=======
      {trigger === 'cycle_focus_count' && (
        <label>
          Número de focos (1 a 12)
          <input
            type="number"
            min="1"
            max="12"
            step="1"
            value={afterFocuses}
            onChange={(e) => onAfterFocusesChange(e.target.value)}
          />
        </label>
      )}
>>>>>>> feat/rules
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
<<<<<<< HEAD
        disabled={!name.trim() || (trigger === 'focus_elapsed' && (!Number.isInteger(Number(afterMinutes)) || Number(afterMinutes) < 1 || Number(afterMinutes) > 480))}
        onClick={() => {
          onSave(name, description, category, trigger, action, afterMinutes);
=======
        disabled={!name.trim()
          || (trigger === 'focus_elapsed' && (!Number.isInteger(Number(afterMinutes)) || Number(afterMinutes) < 1 || Number(afterMinutes) > 480))
          || (trigger === 'cycle_focus_count' && (!Number.isInteger(Number(afterFocuses)) || Number(afterFocuses) < 1 || Number(afterFocuses) > 12))}
        onClick={() => {
          onSave(name, description, category, trigger, action, afterMinutes, afterFocuses);
>>>>>>> feat/rules
          onClose();
        }}
      >
        {isEditing ? <Check size={17} /> : <Plus size={17} />}
        {isEditing ? 'Salvar alterações' : 'Criar regra'}
      </button>
    </>
  );
}
