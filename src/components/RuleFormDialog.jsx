import React from 'react';
import { ArrowRight, CaretDown, Check, Plus, Target, X } from '@phosphor-icons/react';

const triggerLabels = {
  focus_start: 'Ao iniciar o foco',
  focus_end: 'Ao concluir o foco',
  focus_elapsed: 'Após tempo de foco',
  cycle_focus_count: 'A cada número de focos registrados',
  break_end: 'Ao concluir um descanso',
  manual: 'Manual',
};

export default function RuleFormDialog({
  name, description, category, categories, trigger, action, afterMinutes, afterFocuses, isEditing = false, onNameChange,
  onDescriptionChange, onCategoryChange, onTriggerChange, onActionChange, onAfterMinutesChange, onAfterFocusesChange, onSave, onClose,
}) {
  const actionLabel = action === 'checklist' ? 'Confirmação' : 'Lembrete';
  const triggerLabel = triggerLabels[trigger] || 'Gatilho personalizado';
  const triggerDetails = trigger === 'focus_elapsed'
    ? `após ${afterMinutes || '—'} min`
    : trigger === 'cycle_focus_count'
      ? `a cada ${afterFocuses || '—'} foco(s)`
      : null;

  return (
    <>
      <h2>{isEditing ? 'Editar regra' : 'Nova regra'}</h2>
      <label>
        Nome da regra
        <input
          className="rule-form-input rule-form-field"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Ex.: Modo Zen"
        />
      </label>
      <label>
        Categoria
        <select
          className="rule-form-select rule-form-field"
          value={category}
          disabled={trigger === 'cycle_focus_count' || trigger === 'break_end'}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label>
        Gatilho
        <select className="rule-form-select rule-form-field" value={trigger} onChange={(e) => onTriggerChange(e.target.value)}>
          <option value="focus_start">Ao iniciar o foco</option>
          <option value="focus_end">Ao concluir o foco</option>
          <option value="focus_elapsed">Após tempo de foco</option>
          <option value="cycle_focus_count">A cada número de focos registrados</option>
          <option value="break_end">Ao concluir um descanso</option>
          <option value="manual">Manual</option>
        </select>
      </label>
      {(trigger === 'cycle_focus_count' || trigger === 'break_end') && (
        <p className="rule-trigger-hint">
          Disponível somente para modelos de rotina/ciclos ativos. A regra considera apenas eventos concluídos no histórico.
        </p>
      )}
      {trigger === 'focus_elapsed' && (
        <label>
          Minutos de foco efetivo (1 a 480)
          <input className="rule-form-field" type="number" min="1" max="480" step="1" value={afterMinutes} onChange={(e) => onAfterMinutesChange(e.target.value)} />
        </label>
      )}
      {trigger === 'cycle_focus_count' && (
        <label>
          Número de focos (1 a 12)
          <input
            className="rule-form-field"
            type="number"
            min="1"
            max="12"
            step="1"
            value={afterFocuses}
            onChange={(e) => onAfterFocusesChange(e.target.value)}
          />
        </label>
      )}
      <label>
        Ação
        <select className="rule-form-select rule-form-field" value={action} onChange={(e) => onActionChange(e.target.value)}>
          <option value="reminder">Lembrete</option>
          <option value="checklist">Confirmação</option>
        </select>
      </label>
      <label>
        Descrição / condição
        <textarea
          className="rule-form-field"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Quando... então..."
        />
      </label>
      <section className="rule-form-toast-preview" aria-live="polite" aria-label="Prévia do aviso da regra">
        <div className="rule-form-toast-actions" aria-hidden="true">
          <div className="rule-form-toast-secondary-actions">
            <span className="rule-form-toast-context-icon">
              <Target size={20} aria-hidden="true" />
            </span>
            <button type="button" className="rule-form-toast-icon-button">
              <CaretDown size={16} weight="bold" aria-hidden="true" />
            </button>
            <button type="button" className="rule-form-toast-icon-button">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="rule-form-toast-primary-actions">
            <button type="button">
              <ArrowRight size={14} aria-hidden="true" />
              Abrir
            </button>
            {action === 'checklist' && (
              <button type="button" className="rule-form-toast-complete">
                <Check size={14} aria-hidden="true" />
                Concluído
              </button>
            )}
          </div>
        </div>
        <div className="rule-form-toast-copy">
          <div className="rule-form-toast-title-row">
            <span className="rule-form-toast-context">
              1 <span aria-hidden="true">·</span> <em>{category || 'Todas'}</em>
            </span>
            <ArrowRight className="rule-form-toast-title-arrow" size={18} aria-hidden="true" />
            <strong>Regra: {name.trim() || 'Sua regra'}</strong>
          </div>
          <p>{description.trim() || 'A descrição da regra aparecerá aqui.'}</p>
          <div className="rule-form-toast-meta">
            <span>Ação: {actionLabel}</span>
            <span>Gatilho: {triggerLabel}{triggerDetails ? ` · ${triggerDetails}` : ''}</span>
          </div>
        </div>
      </section>
      <button
        className="primary focus-settings-save rule-form-save nexo-welcome-start-button nexo-welcome-neobrutalist-button"
        disabled={!name.trim()
          || (trigger === 'focus_elapsed' && (!Number.isInteger(Number(afterMinutes)) || Number(afterMinutes) < 1 || Number(afterMinutes) > 480))
          || (trigger === 'cycle_focus_count' && (!Number.isInteger(Number(afterFocuses)) || Number(afterFocuses) < 1 || Number(afterFocuses) > 12))}
        onClick={() => {
          onSave(name, description, category, trigger, action, afterMinutes, afterFocuses);
          onClose();
        }}
      >
        {isEditing ? 'Salvar alterações' : 'Criar regra'}
        <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
          {isEditing ? <Check size={11} aria-hidden="true" /> : <Plus size={11} aria-hidden="true" />}
        </span>
      </button>
    </>
  );
}
