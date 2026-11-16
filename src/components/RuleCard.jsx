import React from 'react';
import { Bell, PencilSimple, Trash, Timer } from '@phosphor-icons/react';
import Toggle from './Toggle';

export default function RuleCard({ rule, onToggle, onEdit, onDelete }) {
  return (
    <div className="rule" key={rule.id}>
      <div className="rule-card-actions">
        <div className="entry-actions rule-entry-actions">
          <button
            className="entry-action-edit"
            type="button"
            onClick={() => onEdit(rule)}
            aria-label={`Editar ${rule.name}`}
            title="Editar regra"
          >
            <PencilSimple size={15} aria-hidden="true" />
            <span>Editar</span>
          </button>
          <button
            className="entry-action-delete"
            type="button"
            onClick={() => onDelete(rule.id)}
            aria-label={`Excluir ${rule.name}`}
            title="Excluir regra"
          >
            <Trash size={15} aria-hidden="true" />
            <span>Excluir</span>
          </button>
        </div>
        <div className="rule-actions">
          <Toggle
            checked={rule.enabled}
            onChange={() => onToggle(rule.id)}
            label={`Alternar ${rule.name}`}
          />
        </div>
      </div>
      <div className="rule-info">
        <b>{rule.name}</b>
        <p>{rule.description}</p>
        <span className="rule-detail-line">
          <Timer size={14} weight="bold" aria-hidden="true" />
          <span><small>quando dispara</small>{rule.trigger === 'focus_start'
            ? 'Ao iniciar o foco'
            : rule.trigger === 'focus_end'
              ? 'Ao concluir o foco'
              : rule.trigger === 'focus_elapsed'
                ? `Após ${rule.afterMinutes} min de foco`
                : rule.trigger === 'cycle_focus_count'
                  ? `A cada ${rule.afterFocuses} focos registrados · somente em ciclos ativos`
                  : rule.trigger === 'break_end'
                    ? 'Ao concluir um descanso'
                    : rule.trigger === 'manual'
                      ? 'Manual'
                      : 'Regra antiga: sem gatilho'}</span>
        </span>
        <span className="rule-detail-line">
          <Bell size={14} weight="bold" aria-hidden="true" />
          <span><small>o que faz</small>{rule.action === 'checklist' ? 'Confirmação' : 'Lembrete'}</span>
        </span>
      </div>
    </div>
  );
}
