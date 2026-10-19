import React, { useState } from 'react';
import { useNexo } from './store/NexoContext.jsx';
import BottomNav from './components/BottomNav.jsx';
import Toast from './components/Toast.jsx';
import Focus from './pages/Focus.jsx';
import Habits from './pages/Habits.jsx';
import Diary from './pages/Diary.jsx';
import Jobs from './pages/Jobs.jsx';

const pages = {
  Foco: Focus,
  Regras: Habits,
  Notas: Diary,
  Vagas: Jobs,
};

export default function App() {
  const [tab, setTab] = useState('Foco');
  const { notice, setNotice } = useNexo();

  const Page = pages[tab];

  return (
    <main className="shell">
      <BottomNav tab={tab} setTab={setTab} />
      <div className="content">
        <Page onNotice={setNotice} />
      </div>
      <Toast
        notice={notice}
        duration={tab === 'Vagas' ? 5000 : 4000}
        onDismiss={() => setNotice('')}
      />
    </main>
  );
}
