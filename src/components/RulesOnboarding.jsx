import React, { useEffect, useRef, useState } from 'react';
import { BellRinging, Cake, CheckCircle, Timer } from '@phosphor-icons/react';
import { useStored } from '../hooks/useStored';
import '../styles/rulesOnboarding31_3.css';

const STORAGE_KEY = 'rules-onboarding-v1';
const DEMO_MS = 60_000;
const EMPTY = { status: 'intro', endsAt: null };

function remainingSeconds(endsAt, now) {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export default function RulesOnboarding({ onFinish }) {
  const [progress, setProgress] = useStored(STORAGE_KEY, EMPTY);
  const [now, setNow] = useState(() => Date.now());
  const [notificationMessage, setNotificationMessage] = useState('');
  const notified = useRef(false);
  const status = progress?.status || 'intro';
  const endsAt = Number(progress?.endsAt) || 0;
  const seconds = remainingSeconds(endsAt, now);
  const isReady = status === 'done' || (status === 'running' && endsAt > 0 && seconds === 0);

  useEffect(() => {
    if (status !== 'running' || !endsAt) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [status, endsAt]);

  useEffect(() => {
    if (!isReady || notified.current || status === 'finished') return;
    notified.current = true;
    setProgress({ status: 'done', endsAt });
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then((registration) => {
      if (!registration?.active) return;
      return registration.showNotification('NEXO · Bolo pronto!', {
        body: 'O tempo demonstrativo terminou. Sua primeira regra está explicada.',
        tag: 'nexo-rules-onboarding-cake',
        renotify: false,
      });
    }).catch(() => {});
  }, [isReady, status, endsAt, setProgress]);

  const finish = () => {
    setProgress({ status: 'finished', endsAt: null });
    onFinish();
  };

  const begin = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') setNotificationMessage('Sem permissão, o aviso aparecerá nesta tela.');
      } catch {
        setNotificationMessage('O aviso aparecerá nesta tela.');
      }
    }
    notified.current = false;
    const nextEndsAt = Date.now() + DEMO_MS;
    setNow(Date.now());
    setProgress({ status: 'running', endsAt: nextEndsAt });
  };

  return (
    <section className="rules-onboarding" aria-label="Conhecendo as Regras">
      <div className="rules-onboarding-heading">
        <span className="rules-onboarding-mark"><Cake size={26} weight="duotone" /></span>
        <span className="rules-onboarding-step">CONHEÇA AS REGRAS · 1 MINUTO</span>
      </div>
      {status === 'intro' ? (
        <>
          <h2>Uma ação. Um lembrete. Menos coisas para lembrar.</h2>
          <p>Imagine colocar um bolo no forno. Você decide quando começar a contagem e o aplicativo pode avisar quando o tempo terminar.</p>
          <div className="rules-onboarding-steps">
            <div><CheckCircle size={18} /> <span>1. Preparar e colocar o bolo no forno</span></div>
            <div><Timer size={18} /> <span>2. Iniciar um exemplo de 1 minuto</span></div>
            <div><BellRinging size={18} /> <span>3. Receber o aviso e conhecer suas regras</span></div>
          </div>
          <p className="rules-onboarding-caption">É uma demonstração. Nenhuma regra permanente será criada.</p>
          <button
            type="button"
            className="rules-onboarding-primary nexo-welcome-start-button nexo-welcome-neobrutalist-button"
            onClick={begin}
          >
            Experimentar o lembrete
            <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
              <BellRinging size={11} aria-hidden="true" />
            </span>
          </button>
          <button type="button" className="secondary rules-onboarding-secondary rules-onboarding-skip" onClick={finish}>Pular apresentação</button>
        </>
      ) : isReady ? (
        <>
          <h2>Seu bolo está pronto! 🎂</h2>
          <p>Esse é o princípio das Regras: combinar uma atividade, uma condição e a ação que deve acontecer.</p>
          <p className="rules-onboarding-caption">A contagem demonstrativa acabou. Agora você pode criar regras reais usando os gatilhos disponíveis.</p>
          <button
            type="button"
            className="rules-onboarding-primary nexo-welcome-start-button nexo-welcome-neobrutalist-button"
            onClick={finish}
          >
            Explorar minhas regras
            <span className="nexo-welcome-neobrutalist-icon nexo-welcome-neobrutalist-icon-small">
              <CheckCircle size={11} aria-hidden="true" />
            </span>
          </button>
        </>
      ) : (
        <>
          <h2>Seu bolo está no forno</h2>
          <p>O relógio está contando o tempo. Você pode sair desta aba e voltar para ver o resultado.</p>
          <div className="rules-onboarding-timer" role="timer" aria-label="Tempo restante">
            {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
          </div>
          <p className="rules-onboarding-caption">{notificationMessage || 'A notificação nativa depende das permissões e do navegador.'}</p>
          <button type="button" className="secondary rules-onboarding-secondary rules-onboarding-end" onClick={finish}>Encerrar demonstração</button>
        </>
      )}
    </section>
  );
}
