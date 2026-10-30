import React from 'react';

export default function ChoiceGroup({
  label, options, value, onChange, multiple = false, variant = 'chips',
}) {
  const selected = multiple ? value : [value];
  return (
    <div className={`nexo-choice-group nexo-choice-group-${variant}`} role={multiple ? 'group' : 'radiogroup'} aria-label={label}>
      {options.map((option) => {
        const checked = selected.includes(option.value);
        return (
          <label className={`nexo-choice-option${checked ? ' is-selected' : ''}`} key={option.value}>
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={multiple ? undefined : label}
              value={option.value}
              checked={checked}
              onChange={() => {
                if (!multiple) {
                  onChange(option.value);
                  return;
                }
                onChange(checked
                  ? value.filter((item) => item !== option.value)
                  : [...value, option.value]);
              }}
            />
            <span>{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}
