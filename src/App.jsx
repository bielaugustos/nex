import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNexo } from './store/NexoContext.jsx';
import ArcNav from './components/ArcNav/index.tsx';
const NexoNotifications = React.lazy(() => import('./components/NexoNotifications.jsx'));
import StorageWarning from './components/StorageWarning.jsx';
import Toast from './components/Toast.jsx';
import { AmbientAudioProvider } from './components/AmbientAudioController.jsx';
import { useStored } from './hooks/useStored.js';
import { parseNoteRoute, closeNoteEditor } from './lib/noteRoute.js';
import { closePagesEditor, parsePagesEditorRoute } from './lib/pagesRoute.js';
const Focus = React.lazy(() => import('./pages/Focus.jsx'));
const Habits = React.lazy(() => import('./pages/Habits.jsx'));
const Diary = React.lazy(() => import('./pages/Diary.jsx'));
const Jobs = React.lazy(() => import('./pages/Jobs.jsx'));
const Links = React.lazy(() => import('./pages/Links.jsx'));
const NoteEditor = React.lazy(() => import('./pages/NoteEditor.jsx'));
const Pages = React.lazy(() => import('./pages/Pages.jsx'));
const JobModeration = React.lazy(() => import('./pages/JobModeration.jsx'));
// Adiciona o import lazy (junto com os outros)
const Games = React.lazy(() => import('./pages/Games.jsx'));
const NexAssistant = React.lazy(() => import('./components/NexAssistant.jsx'));

// Adiciona no objeto pages (linha 18)
const pages = {
  Foco: Focus,
  Regras: Habits,
  Notas: Diary,
  Vagas: Jobs,
  Links,
  gems: Games,
  Gems: Games,
  Games,
};

