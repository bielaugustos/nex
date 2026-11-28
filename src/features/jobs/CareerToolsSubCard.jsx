import React from 'react';

export default function CareerToolsSubCard({ icon: Icon, title, description, children }) {
  return (
    <section className="nexo-career-subcard">
      {Icon && (
        <span className="nexo-career-subcard-icon" aria-hidden="true">
          <Icon size={18} weight="duotone" />
        </span>
      )}
      <div className="nexo-career-subcard-copy">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}
