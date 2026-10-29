import React from 'react';
import { ArrowDown, CaretDown, X } from '@phosphor-icons/react';

export default function Modal({
  open,
  title,
  onClose,
  children,
  variant = 'default',
  onboardingClose = false,
  closeIcon = 'x',
  className = '',
}) {
  if (!open) return null;
  return (
    <div className={`overlay ${variant === 'drawer' ? 'overlay-drawer' : ''}`} onClick={onClose}>
      <div className={`dialog ${variant === 'drawer' ? 'dialog-drawer' : ''} ${className}`.trim()} onClick={(e) => e.stopPropagation()}>
        {variant === 'drawer' && <span className="drawer-handle" aria-hidden="true" />}
        <button
          className={`close ${onboardingClose ? 'close-onboarding' : ''}`}
          type="button"
          aria-label={title ? `Fechar ${title}` : 'Fechar'}
          title={title ? `Fechar ${title}` : 'Fechar'}
          onClick={onClose}
        >
          {closeIcon === 'arrow-down'
            ? <ArrowDown size={18} weight="bold" aria-hidden="true" />
            : closeIcon === 'caret'
            ? <CaretDown size={15} aria-hidden="true" />
            : <X size={onboardingClose ? 14 : 20} />}
        </button>
        {children}
      </div>
    </div>
  );
}
