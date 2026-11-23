import React, { useState } from 'react'
import { CheckSquare, Note, PencilSimple, Play, Plus, Star, Trash } from '@phosphor-icons/react'
import '../../styles/dayViewModule.css'

function EventRow({ event, isOpen, onToggle, onDurationChange, onEdit, onDelete, editContent }) {
  const { time, endTime, type, tag, name, sub, duration, completed, rating } = event
  const hasRangeMarkers = type === 'planned'

  const stripeClass = {
    note: 'barNote',
    focus: 'barPurple',
    planned: 'barTask',
    muted: 'barMuted',
  }[type] ?? 'barMuted'

  const tagClass = {
    note: 'tagNote',
    focus: 'tagPurple',
    planned: 'tagTask',
    muted: 'tagMuted',
  }[type] ?? 'tagMuted'
  const cardStyle = duration !== null
    ? { minHeight: `${Math.min(160, Math.max(56, 48 + (duration * 0.5)))}px` }
    : undefined

  return (
    <div className={`row row-${type}${isOpen ? ' rowActive' : ''}`}>
      <div className={`timeCol${type === 'planned' && duration !== null ? ' timeColRange' : ''}`}>
        {type === 'planned' && duration !== null ? (
          <div className="timeRange">
            <span className="time">{time}</span>
            <span className="time">{endTime}</span>
          </div>
        ) : <span className="time">{time}</span>}
      </div>

      <div className={`nodeCol${hasRangeMarkers ? ' nodeColRange' : ''}`}>
        {hasRangeMarkers ? (
          <div className={`nodeTrack${isOpen ? ' nodeTrackActive' : ''}${type === 'note' ? ' nodeTrackNote' : ''}`}>
            <div className="node" />
            <div className="node" />
          </div>
        ) : (
          <div className={`node${isOpen ? ' nodeActive' : ''}`} />
        )}
      </div>

      <div className="cardCol">
        <div
        className={`card${type === 'note' ? ' noteCard' : type === 'planned' ? ' taskCard' : type === 'focus' ? ' focusCard' : ''}${completed ? ' taskCardCompleted' : ''}${isOpen ? ' cardActive' : ''}`}
          style={cardStyle}
          onClick={onToggle}
        >
        {type === 'note' ? (
          <>
            <div className="noteCardIcon">
              <Note size={13} weight="bold" aria-hidden="true" />
            </div>
            <div className="noteCardCopy">
              <div className="name">{name}</div>
              <div className="sub">nota · {sub || 'sem conteúdo'}</div>
            </div>
          </>
        ) : type === 'planned' ? (
          <>
            <div className="taskCardIcon">
              <CheckSquare size={13} weight="bold" aria-hidden="true" />
            </div>
            <div className="taskCardCopy">
              <div className="name">{name}</div>
              <div className="sub">tarefa · {completed ? 'concluída' : 'pendente'} · {duration} min</div>
            </div>
          </>
        ) : type === 'focus' ? (
          <>
            <div className="focusCardIcon">
              <Play size={13} weight="fill" aria-hidden="true" />
            </div>
            <div className="focusCardCopy">
              <div className="name">{name}</div>
              <div className="sub">foco · {sub || 'sessão registrada'} · {duration} min</div>
              {Number.isInteger(Number(rating)) && Number(rating) >= 1 && Number(rating) <= 5 && (
                <div className="focusCardRating" aria-label={`Avaliação: ${rating} de 5`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={12} weight={star <= Number(rating) ? 'fill' : 'regular'} aria-hidden="true" />
                  ))}
                  <b>{rating}/5</b>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className={`bar ${stripeClass}`} />
            <div className="body">
              <div className="tagRow">
                <span className={`tag ${tagClass}`}>{tag}</span>
              </div>
              <div className="name">{name}</div>
              <div className="sub">{sub}</div>
            </div>
          </>
        )}
          <div className="actions">
            <button
              className="act entry-action-edit"
              onClick={e => { e.stopPropagation(); onEdit(event) }}
              title="editar"
            >
              <PencilSimple size={15} aria-hidden="true" />
            </button>
            <button
              className="act actDel entry-action-delete"
              onClick={e => { e.stopPropagation(); onDelete(event) }}
              title="excluir"
            >
              <Trash size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
        {editContent}
      </div>
    </div>
  )
}

export default function DayView({
  date = 'sábado, 21 de novembro',
  blocks = [],
  onNewEvent,
  onUpdateBlock,
  onRemoveBlock,
  onEditNote,
  onEditTask,
  onEditSession,
  newEventContent,
  editingEventId,
  editContent,
}) {
  const [openId, setOpenId] = useState(null)
  const events = blocks.map((block) => ({
    id: block.id,
    sessionId: block.sessionId,
    entryId: block.entryId,
    planItemId: block.planItemId,
    time: block.time,
    endTime: block.endTime,
    completed: Boolean(block.completed),
    rating: block.rating,
    type: block.type === 'focus' ? 'focus' : block.type === 'planned' ? 'planned' : block.type === 'note' ? 'note' : 'muted',
    tag: block.type === 'focus' ? 'foco' : block.type === 'planned' ? 'tarefa' : block.type === 'note' ? 'nota' : 'registro',
    name: block.title || 'sem título',
    sub: block.activity || block.note || (block.minutes ? `${block.minutes} min` : 'registro do dia'),
    duration: Number(block.minutes) > 0 ? Number(block.minutes) : null,
  }))

  const toggle = id => setOpenId(prev => (prev === id ? null : id))

  const changeDuration = (id, delta) => {
    const block = blocks.find((item) => item.id === id)
    if (!block) return
    onUpdateBlock?.(block.planItemId || id, {
      targetMinutes: Math.max(15, (Number(block.minutes) || 25) + delta),
    })
  }

  const handleEdit = event => {
    const block = blocks.find((item) => item.id === event.id)
    if (block?.type === 'note') {
      onEditNote?.(block.entryId)
    } else if (block?.type === 'planned') {
      onEditTask?.(block)
    } else if (block?.type === 'focus') {
      onEditSession?.(block.sessionId)
    }
  }
  const handleDelete = event => onRemoveBlock?.(event)

  return (
    <div className="screen">

      <div className="header">
        <div>
          <div className="headerDay">{date}</div>
        </div>
        <button className="newBtn" onClick={onNewEvent} aria-label="Novo evento" title="Novo evento">
          <Plus size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>

      {newEventContent}

      <div className="timeline">
        {events.length ? events.map(event => (
          <EventRow
            key={event.id}
            event={event}
            isOpen={openId === event.id}
            onToggle={() => toggle(event.id)}
            onDurationChange={changeDuration}
            onEdit={handleEdit}
            onDelete={handleDelete}
            editContent={editingEventId === event.id ? editContent : null}
          />
        )) : (
          <div className="empty-day">nenhum evento planejado para este dia.</div>
        )}
      </div>

    </div>
  )
}