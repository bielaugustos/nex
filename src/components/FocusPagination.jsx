import React from 'react';

export default function FocusPagination({ pages, page, onChange, label }) {
  const visibleDots = 6;

  return (
    <nav className="focus-pagination" aria-label={label}>
      {Array.from({ length: visibleDots }, (_, index) => {
        const available = index < pages;
        return (
        <button
          key={index}
          type="button"
          className={available && index === page ? 'is-active' : ''}
          aria-label={available ? `Página ${index + 1} de ${pages}` : `Página futura ${index + 1}`}
          aria-current={available && index === page ? 'page' : undefined}
          disabled={!available}
          onClick={() => onChange(index)}
        >
          <span aria-hidden="true" />
        </button>
        );
      })}
    </nav>
  );
}
