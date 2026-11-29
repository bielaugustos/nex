import React from 'react';
import { ArrowDown, CaretDown, X } from '@phosphor-icons/react';
import { useStored } from '../hooks/useStored.js';

export default function Modal({
  open,
  title,
  onClose,
  children,
  onboardingClose = false,
  closeIcon = 'x',
  variant = 'default',
  showClose = true,
  dismissible = true,
  className = '',
  closeAnimation = '',
  closeAnimationDuration = 220,
}) {
  const dialogRef = React.useRef(null);
  const restoreFocusRef = React.useRef(null);
  const closeTimerRef = React.useRef(null);
  const isClosingRef = React.useRef(false);
  const onCloseRef = React.useRef(onClose);
  const [presentation] = useStored('new-focus-presentation', 'modal');
  const isDrawer = variant === 'drawer' || (variant !== 'modal' && presentation === 'drawer');
  onCloseRef.current = onClose;
  const [isClosing, setIsClosing] = React.useState(false);

  const requestClose = React.useCallback(() => {
    if (!dismissible) return;
    if (!closeAnimation || !open) {
      onCloseRef.current?.();
      return;
    }
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onCloseRef.current?.();
    }, closeAnimationDuration);
  }, [closeAnimation, closeAnimationDuration, dismissible, isClosing, open]);

  React.useEffect(() => {
    if (!open) return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return undefined;
    isClosingRef.current = false;
    setIsClosing(false);
    restoreFocusRef.current = document.activeElement;
    const dialog = dialogRef.current;
    const frame = window.requestAnimationFrame(() => {
      const target = dialog?.querySelector('[autofocus], input, textarea, select, button, [tabindex]:not([tabindex="-1"])');
      (target || dialog)?.focus();
    });
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = [...dialog.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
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
    dialog?.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      dialog?.removeEventListener('keydown', handleKeyDown);
      restoreFocusRef.current?.focus?.({ preventScroll: true });
      restoreFocusRef.current = null;
    };
  }, [open, requestClose]);

  React.useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

  if (!open) return null;
  return (
    <div className={`overlay ${isDrawer ? 'overlay-drawer' : ''}`} onClick={requestClose}>
      <div
        ref={dialogRef}
        className={`dialog ${isDrawer ? 'dialog-drawer' : ''} ${className} ${isClosing ? 'is-closing' : ''}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Diálogo'}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {isDrawer && <span className="drawer-handle" aria-hidden="true" />}
        {showClose && dismissible && (
          <button
            className={`close ${onboardingClose ? 'close-onboarding' : ''}`}
            type="button"
            aria-label={title ? `Fechar ${title}` : 'Fechar'}
            title={title ? `Fechar ${title}` : 'Fechar'}
            onClick={requestClose}
          >
            {closeIcon === 'arrow-down'
              ? <ArrowDown size={18} weight="bold" aria-hidden="true" />
              : closeIcon === 'caret'
              ? <CaretDown size={15} aria-hidden="true" />
              : <X size={onboardingClose ? 14 : 20} />}
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
