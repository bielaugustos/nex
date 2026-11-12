import React from 'react';
import { PencilSimple, Star, Trash } from '@phosphor-icons/react';
import { isSessionUnreviewed } from '../lib/focusHome.js';

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
  });
}

function formatDuration(session) {
  if (session.actualSeconds == null) return `${session.minutes} minutos`;
  const seconds = Math.max(0, Math.round(Number(session.actualSeconds)));
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

export default function SessionEntry({ session, categoryColor, onEdit, onDelete, onReview }) {
  const numericRating = Number(session.rating);
  const rating = Number.isInteger(numericRating) && numericRating >= 1 && numericRating <= 5
    ? numericRating
    : null;

  return (
    <div className="entry" key={session.id}>
      <div className="entry-meta">
        <span
          className="entry-category"
          style={categoryColor ? { '--category-color': categoryColor } : undefined}
        >
          {session.category}
        </span>
        <div className="entry-actions">
          <button className="entry-action-edit" type="button" onClick={() => onEdit(session)} aria-label={`Editar ${session.title}`} title="Editar sessão">
            <PencilSimple size={17} aria-hidden="true" />
          </button>
          <button className="entry-action-delete" type="button" onClick={() => onDelete(session.id)} aria-label={`Excluir ${session.title}`} title="Excluir sessão">
            <Trash size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="entry-title">
        <b>{session.title}</b>
      </div>
      {session.note ? <p>&ldquo;{session.note}&rdquo;</p> : null}
      {rating != null && <div className="entry-rating" aria-label={`Avaliação: ${rating} de 5`}>
        {Array.from({ length: 5 }, (_, index) => (
          <Star key={index} size={14} weight={index < rating ? 'fill' : 'regular'} />
        ))}
        <span>{rating}/5</span>
      </div>}
      <div className="entry-completion">
        <span>Concluída · {formatDuration(session)}</span>
        <span>{formatDate(session.timestamp)}</span>
      </div>
      {onReview && isSessionUnreviewed(session) && (
        <button
          className="entry-review-button"
          type="button"
          onClick={() => onReview(session.id)}
          aria-label={`Marcar ${session.title} como revisada`}
        >
          marcar como revisada
        </button>
      )}
    </div>
  );
}
