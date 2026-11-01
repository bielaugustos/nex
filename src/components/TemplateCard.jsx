import React from 'react';

export default function TemplateCard({ template, onSelect, selected = false }) {
  return (
    <button
      className={`template${selected ? ' is-selected' : ''}`}
      key={template.name}
      onClick={() => onSelect(template)}
    >
      <b>{template.name}</b>
      <small>{template.description}</small>
    </button>
  );
}
