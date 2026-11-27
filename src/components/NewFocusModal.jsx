import React, { useEffect, useRef } from 'react';
import NewFocusDialog from './NewFocusDialog';

const focusableSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';

export default function NewFocusModal({
  open,
  presentation,
  onClose,
  onSave,
  ...dialogProps
}) {
  const dialogRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocusedRef.current = document.activeElement;

    requestAnimationFrame(() => {
      dialogRef.current?.querySelector('input')?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...(dialogRef.current?.querySelectorAll(focusableSelector) || [])];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const save = () => {
    onSave();
    onClose();
  };

  return (
    <div
      className={`new-focus-overlay new-focus-overlay-${presentation}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className={`new-focus-dialog new-focus-dialog-${presentation}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-focus-title"
      >
        {presentation === 'drawer' && <span className="new-focus-drawer-handle" aria-hidden="true" />}
        <div className="new-focus-content">
          <NewFocusDialog
            {...dialogProps}
            onSave={save}
            onClose={onClose}
          />
        </div>
      </section>
    </div>
  );
}
