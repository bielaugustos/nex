import React from 'react';
import { PencilSimple, Star, Trash } from '@phosphor-icons/react';

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
  });
}

export default function SessionEntry({ session, categoryColor, onEdit, onDelete }) {
  const rating = Math.min(5, Math.max(1, session.rating || 3));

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
          <button type="button" onClick={() => onEdit(session)} aria-label={`Editar ${session.title}`} title="Editar sessão">
            <PencilSimple size={14} />
          </button>
          <button type="button" onClick={() => onDelete(session.id)} aria-label={`Excluir ${session.title}`} title="Excluir sessão">
            <Trash size={14} />
          </button>
        </div>
      </div>
      <div className="entry-title">
        <b>{session.title}</b>
      </div>
      <p>&ldquo;{session.note}&rdquo;</p>
      <div className="entry-rating" aria-label={`Avaliação: ${rating} de 5`}>
        {Array.from({ length: 5 }, (_, index) => (
          <Star key={index} size={14} weight={index < rating ? 'fill' : 'regular'} />
        ))}
        <span>{rating}/5</span>
      </div>
      <div className="entry-completion">
        <span>Concluída · {session.minutes} minutos</span>
        <span>{formatDate(session.timestamp)}</span>
      </div>
    </div>
  );
}
