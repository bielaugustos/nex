import React from 'react';

export default function Toggle({ checked, onChange, label }) {
  return (
    <button
      aria-label={label}
      aria-pressed={checked}
      className={'switch ' + (checked ? 'on' : '')}
      onClick={onChange}
    >
      <span />
    </button>
  );
}
