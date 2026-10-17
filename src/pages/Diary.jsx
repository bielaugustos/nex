import React from 'react';
import { CaretDown } from '@phosphor-icons/react';
import WeeklyStats from '../components/WeeklyStats';
import ProductivityReport from '../components/ProductivityReport.jsx';
import DiaryNotes from '../components/DiaryNotes.jsx';
import DiaryCalendar from '../components/DiaryCalendar.jsx';
import AttentionConsistency from '../components/AttentionConsistency.jsx';
import PeriodReviews from '../components/PeriodReviews.jsx';
import SessionEntry from '../components/SessionEntry';
import Modal from '../components/Modal';
import EditSessionDialog from '../components/EditSessionDialog';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext.jsx';
import { dailyBars, dailyBarActivity, sessionMinutes } from '../lib/analytics.js';
import { cycleHistorySummary } from '../lib/cycleHistory.js';

const defaultCategoryColors = {
  Programação: '#f97316',
  Escrita: '#ec4899',
  Estudo: '#3b82f6',
  Design: '#8b5cf6',
};

export default function Diary() {
  const {
    sessions, updateSession, deleteSession, cycleHistory,
  } = useNexo();
  const cycleSummary = cycleHistorySummary(cycleHistory);
  const [customGoals] = useStored('focus-goals', []);
  const [diaryEntries, setDiaryEntries] = useStored('diary-entries', []);
  const [editingSession, setEditingSession] = React.useState(null);
  const [editingDiaryEntry, setEditingDiaryEntry] = React.useState(null);
  const diaryNotesRef = React.useRef(null);
  const diaryCalendarRef = React.useRef(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [editNotes, setEditNotes] = React.useState('');
  const [editRating, setEditRating] = React.useState(null);
  const [showAllCycleHistory, setShowAllCycleHistory] = React.useState(false);

  const openEdit = (session) => {
    setEditingSession(session);
    setEditTitle(session.title);
    setEditNotes(session.note);
    setEditRating(session.rating ?? null);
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

  const confirmDelete = (sessionId) => {
    const session = sessions.find((item) => item.id === sessionId);
    if (!session || !window.confirm(`Excluir a sessão "${session.title}"?`)) return;
    deleteSession(sessionId);
  };

  const weeklyCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklySeconds = Math.round(sessions
    .filter((session) => session.timestamp >= weeklyCutoff)
    .reduce((total, session) => total + sessionMinutes(session) * 60, 0));
  const bars = dailyBars(sessions, 8);
  const activity = dailyBarActivity(sessions);
  const evaluatedSessions = sessions.filter((session) => (
    session.rating != null
    && Number.isInteger(Number(session.rating))
    && Number(session.rating) >= 1
    && Number(session.rating) <= 5
  ));
  const averageRating = evaluatedSessions.length
    ? evaluatedSessions.reduce((total, session) => total + Number(session.rating), 0) / evaluatedSessions.length
    : 0;
  const ratingSummary = evaluatedSessions.length
    ? `${Math.round((averageRating / 5) * 100)}%`
    : '—';
  const categoryColors = {
    ...defaultCategoryColors,
    ...Object.fromEntries(customGoals.map((item) => [item.name, item.color])),
  };
  const visibleCycleHistory = cycleHistory.slice(0, showAllCycleHistory ? 20 : 3);

  return (
    <>
      <WeeklyStats
        seconds={weeklySeconds}
        trend={ratingSummary}
        bars={bars}
        activity={activity}
      />

      <ProductivityReport sessions={sessions} categoryColors={categoryColors} />

      <AttentionConsistency sessions={sessions} />

      <PeriodReviews sessions={sessions} />

      <DiaryNotes
        entries={diaryEntries}
        setEntries={setDiaryEntries}
        editingEntry={editingDiaryEntry}
        onEditingChange={setEditingDiaryEntry}
        sectionRef={diaryNotesRef}
        onSaved={() => {
          requestAnimationFrame(() => {
            diaryCalendarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }}
      />

      <DiaryCalendar
        sessions={sessions}
        entries={diaryEntries}
        sectionRef={diaryCalendarRef}
        onEditNote={(entry) => {
          if (!entry) return;
          setEditingDiaryEntry(entry);
          requestAnimationFrame(() => {
            diaryNotesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }}
        onDeleteNote={(entry) => {
          if (!entry) return;
          if (!window.confirm(`Excluir a anotação "${entry.title}"?`)) return;
          setDiaryEntries((previous) => previous.filter((item) => item.id !== entry.id));
          if (editingDiaryEntry?.id === entry.id) setEditingDiaryEntry(null);
        }}
      />

      <section className="diary-summary" aria-label="Resumo das sessões">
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

      <section className="cycle-history-summary" aria-label="Histórico de ciclos e descansos">
        <div className="cycle-history-heading">
          <h3>HISTÓRICO DE CICLOS</h3>
          <span>{cycleHistory.length}</span>
        </div>
        <div className="cycle-history-totals">
          <p><strong>{cycleSummary.focusCount}</strong> focos registrados</p>
          <p><strong>{cycleSummary.completedBreaks}</strong> descansos concluídos</p>
          <p><strong>{cycleSummary.interruptedBreaks}</strong> descansos interrompidos</p>
          <p>
            <strong>{Math.floor(cycleSummary.breakSeconds / 60)}m</strong>
            {' '}de descanso
          </p>
        </div>
        {cycleHistory.length === 0 ? (
          <p className="cycle-history-empty">Nenhum ciclo registrado ainda.</p>
        ) : (
          <ol className="cycle-history-list">
            {visibleCycleHistory.map((event) => (
              <li key={event.id}>
                <strong>{event.routineName}</strong>
                <span>{event.status === 'completed' ? 'Concluído' : 'Interrompido'}</span>
                <time dateTime={new Date(event.timestamp).toISOString()}>
                  {new Date(event.timestamp).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                  })}
                </time>
                <span className="cycle-history-duration">{Math.floor(event.actualSeconds / 60)}m</span>
              </li>
            ))}
          </ol>
        )}
        {cycleHistory.length > 3 && (
          <button
            type="button"
            className={`cycle-history-toggle${showAllCycleHistory ? ' is-expanded' : ''}`}
            aria-expanded={showAllCycleHistory}
            onClick={() => setShowAllCycleHistory((expanded) => !expanded)}
          >
            {showAllCycleHistory ? 'Mostrar menos' : 'Ver mais ciclos'}
            <CaretDown size={15} weight="bold" />
          </button>
        )}
      </section>

      <h3 className="recent-title">SESSÕES RECENTES</h3>
      <div className="timeline">
        {sessions.map((s) => (
          <SessionEntry
            key={s.id}
            session={s}
            categoryColor={categoryColors[s.category]}
            onEdit={openEdit}
            onDelete={confirmDelete}
          />
        ))}
      </div>
      <Modal open={Boolean(editingSession)} onClose={closeEdit} variant="drawer">
        {editingSession && (
          <EditSessionDialog
            session={editingSession}
            goalColor={categoryColors[editingSession.category] || '#ff7015'}
            mode={editingSession.focusName}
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
