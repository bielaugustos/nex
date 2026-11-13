import React from 'react';
import CloudRecordReview from '../components/CloudRecordReview32_3_9.jsx';
import { useCloudReviewIdentity } from '../hooks/useCloudReviewIdentity32_3_10.js';
import { canReviewInCloud, sessionReviewDraft } from '../lib/cloudReviewEligibility32_3_10.js';
import { CalendarBlank, CaretDown, DotsThreeVertical } from '@phosphor-icons/react';
import WeeklyStats from '../components/WeeklyStats';
import ProductivityReport from '../components/ProductivityReport.jsx';
import ReportExport from '../components/ReportExport.jsx';
import '../styles/diaryWorkspace.css';
import DiaryNotes from '../components/DiaryNotes.jsx';
import CareerPlanCard from '../components/CareerPlanCard.jsx';
import DiaryCalendar from '../components/DiaryCalendar.jsx';
import AttentionConsistency from '../components/AttentionConsistency.jsx';
import PeriodReviews from '../components/PeriodReviews.jsx';
import NexoPlusOffer from '../components/NexoPlusOffer.jsx';
import SessionEntry from '../components/SessionEntry';
import Modal from '../components/Modal';
import EditSessionDialog from '../components/EditSessionDialog';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext.jsx';
import { dailyBars, dailyBarActivity, sessionMinutes } from '../lib/analytics.js';
import { cycleHistorySummary } from '../lib/cycleHistory.js';
import { addLink, trashLinks } from '../models/link.js';

const defaultCategoryColors = {
  Fundação: '#f97316',
  Escrita: '#ec4899',
  Estudo: '#3b82f6',
  Programação: '#8b5cf6',
};