export function PageLoading() {
  return (
    <div className="nexo-page-loading" role="status" aria-live="polite" aria-label="Carregando tela">
      <svg className="nexo-page-loading-spinner" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
      </svg>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('Foco');
  const [arcNavOpen, setArcNavOpen] = useState(false);
  const [onboardingTabs, setOnboardingTabs] = useState({});
  const [openSessionRequest, setOpenSessionRequest] = useState(null);
  const [addRequest, setAddRequest] = useState(null);
  const [studyRequest, setStudyRequest] = useState(null);
  const [focusOrganizationView, setFocusOrganizationView] = useState('');
  const [diaryCalendarView, setDiaryCalendarView] = useStored('diary-calendar-view', 'month');
  const [flashcardDeckOpen, setFlashcardDeckOpen] = useState(false);
  const [flashcardDeckBackRequest, setFlashcardDeckBackRequest] = useState(null);
  const [linksSettingsOpen, setLinksSettingsOpen] = useState(false);
  const [linksSettingsBackRequest, setLinksSettingsBackRequest] = useState(0);
  const [linksInboxOpen, setLinksInboxOpen] = useState(false);
  const [linksInboxBackRequest, setLinksInboxBackRequest] = useState(0);
  const [linksCollectionOpen, setLinksCollectionOpen] = useState(false);
  const [linksCollectionBackRequest, setLinksCollectionBackRequest] = useState(0);
  const [assistantAnalyticsOpen, setAssistantAnalyticsOpen] = useState(false);
  useEffect(() => { if (tab !== 'Ajuda') setAssistantAnalyticsOpen(false); }, [tab]);
  const [assistantReturnTab, setAssistantReturnTab] = useState('Foco');
  const handleOnboardingChange = useCallback((active) => {
    setOnboardingTabs((current) => (current[tab] === active ? current : { ...current, [tab]: active }));
  }, [tab]);
  const [planStartRequest, setPlanStartRequest] = useState(null);
  const [shareDraft, setShareDraft] = useState('');
  const [noteEditorId, setNoteEditorId] = useState(() => parseNoteRoute());
  const [pagesEditorRoute, setPagesEditorRoute] = useState(() => parsePagesEditorRoute());
  const contentRef = useRef(null);
  const mountedRef = useRef(false);
  const { notice, setNotice } = useNexo();
  const isModerationRoute = new URLSearchParams(window.location.search).get('nexoAdmin') === '1';
  const navigate = useCallback((nextTab, options = {}) => {
    if (pagesEditorRoute) {
      closePagesEditor({ replace: true });
      setPagesEditorRoute(null);
    }
    setAddRequest(null);
    setTab(nextTab);
    if (Object.prototype.hasOwnProperty.call(options, 'focusOrganizationView')) {
      setFocusOrganizationView(options.focusOrganizationView || '');
    }
    if (nextTab === 'Notas') setDiaryCalendarView('month');
    setFlashcardDeckOpen(false);
    if (nextTab !== 'Links') {
      setLinksSettingsOpen(false);
      setLinksInboxOpen(false);
      setLinksCollectionOpen(false);
    }
    if (nextTab === 'Foco' && options.openPlanId != null) {
      setPlanStartRequest((request) => ({
        id: options.openPlanId,
        nonce: (request?.nonce || 0) + 1,
      }));
    }
    if (nextTab === 'Notas' && options.openSessionId != null) {
      setOpenSessionRequest((request) => ({ id: options.openSessionId, nonce: (request?.nonce || 0) + 1 }));
    }
    if (nextTab === 'Regras' && options.studyDeck) {
      setStudyRequest((request) => ({ deckId: options.studyDeck, nonce: (request?.nonce || 0) + 1 }));
    }
  }, [pagesEditorRoute]);
  const handleFlashcardDeckBack = useCallback(() => {
    setFlashcardDeckBackRequest((request) => ({ nonce: (request?.nonce || 0) + 1 }));
    setFlashcardDeckOpen(false);
  }, []);

  useEffect(() => {
    const sync = () => {
      setNoteEditorId(parseNoteRoute());
      setPagesEditorRoute(parsePagesEditorRoute());
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  useEffect(() => {
    if (noteEditorId) setTab('Notas');
  }, [noteEditorId]);

  useEffect(() => {
    if (pagesEditorRoute?.sourceTab && pagesEditorRoute.sourceTab !== tab) {
      setTab(pagesEditorRoute.sourceTab);
    }
  }, [pagesEditorRoute, tab]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = [params.get('url'), params.get('text')].find(Boolean);
    if (!shared) return;
    setTab('Links');
    setShareDraft(shared);
    ['url', 'text', 'title'].forEach((key) => params.delete(key));
    const query = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
  }, []);

  useEffect(() => {
    const target = {
      focus: 'Foco',
      habits: 'Regras',
      journal: 'Notas',
      career: 'Vagas',
    }[new URLSearchParams(window.location.search).get('nexoPushCategory')];
    if (!target) return;

    setTab(target);
    const url = new URL(window.location.href);
    url.searchParams.delete('nexoPushCategory');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    const handle = (event) => {
      if (event.data?.type !== 'NEXO_PUSH_OPEN') return;
      const target = {
        focus: 'Foco',
        habits: 'Regras',
        journal: 'Notas',
        career: 'Vagas',
      }[event.data.category];
      if (target) setTab(target);
    };
    navigator.serviceWorker?.addEventListener('message', handle);
    return () => navigator.serviceWorker?.removeEventListener('message', handle);
  }, []);

  const Page = pages[tab];
  const consumeStudyRequest = useCallback(() => setStudyRequest(null), []);
  const consumeShareDraft = useCallback(() => setShareDraft(''), []);
  const navigateArc = useCallback((path) => {
    const target = {
      '/': 'Foco',
      '/foco': 'Foco',
      '/regras': 'Regras',
      '/notas': 'Notas',
      '/vagas': 'Vagas',
      '/links': 'Links',
      '/gems': 'gems',
    }[path];
    if (path === '/ajuda') {
      setAssistantReturnTab(tab);
      setTab('Ajuda');
      return;
    }
    if (target) navigate(target);
  }, [navigate, tab]);
  const arcBackLabel = noteEditorId
    ? 'Voltar para notas'
    : pagesEditorRoute
      ? `Voltar para ${pagesEditorRoute.sourceTab === 'Notas' ? 'notas' : 'foco'}`
      : focusOrganizationView
        ? 'Voltar para foco'
        : flashcardDeckOpen
          ? 'Voltar para decks'
          : linksSettingsOpen || linksInboxOpen || linksCollectionOpen
            ? 'Voltar para links'
            : tab === 'Ajuda'
              ? (assistantAnalyticsOpen ? 'Voltar para dados e privacidade' : `Voltar para ${assistantReturnTab.toLowerCase()}`)
            : '';
  const arcBackAction = useCallback(() => {
    if (tab === 'Ajuda') {
      if (assistantAnalyticsOpen) { setAssistantAnalyticsOpen(false); return; }
      navigate(assistantReturnTab);
      return;
    }
    if (noteEditorId) {
      closeNoteEditor();
      setNoteEditorId(null);
      return;
    }
    if (pagesEditorRoute) {
      closePagesEditor();
      setPagesEditorRoute(null);
      return;
    }
    if (focusOrganizationView) {
      setFocusOrganizationView('');
      return;
    }
    if (flashcardDeckOpen) {
      handleFlashcardDeckBack();
      return;
    }
    if (linksSettingsOpen) {
      setLinksSettingsBackRequest((value) => value + 1);
      return;
    }
    if (linksInboxOpen) {
      setLinksInboxBackRequest((value) => value + 1);
      return;
    }
    if (linksCollectionOpen) {
      setLinksCollectionBackRequest((value) => value + 1);
    }
  }, [
    flashcardDeckOpen,
    focusOrganizationView,
    handleFlashcardDeckBack,
    linksCollectionOpen,
    linksInboxOpen,
    linksSettingsOpen,
    navigate,
    noteEditorId,
    pagesEditorRoute,
    assistantReturnTab,
    assistantAnalyticsOpen,
    tab,
  ]);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    contentRef.current?.focus({ preventScroll: true });
  }, [tab]);

  if (isModerationRoute) {
    return (
      <React.Suspense fallback={<PageLoading />}>
        <JobModeration />
      </React.Suspense>
    );
  }

  return (
    <AmbientAudioProvider>
      <ArcNav currentPath={{
        Foco: '/',
        Regras: '/regras',
        Notas: '/notas',
        Vagas: '/vagas',
        Links: '/links',
        gems: '/gems',
        Gems: '/gems',
        Games: '/gems',
        Ajuda: '/ajuda',
      }[tab] || '/'}
        navigate={navigateArc}
        onOpenChange={setArcNavOpen}
        backAction={arcBackLabel ? arcBackAction : undefined}
        backLabel={arcBackLabel}
      />
      {noteEditorId && (
        <React.Suspense fallback={<PageLoading />}>
          <NoteEditor taskId={noteEditorId} onClose={closeNoteEditor} />
        </React.Suspense>
      )}
      <div style={noteEditorId ? { display: 'none' } : undefined}>
      <div className="shell">
        <StorageWarning />
        <a className="skip-link" href="#nexo-content">Pular para o conteúdo</a>
        <React.Suspense fallback={null}>
          <NexoNotifications navigate={navigate} currentTab={tab} />
        </React.Suspense>
        <main
          ref={contentRef}
          id="nexo-content"
          className={`content${tab === 'Notas' ? ' content-notes' : ''}`}
          tabIndex={-1}
          aria-label={`Conteúdo: ${tab}`}
        >
          {tab === 'Ajuda' ? (
            <React.Suspense fallback={<PageLoading />}>
              <div className="assistant-route-page">
                <NexAssistant analyticsOpen={assistantAnalyticsOpen} onAnalyticsChange={setAssistantAnalyticsOpen} />
              </div>
            </React.Suspense>
          ) : (
            <React.Suspense fallback={<PageLoading />}>
              <Page
                onNotice={setNotice}
                navigate={navigate}
                planStartRequest={planStartRequest}
                openSessionRequest={openSessionRequest}
                addRequest={addRequest}
                organizationView={tab === 'Foco' ? focusOrganizationView : ''}
                onOrganizationViewChange={setFocusOrganizationView}
                studyRequest={studyRequest}
                onStudyConsumed={consumeStudyRequest}
                flashcardDeckOpen={flashcardDeckOpen}
                flashcardDeckBackRequest={flashcardDeckBackRequest}
                onFlashcardDeckOpenChange={setFlashcardDeckOpen}
                linksSettingsBackRequest={linksSettingsBackRequest}
                onLinksSettingsChange={setLinksSettingsOpen}
                linksInboxBackRequest={linksInboxBackRequest}
                onLinksInboxChange={setLinksInboxOpen}
                linksCollectionBackRequest={linksCollectionBackRequest}
                onLinksCollectionChange={setLinksCollectionOpen}
                shareDraft={shareDraft}
                onShareConsumed={consumeShareDraft}
                calendarView={diaryCalendarView}
                onCalendarViewChange={setDiaryCalendarView}
                onOnboardingChange={handleOnboardingChange}
              />
            </React.Suspense>
          )}
        </main>
        {pagesEditorRoute && (
          <React.Suspense fallback={<PageLoading />}>
            <Pages routeMode />
          </React.Suspense>
        )}
        <Toast
          notice={notice}
          duration={tab === 'Vagas' ? 5000 : 4000}
          onDismiss={() => setNotice('')}
        />
      </div>
      </div>
    </AmbientAudioProvider>
  );
}
