import React from 'react';
import CloudRecordReview from '../features/diary/CloudRecordReview32_3_9.jsx';
import { useCloudReviewIdentity } from '../hooks/useCloudReviewIdentity32_3_10.js';
import { canReviewInCloud, sessionReviewDraft } from '../lib/cloudReviewEligibility32_3_10.js';
import {
  ArrowSquareOut, CaretDown, Copy, DotsThreeVertical, Gear, Trash, XCircle,
} from '@phosphor-icons/react';
import { GlassLinksIcon } from '../components/BottomNav.jsx';
import WeeklyStats from '../features/diary/WeeklyStats';
import ProductivityReport from '../features/diary/ProductivityReport.jsx';
import '../styles/diaryWorkspace.css';
import DiaryNotes from '../features/diary/DiaryNotes.jsx';
import CareerPlanCard from '../features/diary/CareerPlanCard.jsx';
import DiaryCalendar from '../features/diary/DiaryCalendar.jsx';
import AttentionConsistency from '../features/diary/AttentionConsistency.jsx';
import Feedback360 from '../features/diary/Feedback360.jsx';
import NexoPlusOffer from '../features/diary/NexoPlusOffer.jsx';
import Modal from '../components/Modal';
import EditSessionDialog from '../features/diary/EditSessionDialog';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext.jsx';
import { dailyBars, dailyBarActivity, sessionMinutes } from '../lib/analytics.js';
import { cycleHistorySummary } from '../lib/cycleHistory.js';
import { deriveProductivityInsights } from '../lib/productivityInsights.js';
import InsightCard from '../features/diary/InsightCard.jsx';
import { addLink, normalizeUrl, trashLinks } from '../models/link.js';

const defaultCategoryColors = {
  Fundação: '#f97316',
  Escrita: '#ec4899',
  Estudo: '#3b82f6',
  Programação: '#8b5cf6',
};