export default function Diary({
  navigate, onNotice, openSessionRequest = null, addRequest = null,
}) {
  const cloudUserId = useCloudReviewIdentity();
  const {
    sessions, updateSession, deleteSession, cycleHistory,
  } = useNexo();
  const cycleSummary = cycleHistorySummary(cycleHistory);
  const [customGoals] = useStored('focus-goals', []);
  const [diaryEntries, setDiaryEntries] = useStored('diary-entries', []);
  const [links, setLinks] = useStored('links', []);
  const [planItems, setPlanItems] = useStored('plan-items', []);
  const [view, setView] = React.useState('registros');
  const [notesMode, setNotesMode] = React.useState('notas');
  const [linkTitle, setLinkTitle] = React.useState('');
  const [linkUrl, setLinkUrl] = React.useState('');
  const [editingSession, setEditingSession] = React.useState(null);
  const [editingDiaryEntry, setEditingDiaryEntry] = React.useState(null);
  const [focusMessageId, setFocusMessageId] = React.useState(null);
  const diaryNotesRef = React.useRef(null);
  const diaryCalendarRef = React.useRef(null);
  const diaryTimelineRef = React.useRef(null);
  const previousViewRef = React.useRef(view);
  const [notesScrollRequest, setNotesScrollRequest] = React.useState(0);
  const [calendarScrollRequest, setCalendarScrollRequest] = React.useState(0);
  const [editTitle, setEditTitle] = React.useState('');
  const [editNotes, setEditNotes] = React.useState('');
  const [editRating, setEditRating] = React.useState(null);
  const [showAllCycleHistory, setShowAllCycleHistory] = React.useState(false);
  const [calendarAddRequest, setCalendarAddRequest] = React.useState(0);
  const handledAddRequest = React.useRef(0);

  React.useEffect(() => {
    if (addRequest?.target !== 'Notas' || addRequest.nonce <= handledAddRequest.current) return;
    handledAddRequest.current = addRequest.nonce;
    setView('registros');
    setCalendarAddRequest((request) => request + 1);
    setCalendarScrollRequest((request) => request + 1);
  }, [addRequest]);

  React.useEffect(() => {
    if (!notesScrollRequest) return undefined;
    const frame = requestAnimationFrame(() => {
      diaryNotesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [notesScrollRequest]);

  React.useEffect(() => {
    if (!calendarScrollRequest) return undefined;
    const frame = requestAnimationFrame(() => {
      const target = diaryTimelineRef.current || diaryCalendarRef.current;
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [calendarScrollRequest]);

  React.useEffect(() => {
    const wasRecordsView = previousViewRef.current === 'registros';
    previousViewRef.current = view;
    if (view !== 'registros' || wasRecordsView) return undefined;

    const frame = requestAnimationFrame(() => {
      const timeline = diaryTimelineRef.current;
      const eventCount = Number(timeline?.dataset.eventCount || 0);
      if (eventCount < 2) return;
      timeline.scrollIntoView({ behavior: 'smooth', block: 'start' });
      timeline.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [view]);

  const openEdit = (session) => {
    setEditingSession(session);
    setEditTitle(session.title);
    setEditNotes(session.note);
    setEditRating(session.rating ?? null);
  };

  const closeEdit = () => setEditingSession(null);

  const saveDiaryLink = (event) => {
    event.preventDefault();
    try {
      const title = linkTitle.trim();
      const url = linkUrl.trim();
      if (!title || !url) return;
      setLinks((current) => addLink(Array.isArray(current) ? current : [], { title, url }));
      setLinkTitle('');
      setLinkUrl('');
      onNotice?.('Link salvo');
    } catch (error) {
      onNotice?.(error.message);
    }
  };

  const removeDiaryLink = (id) => {
    setLinks((current) => trashLinks(Array.isArray(current) ? current : [], [id]));
  };

  const handledSessionRequest = React.useRef(0);
  React.useEffect(() => {
    if (!openSessionRequest || openSessionRequest.nonce <= handledSessionRequest.current) return;
    handledSessionRequest.current = openSessionRequest.nonce;
    const target = sessions.find((item) => item.id === openSessionRequest.id);
    if (!target) return;
    setView('registros');
    openEdit(target);
  }, [openSessionRequest, sessions]);

  const saveEdit = () => {
    if (!editingSession || !editTitle.trim()) return;
    updateSession(editingSession.id, {
      title: editTitle.trim(),
      note: editNotes.trim(),
      rating: editRating,
      reviewedAt: Date.now(),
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
      <header className="diary-workspace-header">
        <div>
          <span className="diary-workspace-eyebrow">meu diário</span>
          <h2>seu espaço, no seu ritmo.</h2>
          <p>registre momentos, acompanhe sua evolução e planeje o próximo passo.</p>
        </div>
      </header>
      <nav className="diary-workspace-tabs" aria-label="Visualizações do Diário">
        {[
          ['registros', 'registros'],
          ['analises', 'análise'],
          ['revisoes', 'feedback'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={view === key ? 'is-active' : ''}
            aria-current={view === key ? 'page' : undefined}
            onClick={() => setView(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {view === 'registros' && (
        <div className="diary-workspace-content" id="diary-registros">
          <section className="diary-notes-links-card" aria-label="Espaço de notas e links">
            <div className="diary-notes-links-heading">
              <div>
                <span className="diary-notes-links-eyebrow">SEU ESPAÇO</span>
                <h3>Notas e referências</h3>
              </div>
              <div className="diary-notes-links-toggle" role="group" aria-label="Alternar entre notas e links">
                <button
                  type="button"
                  className={notesMode === 'notas' ? 'is-active' : ''}
                  aria-pressed={notesMode === 'notas'}
                  onClick={() => setNotesMode('notas')}
                >
                  Notas
                </button>
                <button
                  type="button"
                  className={notesMode === 'links' ? 'is-active' : ''}
                  aria-pressed={notesMode === 'links'}
                  onClick={() => setNotesMode('links')}
                >
                  Links
                </button>
              </div>
            </div>
            {notesMode === 'links' && (
              <div className="diary-links-panel">
                <p className="diary-workspace-intro">Guarde referências úteis junto das suas anotações.</p>
                <form className="diary-links-form" onSubmit={saveDiaryLink}>
                  <input
                    aria-label="Nome do link"
                    placeholder="Nome da referência"
                    value={linkTitle}
                    onChange={(event) => setLinkTitle(event.target.value)}
                    required
                  />
                  <input
                    aria-label="Endereço do link"
                    type="url"
                    placeholder="https://..."
                    value={linkUrl}
                    onChange={(event) => setLinkUrl(event.target.value)}
                    required
                  />
                  <button type="submit">Adicionar link</button>
                </form>
                <div className="diary-links-list">
                  {links.filter((item) => item && item.url && !item.deletedAt).slice(0, 6).map((item) => (
                    <div className="diary-link-item" key={item.id}>
                      <a href={item.url} target="_blank" rel="noreferrer">
                        <span>{item.title || item.domain || item.url}</span>
                        <small>{item.url}</small>
                      </a>
                      <button
                        type="button"
                        aria-label={`Excluir ${item.title || item.url}`}
                        onClick={() => removeDiaryLink(item.id)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {!links.some((item) => item && item.url && !item.deletedAt) && (
                    <p className="diary-links-empty">Nenhum link salvo ainda.</p>
                  )}
                </div>
              </div>
            )}
          </section>
          <CareerPlanCard
            setEntries={setDiaryEntries}
            setPlanItems={setPlanItems}
            onNotice={onNotice}
          />
          <DiaryNotes
            entries={diaryEntries}
            setEntries={setDiaryEntries}
            planItems={planItems}
            setPlanItems={setPlanItems}
            onOpenPlanning={() => navigate?.('Foco', { openPlanning: true })}
            cloudUserId={cloudUserId}
            editingEntry={editingDiaryEntry}
            onEditingChange={setEditingDiaryEntry}
            focusMessageId={focusMessageId}
            sectionRef={diaryNotesRef}
            onSaved={() => {
              setCalendarScrollRequest((request) => request + 1);
            }}
            onEditingCancelled={() => {
              setCalendarScrollRequest((request) => request + 1);
            }}
          />
          <button
            type="button"
            className="diary-calendar-jump-button"
            onClick={() => {
              const target = diaryTimelineRef.current || diaryCalendarRef.current;
              target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              target?.focus({ preventScroll: true });
            }}
            aria-label="Ir para o calendário"
          >
            <CalendarBlank size={16} aria-hidden="true" />
            <span>ir para calendário</span>
          </button>
          <DiaryCalendar
            sessions={sessions}
            entries={diaryEntries}
            sectionRef={diaryCalendarRef}
            addEventRequest={calendarAddRequest}
            timelineRef={diaryTimelineRef}
            onSelectNote={(entry) => {
              if (entry) setFocusMessageId(entry.id);
            }}
            onEditNote={(entry) => {
              if (!entry) return;
              setEditingDiaryEntry(entry);
              setNotesScrollRequest((request) => request + 1);
            }}
            onDeleteNote={(entry) => {
              if (!entry) return;
              if (!window.confirm(`Excluir a anotação "${entry.title}"?`)) return;
              setDiaryEntries((previous) => previous.filter((item) => item.id !== entry.id));
              if (editingDiaryEntry?.id === entry.id) setEditingDiaryEntry(null);
            }}
          />
          <details className="diary-workspace-details recent-sessions-details">
            <summary>ver todos os registros recentes</summary>
            <h3 className="recent-title">registros recentes</h3>
            <div className="timeline">
              {sessions.map((session) => (
                <SessionEntry
                  key={session.id}
                  session={session}
                  categoryColor={categoryColors[session.category]}
                  onEdit={openEdit}
                  onDelete={confirmDelete}
                  onReview={(sessionId) => updateSession(sessionId, { reviewedAt: Date.now() })}
                />
              ))}
            </div>
          </details>
        </div>
      )}

      {view === 'analises' && (
        <div className="diary-workspace-content" id="diary-analises">
          <p className="diary-workspace-intro">indicadores para entender seus padrões, sem sobrecarregar a rotina.</p>
          <NexoPlusOffer />
          <WeeklyStats seconds={weeklySeconds} trend={ratingSummary} bars={bars} activity={activity} />
          <ProductivityReport sessions={sessions} categoryColors={categoryColors} />
          <AttentionConsistency sessions={sessions} />
          <details className="diary-workspace-details session-summary-details">
            <summary><mark></mark>ais indicadores de registros</summary>
            <section className="diary-summary" aria-label="Resumo das sessões">
              <div className="diary-summary-item">
                <span>registro</span>
                <strong>{sessions.length}</strong>
                <small>{evaluatedSessions.length} avaliadas</small>
              </div>
              <span className="diary-summary-separator" aria-hidden="true">
                <DotsThreeVertical size={18} weight="bold" />
              </span>
              <div className="diary-summary-item">
                <span>atenção média</span>
                <strong>{averageRating.toFixed(1)}/5</strong>
                <small>autoavaliação</small>
              </div>
            </section>
          </details>
          <details className="diary-workspace-details cycle-history-details">
            <summary>histórico de ciclos e descansos</summary>
            <section className="cycle-history-summary" aria-label="Histórico de ciclos e descansos">
              <div className="cycle-history-heading">
                <h3>HISTÓRICO DE CICLOS</h3>
                <span>{cycleHistory.length}</span>
              </div>
              <div className="cycle-history-totals">
                <p><strong>{cycleSummary.focusCount}</strong> focos registrados</p>
                <p><strong>{cycleSummary.completedBreaks}</strong> descansos concluídos</p>
                <p><strong>{cycleSummary.interruptedBreaks}</strong> descansos interrompidos</p>
                <p><strong>{Math.floor(cycleSummary.breakSeconds / 60)}m</strong> de descanso</p>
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
          </details>
        </div>
      )}

      {view === 'revisoes' && (
        <div className="diary-workspace-content" id="diary-revisoes">
          <p className="diary-workspace-intro">Reflita sobre o período e exporte seus resultados quando precisar.</p>
          <PeriodReviews sessions={sessions} />
          <details className="diary-workspace-details report-export-details">
            <summary>Exportar relatório (CSV ou PDF)</summary>
            <ReportExport sessions={sessions} />
          </details>
        </div>
      )}

      <Modal
        open={Boolean(editingSession)}
        onClose={closeEdit}
        variant="drawer"
        closeIcon="caret"
      >
        {editingSession && (
          <>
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
            {canReviewInCloud(editingSession, cloudUserId) && (
              <CloudRecordReview
                key={`${cloudUserId}:${editingSession.id}`}
                category="sessions"
                userId={cloudUserId}
                recordId={editingSession.id}
                draft={sessionReviewDraft(editingSession, editTitle, editNotes, editRating)}
              />
            )}
          </>
        )}
      </Modal>
    </>
  );
}
