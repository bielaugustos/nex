import React from 'react';
import {
  MusicNoteSimple, BellSlash, PencilSimple, Trash,
} from '@phosphor-icons/react';
import IconTile from './IconTile';
import Toggle from './Toggle';

export default function RuleCard({ rule, onToggle, onEdit, onDelete }) {
  return (
    <div className="rule" key={rule.id}>
      <IconTile>
        {rule.icon === 'music' ? <MusicNoteSimple /> : <BellSlash />}
      </IconTile>
      <div className="rule-info">
        <b>{rule.name}</b>
        <p>{rule.description}</p>
        <small>
          {rule.trigger === 'focus_start'
            ? 'Ao iniciar o foco'
            : rule.trigger === 'focus_end'
              ? 'Ao concluir o foco'
              : rule.trigger === 'focus_elapsed'
                ? `Após ${rule.afterMinutes} min de foco`
<<<<<<< HEAD
=======
                : rule.trigger === 'cycle_focus_count'
                  ? `A cada ${rule.afterFocuses} focos registrados`
                  : rule.trigger === 'break_end'
                    ? 'Ao concluir um descanso'
>>>>>>> feat/rules
                : rule.trigger === 'manual'
                ? 'Manual'
                : 'Regra antiga: sem gatilho'}
          {' · '}
          {rule.action === 'checklist' ? 'Confirmação' : 'Lembrete'}
        </small>
      </div>
      <div className="rule-actions">
        <Toggle
          checked={rule.enabled}
          onChange={() => onToggle(rule.id)}
          label={`Alternar ${rule.name}`}
        />
        <div className="entry-actions rule-entry-actions">
          <button
            className="entry-action-edit"
            type="button"
            onClick={() => onEdit(rule)}
            aria-label={`Editar ${rule.name}`}
            title="Editar regra"
          >
            <PencilSimple size={17} aria-hidden="true" />
            <span>Editar</span>
          </button>
          <button
            className="entry-action-delete"
            type="button"
            onClick={() => onDelete(rule.id)}
            aria-label={`Excluir ${rule.name}`}
            title="Excluir regra"
          >
            <Trash size={17} aria-hidden="true" />
            <span>Excluir</span>
          </button>
        </div>
      </div>
    </div>
  );
}
