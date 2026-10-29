import React, { useEffect } from 'react';
import { CaretDown, Check, X } from '@phosphor-icons/react';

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

  const isReminderToast = typeof notice === 'object' && notice.variant === 'reminder';
  const isStructuredToast = typeof notice === 'object'
    && ['warning', 'info'].includes(notice.variant);

  if (isReminderToast) {
    return (
      <div className="rule-prompt toast-reminder" role="status" aria-live="polite">
        <div className="rule-prompt-content">
          <span className="rule-prompt-kicker">lembrete</span>
          <strong>{notice.title || notice.message}</strong>
          {notice.message && notice.message !== notice.title && <p>{notice.message}</p>}
        </div>
        <div className="rule-prompt-actions">
          <button type="button" className="primary start-play-button focus-play-button reminder-done-button" onClick={onDismiss} aria-label="Entendi">
            <Check size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (isStructuredToast) {
    return (
      <div className="nexo-event-toasts nexo-event-toasts-compact" aria-live="polite">
        <div className="nexo-event-toast nexo-event-toast-compact" role="status">
          <div className="nexo-event-toast-copy">
            <strong>{notice.title}</strong>
            <span>{notice.message}</span>
          </div>
          <div className="nexo-event-toast-actions">
            <div className="nexo-event-toast-primary-actions">
              <button
                type="button"
                className="nexo-event-toast-close nexo-event-toast-close-compact"
                onClick={onDismiss}
                aria-label="Fechar aviso"
              >
                <CaretDown size={12} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Check if notice is an event-style toast (object with message property)
  const isEventToast = typeof notice === 'object' && notice.message;

  if (isEventToast) {
    return (
      <div className="nexo-event-toasts nexo-event-toasts-compact" aria-live="polite">
        <div className="nexo-event-toast nexo-event-toast-compact" role="status">
          <div className="nexo-event-toast-copy">
            <strong>{notice.title || notice.message}</strong>
            {notice.subtitle && <span>{notice.subtitle}</span>}
          </div>
          <div className="nexo-event-toast-actions">
            <div className="nexo-event-toast-primary-actions">
              <button
                type="button"
                className="nexo-event-toast-close nexo-event-toast-close-compact"
                onClick={onDismiss}
                aria-label="Fechar aviso"
              >
                <CaretDown size={12} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
