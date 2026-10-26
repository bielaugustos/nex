import React, { useEffect, useRef, useState } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';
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
  const [created, setCreated] = useState(false);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocusedRef.current = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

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
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) setCreated(false);
  }, [open]);

  useEffect(() => {
    if (!created) return undefined;
    const timeout = window.setTimeout(() => onCloseRef.current(), 1100);
    return () => window.clearTimeout(timeout);
  }, [created]);

  if (!open) return null;

  const save = () => {
    onSave();
    setCreated(true);
  };

  return (
    <div
      className={`new-focus-overlay new-focus-overlay-${presentation}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !created) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className={`new-focus-dialog new-focus-dialog-${presentation}${created ? ' is-created' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={created ? undefined : 'new-focus-title'}
        aria-label={created ? 'Foco criado' : undefined}
      >
        {created ? (
          <div className="new-focus-success" role="status" aria-live="polite">
            <span><Check size={30} weight="bold" aria-hidden="true" /></span>
            <strong>Foco criado</strong>
          </div>
        ) : (
          <>
            {presentation === 'drawer' && <span className="new-focus-drawer-handle" aria-hidden="true" />}
            <button className="new-focus-close" type="button" aria-label="Fechar novo foco" onClick={onClose}>
              <CaretDown size={15} weight="bold" aria-hidden="true" />
            </button>
            <div className="new-focus-content">
              <NewFocusDialog {...dialogProps} onSave={save} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
