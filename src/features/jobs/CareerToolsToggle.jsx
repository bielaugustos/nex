import React from 'react';
import Toggle from '../../components/Toggle.jsx';

export default function CareerToolsToggle({ label, checked, onChange, disabled = false }) {
  return (
    <div className="nexo-career-toggle-row">
      <span>{label}</span>
      <Toggle
        label={label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}
