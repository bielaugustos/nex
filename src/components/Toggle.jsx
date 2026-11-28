import React from 'react';

export default function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <label className="ios-focus-toggle">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={onChange}
      />
      <span aria-hidden="true"><i /></span>
    </label>
  );
}