export default function Diary({
  navigate, onNotice, openSessionRequest = null, addRequest = null,
  calendarView = 'month', onCalendarViewChange, onMarkdownEditorChange,
  markdownEditorBackRequest = 0,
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
  const [linksPanelMinimized, setLinksPanelMinimized] = React.useState(false);
  const [calendarNavigationHidden, setCalendarNavigationHidden] = React.useState(true);
  const [workspaceChromeHidden, setWorkspaceChromeHidden] = React.useState(false);
  const [workspaceSearch, setWorkspaceSearch] = React.useState('');
  const [workspaceSearchFilter, setWorkspaceSearchFilter] = React.useState('todos');
  const [linkTitle, setLinkTitle] = React.useState('');
  const [linkUrl, setLinkUrl] = React.useState('');
  const [recentDiaryLinkId, setRecentDiaryLinkId] = React.useState(null);
  const [recentDiaryLink, setRecentDiaryLink] = React.useState(null);
  const [editingSession, setEditingSession] = React.useState(null);
  const [editingDiaryEntry, setEditingDiaryEntry] = React.useState(null);
  const [focusMessageId, setFocusMessageId] = React.useState(null);
  const diaryNotesRef = React.useRef(null);
  const diaryCalendarRef = React.useRef(null);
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
      const target = diaryCalendarRef.current;
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [calendarScrollRequest]);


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
      const normalizedUrl = normalizeUrl(url);
      const currentLinks = Array.isArray(links)
        ? links.filter((item) => item && typeof item.url === 'string')
        : [];
      if (currentLinks.some((item) => item?.url === normalizedUrl && !item.deletedAt)) {
        throw new Error('Este link já foi salvo');
      }
      const [newLink] = addLink([], { title, url: normalizedUrl });
      setRecentDiaryLinkId(newLink.id);
      setRecentDiaryLink(newLink);
      setLinks([newLink, ...currentLinks.filter((item) => item?.url !== newLink.url)]);
      setLinkTitle('');
      setLinkUrl('');
      onNotice?.({ variant: 'reminder', title: 'link salvo' });
    } catch (error) {
      onNotice?.(error.message);
    }
  };

  const removeDiaryLink = (id) => {
    if (recentDiaryLink?.id === id) setRecentDiaryLink(null);
    setLinks((current) => trashLinks(Array.isArray(current) ? current : [], [id]));
  };

  const copyDiaryLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      onNotice?.({ variant: 'reminder', title: 'link copiado' });
    } catch (error) {
      onNotice?.('Não foi possível copiar o link');
    }
  };

  const openDiaryLink = (url) => {
    if (!window.confirm('Deseja ir para outra página?')) return;
    window.open(url, '_blank', 'noopener,noreferrer');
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
    onNotice?.({ variant: 'reminder', title: 'sessão atualizada' });
  };

  const confirmDelete = (sessionId) => {
    const session = sessions.find((item) => item.id === sessionId);
    if (!session || !window.confirm(`Excluir a sessão "${session.title}"?`)) return;
    deleteSession(sessionId);
    onNotice?.({ variant: 'reminder', title: 'sessão excluída' });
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
  const productivityInsights = React.useMemo(
    () => deriveProductivityInsights(sessions),
    [sessions],
  );
  const visibleDiaryLinks = [...links]
    .filter((item) => item && item.url && !item.deletedAt)
    .sort((a, b) => {
      if (a.id === recentDiaryLinkId) return -1;
      if (b.id === recentDiaryLinkId) return 1;
      const createdAt = (item) => (
        typeof item.createdAt === 'number' ? item.createdAt : Date.parse(item.createdAt || '') || 0
      );
      return createdAt(b) - createdAt(a);
    });
  const diaryLinksForCard = recentDiaryLink
    ? [recentDiaryLink, ...visibleDiaryLinks.filter((item) => item.id !== recentDiaryLink.id)]
    : visibleDiaryLinks;
  const workspaceSearchResults = React.useMemo(() => {
    const query = workspaceSearch.trim().toLocaleLowerCase('pt-BR');
    if (!query) return [];
    const records = [
      ...sessions.map((item) => ({
        id: `session-${item.id}`,
        type: 'session',
        sessionId: item.id,
        title: item.title || 'sessão de foco',
        detail: [item.bookTitle].filter(Boolean).join(' · '),
        note: item.note || '',
        focusName: item.focusName || '',
        category: item.category || item.activity || '',
        rating: item.rating,
        searchText: [
          item.title,
          item.note,
          item.focusName,
          item.category,
          item.activity,
          item.bookTitle,
          item.minutes,
          item.actualSeconds,
          item.rating,
          Number(item.timestamp) ? new Date(Number(item.timestamp)).toLocaleDateString('pt-BR') : '',
        ].filter((value) => value !== null && value !== undefined && value !== '').join(' '),
        timestamp: Number(item.timestamp) || Number(item.createdAt) || Date.parse(item.createdAt || '') || 0,
      })),
      ...diaryEntries.map((item) => ({
        id: `note-${item.id}`,
        type: 'note',
        entryId: item.id,
        title: item.title || 'nota',
        detail: item.body || '',
        searchText: [item.title, item.body].filter(Boolean).join(' '),
        timestamp: Number(item.createdAt) || Date.parse(item.createdAt || '') || 0,
      })),
      ...planItems.map((item) => ({
        id: `task-${item.id}`,
        type: 'task',
        taskId: item.id,
        title: item.title || 'tarefa',
        detail: item.notes || '',
        searchText: [item.title, item.notes].filter(Boolean).join(' '),
        timestamp: item.date ? new Date(`${item.date}T12:00:00`).getTime() : Number(item.createdAt) || 0,
      })),
    ];
    return records
      .filter((item) => workspaceSearchFilter === 'todos'
        || (workspaceSearchFilter === 'sessoes' && item.type === 'session')
        || (workspaceSearchFilter === 'notas' && item.type === 'note')
        || (workspaceSearchFilter === 'tarefas' && item.type === 'task'))
      .filter((item) => item.searchText.toLocaleLowerCase('pt-BR').includes(query))
      .sort((left, right) => right.timestamp - left.timestamp);
  }, [diaryEntries, planItems, sessions, workspaceSearch, workspaceSearchFilter]);
  const notesLinksCard = (
    <section className="diary-notes-links-card" aria-label="Espaço de notas e links">
      <div className="diary-notes-links-heading">
        <div><h3>notas e referências</h3></div>
        <div className="diary-notes-links-actions">
          <button type="button" className="diary-links-review-button" onClick={() => navigate?.('Links')} aria-label="Revisar e organizar links" title="Revisar e organizar links"><GlassLinksIcon /></button>
          <div className="diary-notes-links-toggle" role="group" aria-label="Alternar entre notas e links">
            <button type="button" className={notesMode === 'notas' ? 'is-active' : ''} aria-pressed={notesMode === 'notas'} onClick={() => { setNotesMode('notas'); setLinksPanelMinimized(false); }}>Calendário</button>
            <button type="button" className={`diary-links-mode-button${notesMode === 'links' ? ' is-active' : ''}`} aria-pressed={notesMode === 'links'} aria-expanded={notesMode === 'links' ? !linksPanelMinimized : undefined} onClick={() => { if (notesMode === 'links') setLinksPanelMinimized((current) => !current); else { setNotesMode('links'); setLinksPanelMinimized(false); } }}>Links</button>
          </div>
        </div>
      </div>
      {notesMode === 'links' && !linksPanelMinimized && (
        <div className="diary-links-panel">
          <div className="diary-links-intro-row">
            <p className="diary-workspace-intro">guarde referências úteis junto das suas anotações.</p>
          </div>
          <form className="diary-links-form" onSubmit={saveDiaryLink}>
            <input aria-label="nome do link" placeholder="nome da referência" value={linkTitle} onChange={(event) => setLinkTitle(event.target.value)} required />
            <input aria-label="Endereço do link" type="url" placeholder="https://..." value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} required />
            <button type="submit">adicionar link</button>
          </form>
          <div className="diary-links-list">
            {diaryLinksForCard.slice(0, 2).map((item) => (
              <div className="diary-link-item" key={item.id}>
                <div className="diary-link-copy"><span>{item.title || item.domain || item.url}</span><small>{item.url}</small></div>
                <button type="button" className="diary-link-action" aria-label={`Copiar ${item.title || item.url}`} title="Copiar link" onClick={() => copyDiaryLink(item.url)}><Copy size={14} aria-hidden="true" /></button>
                <button type="button" className="diary-link-action" aria-label={`Abrir ${item.title || item.url}`} title="Abrir link" onClick={() => openDiaryLink(item.url)}><ArrowSquareOut size={14} aria-hidden="true" /></button>
                <button type="button" className="diary-notes-message-delete" aria-label={`Excluir ${item.title || item.url}`} onClick={() => removeDiaryLink(item.id)}><Trash size={15} aria-hidden="true" /></button>
              </div>
            ))}
            {!links.some((item) => item && item.url && !item.deletedAt) && <p className="diary-links-empty">nenhum link salvo ainda.</p>}
          </div>
        </div>
      )}
    </section>
  );

  return (
    <>
      <header className="diary-workspace-header">
        <div className={`diary-workspace-header-row${workspaceChromeHidden ? ' is-collapsed' : ''}`}>
          {view === 'registros' && workspaceChromeHidden
            ? notesLinksCard
            : <h2>seu espaço, no seu ritmo.</h2>}
          <button
            type="button"
            className={`diary-workspace-collapse-toggle${workspaceChromeHidden ? ' is-collapsed' : ''}${calendarNavigationHidden ? ' is-calendar-controls-hidden' : ''}`}
            aria-label={workspaceChromeHidden ? 'Mostrar cabeçalho do Diário' : 'Ocultar cabeçalho do Diário'}
            aria-expanded={!workspaceChromeHidden}
            onClick={() => setWorkspaceChromeHidden((current) => !current)}
          >
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </header>
      {view === 'registros' && (
        <div className={`diary-calendar-external-heading${workspaceChromeHidden ? ' is-collapsed' : ''}`}>

        </div>
      )}
      {view === 'registros' && !calendarNavigationHidden && (
        <div className="diary-calendar-view-toggle diary-workspace-view-toggle" role="group" aria-label="Visualização do calendário">
          {[
            ['month', 'mês'],
            ['day', 'dia'],
            ['list', 'lista'],
            ['week', 'semana'],
            ['year', 'ano'],
            ['roadmap', 'registros'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={calendarView === value ? 'is-active' : ''}
              aria-pressed={calendarView === value}
              onClick={() => onCalendarViewChange?.(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <nav className={`diary-workspace-tabs${workspaceChromeHidden || calendarNavigationHidden ? ' is-collapsed' : ''}`} aria-label="Visualizações do Diário">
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
          <CareerPlanCard
            setEntries={setDiaryEntries}
            setPlanItems={setPlanItems}
            onNotice={onNotice}
          />
          <DiaryCalendar
            sessions={sessions}
            entries={diaryEntries}
            setEntries={setDiaryEntries}
            goalColors={categoryColors}
            sectionRef={diaryCalendarRef}
            addEventRequest={calendarAddRequest}
            navigationHidden={calendarNavigationHidden}
            onToggleNavigation={() => setCalendarNavigationHidden((current) => !current)}
            historyQuery={workspaceSearch}
            searchActive={Boolean(workspaceSearch.trim())}
            searchResults={workspaceSearchResults}
            onMarkdownEditorChange={onMarkdownEditorChange}
            markdownEditorBackRequest={markdownEditorBackRequest}
            searchResultFilters={(
              <div className="diary-calendar-history-filters" role="group" aria-label="Filtrar resultados da busca">
                {[
                  ['todos', 'todos'],
                  ['sessoes', 'sessões'],
                  ['notas', 'notas'],
                  ['tarefas', 'tarefas'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={workspaceSearchFilter === value ? 'is-active' : ''}
                    aria-pressed={workspaceSearchFilter === value}
                    onClick={() => setWorkspaceSearchFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            searchField={(
              <label className={`diary-workspace-search${workspaceChromeHidden || calendarNavigationHidden ? ' is-hidden' : ''}`}>
                <input
                  type="search"
                  value={workspaceSearch}
                  placeholder="buscar ..."
                  aria-label="Buscar no Nex"
                  onChange={(event) => setWorkspaceSearch(event.target.value)}
                />
                {workspaceSearch && (
                  <button
                    type="button"
                    aria-label="Limpar busca"
                    onClick={() => setWorkspaceSearch('')}
                  >
                    <XCircle size={17} aria-hidden="true" />
                  </button>
                )}
              </label>
            )}
            calendarView={calendarView}
            onCalendarViewChange={onCalendarViewChange}
            navigate={navigate}
            onEditSession={openEdit}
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
            onDeleteSession={(session) => {
              if (session) confirmDelete(session.id);
            }}
          />
          <DiaryNotes
            entries={diaryEntries}
            setEntries={setDiaryEntries}
            planItems={planItems}
            setPlanItems={setPlanItems}
            onOpenPlanning={() => navigate?.('Regras', { openPlanning: true })}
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
        </div>
      )}

      {view === 'analises' && (
        <div className="diary-workspace-content" id="diary-analises">
          <p className="diary-workspace-intro">indicadores para entender seus padrões, sem sobrecarregar a rotina.</p>
          <section className="diary-workspace-details" aria-labelledby="diary-insights-title">
            <h3 id="diary-insights-title" className="diary-insights-heading">observações sobre seu foco</h3>
            <InsightCard
              result={productivityInsights}
              onAction={(action) => navigate?.(action.target)}
            />
          </section>
          <NexoPlusOffer />
          <WeeklyStats seconds={weeklySeconds} trend={ratingSummary} bars={bars} activity={activity} />
          <ProductivityReport sessions={sessions} categoryColors={categoryColors} />
          <AttentionConsistency sessions={sessions} />
          <details className="diary-workspace-details session-summary-details">
            <summary><mark></mark>mais indicadores de registros</summary>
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
                <p className="cycle-history-title">histórico de ciclos</p>
                <span>{cycleHistory.length}</span>
              </div>
              <div className="cycle-history-totals">
                <p><span>focos registrados</span><strong>{cycleSummary.focusCount}</strong></p>
                <p><span>descansos concluídos</span><strong>{cycleSummary.completedBreaks}</strong></p>
                <p><span>descansos interrompidos</span><strong>{cycleSummary.interruptedBreaks}</strong></p>
                <p><span>de descanso</span><strong>{Math.floor(cycleSummary.breakSeconds / 60)}m</strong></p>
              </div>
              {cycleHistory.length === 0 ? (
                <p className="cycle-history-empty">nenhum ciclo registrado ainda.</p>
              ) : (
                <ol className="cycle-history-list">
                  {visibleCycleHistory.map((event) => (
                    <li key={event.id}>
                      <strong>{event.routineName?.toLowerCase()}</strong>
                      <span>{(event.status === 'completed' ? 'Concluído' : 'Interrompido').toLowerCase()}</span>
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
          <Feedback360 sessions={sessions} />
        </div>
      )}

      <Modal
        open={Boolean(editingSession)}
        onClose={closeEdit}
        variant="drawer"
        closeIcon="caret"
        title="Editar sessão"
        className="edit-session-drawer"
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
