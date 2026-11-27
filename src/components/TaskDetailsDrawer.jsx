import React, { useEffect, useRef } from 'react';
import { ArrowDown, CaretDown, PencilSimple } from '@phosphor-icons/react';
import { createPortal } from 'react-dom';
import { planTimeMetrics } from '../models/plan.js';
import { useStored } from '../hooks/useStored.js';

function renderInlineMarkdown(text) {
  const parts = [];
  const pattern = /(\*\*([^*]+?)\*\*|~~(.+?)~~|\*([^*]+?)\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    if (match[2]) {
      parts.push(<strong key={`${match.index}-bold`}>{match[2]}</strong>);
    } else if (match[3]) {
      parts.push(<del key={`${match.index}-strike`}>{match[3]}</del>);
    } else {
      parts.push(
        <em className="nexo-task-details-markdown-italic" key={`${match.index}-italic`}>
          {match[4]}
        </em>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

function renderMarkdownNotes(notes) {
  const lines = notes.split('\n');
  const blocks = [];
  let bulletItems = [];

  const flushBullets = () => {
    if (bulletItems.length === 0) return;
    blocks.push(
      <ul key={`list-${blocks.length}`}>
        {bulletItems.map((content, index) => (
          <li key={`item-${index}`}>{renderInlineMarkdown(content)}</li>
        ))}
      </ul>,
    );
    bulletItems = [];
  };

  lines.forEach((line) => {
    const bullet = line.match(/^\s*(?:[•*-])\s+(.+)$/);
    if (bullet) {
      bulletItems.push(bullet[1]);
      return;
    }

    flushBullets();
    blocks.push(
      <p key={`line-${blocks.length}`}>
        {line ? renderInlineMarkdown(line) : '\u00a0'}
      </p>,
    );
  });

  flushBullets();
  return blocks;
}

export default function TaskDetailsDrawer({
  item,
  sessions,
  priorityLabel,
  formatDate,
  formatCreatedAt,
  formatDuration,
  onClose,
  onEdit,
  onEditTask,
  editTaskLabel = 'Editar tarefa',
}) {
  const drawerRef = useRef(null);
  const [presentation] = useStored('new-focus-presentation', 'modal');
  const isDrawer = presentation === 'drawer';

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
      className={`overlay${isDrawer ? ' overlay-drawer' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={drawerRef}
        className={`dialog${isDrawer ? ' dialog-drawer' : ' is-box'} nexo-task-details-modal`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="nexo-task-details-title"
      >
        {isDrawer && <span className="drawer-handle" aria-hidden="true" />}
        <button
          className="focus-create-close"
          type="button"
          aria-label="Fechar informações da tarefa"
          title="Fechar"
          onClick={onClose}
        >
          {isDrawer
            ? <ArrowDown size={18} weight="bold" aria-hidden="true" />
            : <CaretDown size={15} aria-hidden="true" />}
        </button>
        <div className="nexo-task-details">
          <div className="nexo-task-details-heading">
            <span className={`nexo-task-details-check${item.completed ? ' is-completed' : ' is-pending'}`}>
              {item.completed ? 'concluída' : 'pendente'}
            </span>
            <h2 id="nexo-task-details-title">{item.title}</h2>
          </div>
          <div className="nexo-task-details-notes">
            {item.notes ? renderMarkdownNotes(item.notes) : <p>sem notas adicionadas.</p>}
          </div>
          <dl className="nexo-task-details-grid">
            <div><dt>Criada em</dt><dd>{formatCreatedAt(item.createdAt)}</dd></div>
            <div><dt>Data da tarefa</dt><dd>{formatDate(item.date)}</dd></div>
            <div>
              <dt>Prioridade</dt>
              <dd className={`nexo-task-details-priority is-${item.priority}`}>
                {priorityLabel(item.priority)}
              </dd>
            </div>
            <div><dt>Duração</dt><dd>{item.targetMinutes ? `${item.targetMinutes} min` : 'sem duração'}</dd></div>
            <div><dt>Tempo concluído</dt><dd>{formatDuration(detailsProgress.recordedSeconds)}</dd></div>
            <div><dt>Progresso</dt><dd>{detailsProgress.percent}%</dd></div>
          </dl>
          <div className="nexo-task-details-progress">
            <span style={{ width: `${detailsProgress.percent}%` }} />
          </div>
          {onEdit && (
            <div className="nexo-task-details-actions">
              <button type="button" className="secondary start" onClick={() => onEdit(item)}>
                Editar
                <span className="start-icon">
                  <PencilSimple size={15} />
                </span>
              </button>
              {onEditTask && (
                <button type="button" className="nexo-task-details-edit-task" onClick={() => onEditTask(item)}>
                  {editTaskLabel}
                </button>
              )}
              <span className="nexo-task-details-editor-preview">Editor de páginas compartilhado entre Foco e Notas; notas da tarefa permanecem separadas.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  ), document.body);
}
