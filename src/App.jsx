import React, { useEffect, useRef, useState } from 'react';
import { useNexo } from './store/NexoContext.jsx';
import { storage } from './hooks/useStored';
import BottomNav from './components/BottomNav.jsx';
import NexoNotifications from './components/NexoNotifications.jsx';
import StorageWarning from './components/StorageWarning.jsx';
import Toast from './components/Toast.jsx';
import { AmbientAudioProvider } from './components/AmbientAudioController.jsx';
const Focus = React.lazy(() => import('./pages/Focus.jsx'));
const Habits = React.lazy(() => import('./pages/Habits.jsx'));
const Diary = React.lazy(() => import('./pages/Diary.jsx'));
const Jobs = React.lazy(() => import('./pages/Jobs.jsx'));
const Links = React.lazy(() => import('./pages/Links.jsx'));
const JobModeration = React.lazy(() => import('./pages/JobModeration.jsx'));

const pages = {
  Foco: Focus,
  Regras: Habits,
  Notas: Diary,
  Vagas: Jobs,
  Links,
};

export default function App() {
  const [tab, setTab] = useState('Foco');
  const [openPlanningRequest, setOpenPlanningRequest] = useState(0);
  const [openSessionRequest, setOpenSessionRequest] = useState(null);
  const [addRequest, setAddRequest] = useState(null);
  const [onboardingActive, setOnboardingActive] = useState(() => {
    const status = storage.get('nexo-focus-onboarding-v1', { status: 'new' })?.status;
    return status !== 'done' && status !== 'skipped';
  });
  const [studyRequest, setStudyRequest] = useState(null);
  const [shareDraft, setShareDraft] = useState('');
  const contentRef = useRef(null);
  const mountedRef = useRef(false);
  const { notice, setNotice } = useNexo();
  const isModerationRoute = new URLSearchParams(window.location.search).get('nexoAdmin') === '1';
  const navigate = (nextTab, options = {}) => {
    setAddRequest(null);
    setTab(nextTab);
    if (nextTab === 'Foco' && options.openPlanning) {
      setOpenPlanningRequest((request) => request + 1);
    }
    if (nextTab === 'Notas' && options.openSessionId != null) {
      setOpenSessionRequest((request) => ({ id: options.openSessionId, nonce: (request?.nonce || 0) + 1 }));
    }
    if (nextTab === 'Regras' && options.studyDeck) {
      setStudyRequest((request) => ({ deckId: options.studyDeck, nonce: (request?.nonce || 0) + 1 }));
    }
  };
  const addFromNavigation = (target) => {
    setAddRequest((request) => ({
      target,
      nonce: (request?.nonce || 0) + 1,
    }));
  };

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

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    contentRef.current?.focus({ preventScroll: true });
  }, [tab]);

  if (isModerationRoute) {
    return (
      <React.Suspense fallback={(
        <div className="nexo-page-loading" role="status" aria-live="polite">
          Carregando tela…
        </div>
      )}
      >
        <JobModeration />
      </React.Suspense>
    );
  }

  return (
    <AmbientAudioProvider>
      <div className="shell">
        <StorageWarning />
        <a className="skip-link" href="#nexo-content">Pular para o conteúdo</a>
        <NexoNotifications navigate={setTab} currentTab={tab} />
        <BottomNav tab={tab} setTab={navigate} onAdd={addFromNavigation} addDisabled={onboardingActive} />
        <main
          ref={contentRef}
          id="nexo-content"
          className="content"
          tabIndex={-1}
          aria-label={`Conteúdo: ${tab === 'Regras' ? 'Hábitos' : tab === 'Notas' ? 'Diário' : tab === 'Vagas' ? 'Carreira' : tab === 'Links' ? 'Links' : 'Foco'}`}
        >
          <React.Suspense fallback={(
            <div className="nexo-page-loading" role="status" aria-live="polite">
              Carregando tela…
            </div>
          )}
          >
            <Page
              onNotice={setNotice}
              onOnboardingChange={setOnboardingActive}
              navigate={navigate}
              openPlanningRequest={openPlanningRequest}
              openSessionRequest={openSessionRequest}
              addRequest={addRequest}
              studyRequest={studyRequest}
              onStudyConsumed={() => setStudyRequest(null)}
              shareDraft={shareDraft}
              onShareConsumed={() => setShareDraft('')}
            />
          </React.Suspense>
        </main>
        <Toast
          notice={notice}
          duration={tab === 'Vagas' ? 5000 : 4000}
          onDismiss={() => setNotice('')}
        />
      </div>
    </AmbientAudioProvider>
  );
}
