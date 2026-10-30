import React from 'react';

export default function PlanningToggle({ enabled, onChange }) {
  return (
    <article className="planning-toggle-card">
      <span>planejamento</span>
      <label className="planning-toggle">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span aria-hidden="true"><i /></span>
      </label>
    </article>
  );
}
