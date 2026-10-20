import React, { useEffect, useRef, useState } from 'react';
import { useNexo } from './store/NexoContext.jsx';
import BottomNav from './components/BottomNav.jsx';
import StorageWarning from './components/StorageWarning.jsx';
import Toast from './components/Toast.jsx';
const Focus = React.lazy(() => import('./pages/Focus.jsx'));
const Habits = React.lazy(() => import('./pages/Habits.jsx'));
const Diary = React.lazy(() => import('./pages/Diary.jsx'));
const Jobs = React.lazy(() => import('./pages/Jobs.jsx'));

const pages = {
  Foco: Focus,
  Regras: Habits,
  Notas: Diary,
  Vagas: Jobs,
};

export default function App() {
  const [tab, setTab] = useState('Foco');
  const contentRef = useRef(null);
  const mountedRef = useRef(false);
  const { notice, setNotice } = useNexo();

  const Page = pages[tab];

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    contentRef.current?.focus({ preventScroll: true });
  }, [tab]);

  return (
    <div className="shell">
      <StorageWarning />
      <a className="skip-link" href="#nexo-content">Pular para o conteúdo</a>
      <BottomNav tab={tab} setTab={setTab} />
      <main
        ref={contentRef}
        id="nexo-content"
        className="content"
        tabIndex={-1}
        aria-label={`Conteúdo: ${tab === 'Regras' ? 'Hábitos' : tab === 'Notas' ? 'Diário' : tab === 'Vagas' ? 'Carreira' : 'Foco'}`}
      >
        <React.Suspense fallback={(
          <div className="nexo-page-loading" role="status" aria-live="polite">
            Carregando tela…
          </div>
        )}
        >
          <Page onNotice={setNotice} />
        </React.Suspense>
      </main>
      <Toast
        notice={notice}
        duration={tab === 'Vagas' ? 5000 : 4000}
        onDismiss={() => setNotice('')}
      />
    </div>
  );
}
