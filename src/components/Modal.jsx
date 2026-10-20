import React from 'react';
import { X } from '@phosphor-icons/react';

export default function Modal({ open, title, onClose, children, variant = 'default' }) {
  if (!open) return null;
  return (
    <div className={`overlay ${variant === 'drawer' ? 'overlay-drawer' : ''}`} onClick={onClose}>
      <div className={`dialog ${variant === 'drawer' ? 'dialog-drawer' : ''}`} onClick={(e) => e.stopPropagation()}>
        {variant === 'drawer' && <span className="drawer-handle" aria-hidden="true" />}
        <button
          className="close"
          type="button"
          aria-label={title ? `Fechar ${title}` : 'Fechar'}
          title={title ? `Fechar ${title}` : 'Fechar'}
          onClick={onClose}
        >
          <X />
        </button>
        {children}
      </div>
    </div>
  );
}
