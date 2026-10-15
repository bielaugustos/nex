import React from 'react';
import { MusicNoteSimple, BellSlash, Trash } from '@phosphor-icons/react';
import IconTile from './IconTile';
import Toggle from './Toggle';

export default function RuleCard({ rule, onToggle, onDelete }) {
  return (
    <div className="rule" key={rule.id}>
      <IconTile>
        {rule.icon === 'music' ? <MusicNoteSimple /> : <BellSlash />}
      </IconTile>
      <div className="rule-info">
        <b>{rule.name}</b>
        <p>{rule.description}</p>
      </div>
      <div className="rule-actions">
        <Toggle
          checked={rule.enabled}
          onChange={() => onToggle(rule.id)}
          label={`Alternar ${rule.name}`}
        />
        <button
          className="delete-rule"
          type="button"
          onClick={() => onDelete(rule.id)}
          aria-label={`Excluir ${rule.name}`}
          title="Excluir regra"
        >
          <Trash size={16} />
        </button>
      </div>
    </div>
  );
}
