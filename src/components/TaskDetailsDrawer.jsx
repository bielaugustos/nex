import React, { useEffect, useRef } from 'react';
import { ArrowDown, PencilSimple } from '@phosphor-icons/react';
import { createPortal } from 'react-dom';
import { planTimeMetrics } from '../models/plan.js';

export default function TaskDetailsDrawer({
  item,
  sessions,
  priorityLabel,
  formatDate,
  formatCreatedAt,
  formatDuration,
  onClose,
  onEdit,
}) {
  const drawerRef = useRef(null);

  useEffect(() => {
    if (!item) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    requestAnimationFrame(() => drawerRef.current?.querySelector('button')?.focus());

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const detailsProgress = planTimeMetrics(item, sessions);

  return createPortal((
    <div
      className="overlay overlay-drawer"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={drawerRef}
        className="dialog dialog-drawer nexo-task-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nexo-task-details-title"
      >
        <span className="drawer-handle" aria-hidden="true" />
        <button
          className="focus-create-close"
          type="button"
          aria-label="Fechar informações da tarefa"
          title="Fechar"
          onClick={onClose}
        >
          <ArrowDown size={18} weight="bold" aria-hidden="true" />
        </button>
        <div className="nexo-task-details">
          <div className="nexo-task-details-heading">
            <span className={`nexo-task-details-check${item.completed ? ' is-completed' : ' is-pending'}`}>
              {item.completed ? 'Concluída' : 'Pendente'}
            </span>
            <h2 id="nexo-task-details-title">{item.title}</h2>
          </div>
          <p className="nexo-task-details-notes">{item.notes || 'Sem notas adicionadas.'}</p>
          <dl className="nexo-task-details-grid">
            <div><dt>Criada em</dt><dd>{formatCreatedAt(item.createdAt)}</dd></div>
            <div><dt>Data da tarefa</dt><dd>{formatDate(item.date)}</dd></div>
            <div>
              <dt>Prioridade</dt>
              <dd className={`nexo-task-details-priority is-${item.priority}`}>
                {priorityLabel(item.priority)}
              </dd>
            </div>
            <div><dt>Duração</dt><dd>{item.targetMinutes} min</dd></div>
            <div><dt>Tempo concluído</dt><dd>{formatDuration(detailsProgress.recordedSeconds)}</dd></div>
            <div><dt>Progresso</dt><dd>{detailsProgress.percent}%</dd></div>
          </dl>
          <div className="nexo-task-details-progress">
            <span style={{ width: `${detailsProgress.percent}%` }} />
          </div>
          <div className="nexo-task-details-actions">
            <button type="button" className="secondary start" onClick={() => onEdit(item)}>
              Editar
              <span className="start-icon">
                <PencilSimple size={15} />
              </span>
            </button>
            <span className="nexo-task-details-editor-preview">
              prévia de um editor markdown.
              <br />
              em desenvolvimento...
            </span>
          </div>
        </div>
      </section>
    </div>
  ), document.body);
}
