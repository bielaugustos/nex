import React from 'react';

export default function TemplateCard({ template, onSelect, selected = false }) {
  return (
    <button
      type="button"
      className={`template${selected ? ' is-selected' : ''}`}
      key={template.name}
      onClick={() => onSelect(template)}
    >
      <span className="template-tag">
        {template.name.toLocaleLowerCase('pt-BR').includes('pausa') ? 'pausa' : 'foco'}
      </span>
      <b>{template.name}</b>
      <small>{template.description}</small>
    </button>
  );
}
