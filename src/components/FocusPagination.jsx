import React from 'react';

export default function FocusPagination({ pages, page, onChange, label }) {
  if (pages <= 1) return null;

  return (
    <nav className="focus-pagination" aria-label={label}>
      {Array.from({ length: pages }, (_, index) => (
        <button
          key={index}
          type="button"
          className={index === page ? 'is-active' : ''}
          aria-label={`Página ${index + 1} de ${pages}`}
          aria-current={index === page ? 'page' : undefined}
          onClick={() => onChange(index)}
        >
          <span aria-hidden="true" />
        </button>
      ))}
    </nav>
  );
}
