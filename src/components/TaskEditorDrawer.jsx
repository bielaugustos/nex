import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowCounterClockwise, ArrowDown } from '@phosphor-icons/react';

const focusableSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';

export default function TaskEditorDrawer({
  open,
  editingId,
  editorValues,
  error,
  priorities,
  onClose,
  onSubmit,
  onFieldChange,
  onAdjustDuration,
}) {
  const drawerRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocusedRef.current = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      drawerRef.current?.querySelector('input:not([type="radio"])')?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...(drawerRef.current?.querySelectorAll(focusableSelector) || [])];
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

  if (!open) return null;

  return createPortal((
    <div
      className="nexo-task-editor-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={drawerRef}
        className="nexo-task-editor-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nexo-task-editor-title"
      >
        <span className="nexo-task-editor-drawer-handle" aria-hidden="true" />
        <button
          className="nexo-task-editor-drawer-close"
          type="button"
          aria-label="Fechar editor de tarefa"
          title="Fechar"
          onClick={onClose}
        >
          <ArrowDown size={18} weight="bold" aria-hidden="true" />
        </button>
        <form className="nexo-task-editor" onSubmit={onSubmit}>
          <div className="nexo-task-editor-heading">
            <h2 id="nexo-task-editor-title">{editingId ? 'editar tarefa' : 'nova tarefa'}</h2>
            <p>{editingId ? 'ajuste os detalhes da atividade.' : 'defina os detalhes da sua próxima atividade.'}</p>
          </div>
          <label>
            Título
            <input
              value={editorValues.title}
              onChange={(event) => onFieldChange('title', event.target.value)}
              maxLength="120"
              required
            />
          </label>
          <div className="nexo-task-editor-row">
            <label className="nexo-task-duration">
              Duração
              <div className="nexo-task-duration-control">
                <span>{editorValues.targetMinutes}min</span>
                <div>
                  <button type="button" onClick={() => onAdjustDuration(-5)} aria-label="Diminuir duração">−</button>
                  <button type="button" onClick={() => onAdjustDuration(5)} aria-label="Aumentar duração">+</button>
                </div>
              </div>
            </label>
            <fieldset className="nexo-task-priority">
              <legend>Prioridade</legend>
              {priorities.map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="task-priority"
                    value={value}
                    checked={editorValues.priority === value}
                    onChange={(event) => onFieldChange('priority', event.target.value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
          </div>
          {editingId && (
            <label>
              Data
              <input
                type="date"
                value={editorValues.date}
                onChange={(event) => onFieldChange('date', event.target.value)}
                required
              />
            </label>
          )}
          <label>
            Notas
            <textarea
              value={editorValues.notes}
              onChange={(event) => onFieldChange('notes', event.target.value)}
              maxLength="2000"
              placeholder="Adicione contexto, próximos passos ou observações."
            />
          </label>
          {error && <p className="nexo-task-editor-error" role="alert">{error}</p>}
          <div className="nexo-task-editor-actions">
            <button type="button" className="secondary" onClick={onClose}>
              <ArrowCounterClockwise size={21} aria-hidden="true" />
              Descartar
            </button>
            <button type="submit" className="primary">
              {editingId ? 'Salvar' : 'Criar tarefa'}
            </button>
          </div>
        </form>
      </section>
    </div>
  ), document.body);
}
