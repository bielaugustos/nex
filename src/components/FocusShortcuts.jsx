import React from 'react';
import PlanningToggle from './PlanningToggle.jsx';

export default function FocusShortcuts({
  cycle,
  planningEnabled,
  onCycleChange,
  onPlanningChange,
  cycleDisabled = false,
  wrapperClassName = 'focus-feature-cards',
  children,
}) {
  return (
    <div className={wrapperClassName} aria-label="Recursos de foco">
      <article className="focus-feature-card">
        <span>ciclos</span>
        {cycle.completedFocus > 0 && (
          <b className="focus-feature-badge" aria-hidden="true">{cycle.completedFocus}</b>
        )}
        <label className="ios-focus-toggle">
          <input
            type="checkbox"
            checked={cycle.enabled}
            disabled={cycleDisabled}
            onChange={(event) => onCycleChange(event.target.checked)}
          />
          <span aria-hidden="true"><i /></span>
        </label>
      </article>
      <PlanningToggle
        enabled={planningEnabled}
        onChange={onPlanningChange}
      />
      {children}
    </div>
  );
}
