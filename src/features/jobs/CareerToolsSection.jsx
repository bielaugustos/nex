import React from 'react';
import { CaretDown } from '@phosphor-icons/react';

/** Native disclosure keeps summaries visible and controls keyboard-accessible. */
export default function CareerToolsSection({
  id, title, subtitle, icon: Icon, defaultOpen = false, compact = false, children,
}) {
  return (
    <details
      id={id}
      className={`nexo-career-tools${compact ? ' is-compact' : ''}`}
      open={defaultOpen ? true : undefined}
    >
      <summary className="nexo-career-tools-summary">
        {Icon && (
          <span className="nexo-career-tools-icon" aria-hidden="true">
            <Icon size={19} weight="duotone" />
          </span>
        )}
        <span className="nexo-career-tools-heading">
          <strong>{title}</strong>
          {subtitle && <small>{subtitle}</small>}
        </span>
        <CaretDown
          className="nexo-career-tools-chevron"
          size={18}
          weight="bold"
          aria-hidden="true"
        />
      </summary>
      <div className="nexo-career-tools-body">{children}</div>
    </details>
  );
}
