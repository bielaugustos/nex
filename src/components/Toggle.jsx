import React from 'react';

export default function Toggle({ checked, onChange, label }) {
  return (
    <label className="ios-focus-toggle">
      <input
        type="checkbox"
        checked={checked}
        aria-label={label}
        onChange={onChange}
      />
      <span aria-hidden="true"><i /></span>
    </label>
  );
}
