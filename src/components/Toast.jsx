import React, { useEffect } from 'react';
import { X } from '@phosphor-icons/react';

export default function Toast({ notice, onDismiss, duration = 4000 }) {
  const dismissRef = React.useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!notice) return undefined;

    const timeout = setTimeout(() => dismissRef.current(), duration);
    return () => clearTimeout(timeout);
  }, [notice, duration]);

  if (!notice) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{notice}</span>
      <button
        type="button"
        className="toast-dismiss"
        onClick={onDismiss}
        aria-label="Fechar aviso"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
