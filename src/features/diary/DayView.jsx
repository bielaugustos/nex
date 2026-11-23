import React, { useState } from 'react'
import '../../styles/dayViewModule.css'

function EditIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
      <path d="M11 2l3 3-9 9H2v-3l9-9z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/>
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
      <path d="M3 4h10M6 4V2.5h4V4M5 4l.5 9h5l.5-9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function EventRow({ event, isOpen, onToggle, onDurationChange, onEdit, onDelete }) {
  const { time, type, tag, name, sub, duration } = event

  const stripeClass = {
    note: 'barNote',
    focus: 'barPurple',
    planned: 'barOrange',
    muted: 'barMuted',
  }[type] ?? 'barMuted'

  const tagClass = {
    note: 'tagNote',
    focus: 'tagPurple',
    planned: 'tagOrange',
    muted: 'tagMuted',
  }[type] ?? 'tagMuted'

  return (
    <div className={`row${isOpen ? ' rowActive' : ''}`}>
      <div className="timeCol">
        <span className="time">{time}</span>
      </div>

      <div className="nodeCol">
        <div className={`node${isOpen ? ' nodeActive' : ''}`} />
      </div>

      <div className="cardCol">
        <div
          className={`card${isOpen ? ' cardActive' : ''}`}
          onClick={onToggle}
        >
          <div className={`bar ${stripeClass}`} />
          <div className="body">
            <div className="tagRow">
              <span className={`tag ${tagClass}`}>{tag}</span>
              <span className="durBadge">{duration} min</span>
            </div>
            <div className="name">{name}</div>
            <div className="sub">{sub}</div>
          </div>
          <div className="actions">
            <button
              className="act entry-action-edit"
              onClick={e => { e.stopPropagation(); onEdit(event) }}
              title="editar"
            >
              <EditIcon />
            </button>
            <button
              className="act actDel entry-action-delete"
              onClick={e => { e.stopPropagation(); onDelete(event) }}
              title="excluir"
            >
              <TrashIcon />
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="durCtrl">
            <div className="durInfo">
              duração <span className="durLabel">{duration} min</span>
            </div>
            <button
              className="durBtn durMinus"
              onClick={() => onDurationChange(event.id, -15)}
            >
              −
            </button>
            <button
              className="durBtn durPlus"
              onClick={() => onDurationChange(event.id, 15)}
            >
              +
            </button>
          </div>
        )}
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
  onSelectNote,
}) {
  const [openId, setOpenId] = useState(null)
  const events = blocks.map((block) => ({
    id: block.id,
    time: block.time,
    type: block.type === 'focus' ? 'focus' : block.type === 'planned' ? 'planned' : block.type === 'note' ? 'note' : 'muted',
    tag: block.type === 'focus' ? 'foco' : block.type === 'planned' ? 'planejado' : block.type === 'note' ? 'nota' : 'registro',
    name: block.title || 'sem título',
    sub: block.activity || block.note || (block.minutes ? `${block.minutes} min` : 'registro do dia'),
    duration: Number(block.minutes) || 25,
  }))

  const toggle = id => setOpenId(prev => (prev === id ? null : id))

  const changeDuration = (id, delta) => {
    const block = blocks.find((item) => item.id === id)
    if (!block) return
    onUpdateBlock?.(id, { targetMinutes: Math.max(15, (Number(block.minutes) || 25) + delta) })
  }

  const handleEdit = event => {
    const block = blocks.find((item) => item.id === event.id)
    if (block?.type === 'note') onSelectNote?.(block.entryId)
  }
  const handleDelete = id => onRemoveBlock?.(id)

  return (
    <div className="screen">

      <div className="header">
        <div>
          <div className="headerLabel">agenda do dia</div>
          <div className="headerDay">{date}</div>
        </div>
        <button className="newBtn" onClick={onNewEvent}>
          <span className="newBtnPlus">+</span> novo evento
        </button>
      </div>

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
          />
        )) : (
          <div className="empty-day">nenhum evento planejado para este dia.</div>
        )}
      </div>

    </div>
  )
}