import React from 'react';
import { Coffee, Leaf } from '@phosphor-icons/react';

export default function TemplateCard({ template, onSelect }) {
  const Icon = template.name === 'Pausa para Café' ? Coffee : Leaf;

  return (
    <button
      className="template"
      key={template.name}
      onClick={() => onSelect(template)}
    >
      <Icon size={20} />
      <b>{template.name}</b>
      <small>{template.description}</small>
    </button>
  );
}
