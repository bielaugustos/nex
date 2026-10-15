import React from 'react';
import WeeklyStats from '../components/WeeklyStats';
import SessionEntry from '../components/SessionEntry';
import Modal from '../components/Modal';
import EditSessionDialog from '../components/EditSessionDialog';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext.jsx';
import { hoursThisWeek, dailyBars, dailyBarActivity } from '../lib/analytics.js';

const defaultCategoryColors = {
  Programação: '#f97316',
  Escrita: '#ec4899',
  Estudo: '#3b82f6',
  Design: '#8b5cf6',
};

export default function Diary() {
  const { sessions, updateSession, deleteSession } = useNexo();
  const [customGoals] = useStored('focus-goals', []);
  const [editingSession, setEditingSession] = React.useState(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [editNotes, setEditNotes] = React.useState('');
  const [editRating, setEditRating] = React.useState(3);

  const openEdit = (session) => {
    setEditingSession(session);
    setEditTitle(session.title);
    setEditNotes(session.note);
    setEditRating(session.rating || 3);
  };

  const closeEdit = () => setEditingSession(null);

  const saveEdit = () => {
    if (!editingSession || !editTitle.trim()) return;
    updateSession(editingSession.id, {
      title: editTitle.trim(),
      note: editNotes.trim(),
      rating: editRating,
    });
    closeEdit();
  };

  const weeklyHours = hoursThisWeek(sessions);
  const bars = dailyBars(sessions, 8);
  const activity = dailyBarActivity(sessions);
  const focusMinutes = sessions.reduce((total, session) => total + session.minutes, 0);
  const evaluatedSessions = sessions.filter((session) => Number.isFinite(Number(session.rating)));
  const averageRating = evaluatedSessions.length
    ? evaluatedSessions.reduce((total, session) => total + Number(session.rating), 0) / evaluatedSessions.length
    : 0;
  const ratingSummary = evaluatedSessions.length
    ? `${Math.round((averageRating / 5) * 100)}%`
    : '—';
  const focusTime = `${Math.floor(focusMinutes / 60)}h ${focusMinutes % 60}m`;
  const categoryColors = {
    ...defaultCategoryColors,
    ...Object.fromEntries(customGoals.map((item) => [item.name, item.color])),
  };

  return (
    <>
      <WeeklyStats
        hours={weeklyHours}
        trend={ratingSummary}
        bars={bars}
        activity={activity}
      />

      <section className="diary-summary" aria-label="Resumo das sessões">
        <div className="diary-summary-item">
          <span>Tempo de foco</span>
          <strong>{focusTime}</strong>
          <small>Registrado</small>
        </div>
        <div className="diary-summary-item">
          <span>Sessões</span>
          <strong>{sessions.length}</strong>
          <small>{evaluatedSessions.length} avaliadas</small>
        </div>
        <div className="diary-summary-item">
          <span>Atenção média</span>
          <strong>{averageRating.toFixed(1)}/5</strong>
          <small>Autoavaliação</small>
        </div>
      </section>

      <h3 className="recent-title">SESSÕES RECENTES</h3>
      <div className="timeline">
        {sessions.map((s) => (
          <SessionEntry
            key={s.id}
            session={s}
            categoryColor={categoryColors[s.category]}
            onEdit={openEdit}
            onDelete={deleteSession}
          />
        ))}
      </div>
      <Modal open={Boolean(editingSession)} onClose={closeEdit} variant="drawer">
        {editingSession && (
          <EditSessionDialog
            session={editingSession}
            title={editTitle}
            onTitleChange={setEditTitle}
            notes={editNotes}
            onNotesChange={setEditNotes}
            rating={editRating}
            onRatingChange={setEditRating}
            onSave={saveEdit}
          />
        )}
      </Modal>
    </>
  );
}
