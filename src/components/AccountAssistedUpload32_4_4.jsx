import React, { useCallback, useEffect, useRef, useState } from 'react';
import AccountIncrementalUpload32_4_3 from './AccountIncrementalUpload32_4_3.jsx';
import { changedSinceChecked, inspectLocal } from '../lib/localChangeIndicator32_4_4.mjs';

/** Indicador local somente leitura ao redor do envio com confirmação existente. */
export default function AccountAssistedUpload32_4_4({ userId }) {
  const [snapshot, setSnapshot] = useState(null);
  const [checked, setChecked] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const latestUser = useRef(userId);
  latestUser.current = userId;

  const refresh = useCallback(() => {
    if (!userId || latestUser.current !== userId) return;
    try {
      setSnapshot({
        notes: inspectLocal(window.localStorage, userId, 'notes'),
        sessions: inspectLocal(window.localStorage, userId, 'sessions'),
      });
    } catch {
      setSnapshot(null);
    }
  }, [userId]);

  useEffect(() => {
    setChecked(null);
    setExpanded(false);
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    document.addEventListener('visibilitychange', onVisible);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 5000);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  const changed = Boolean(
    snapshot
    && checked
    && (changedSinceChecked(snapshot.notes, checked.notes)
      || changedSinceChecked(snapshot.sessions, checked.sessions)),
  );

  return (
    <section className="nexo-account-import" aria-label="Acompanhamento local de alterações de Foco e Notas">
      <h3>Sincronização assistida</h3>
      <p>Detecta mudanças neste dispositivo e facilita a conferência. Não envia dados automaticamente.</p>
      {snapshot ? (
        <>
          <p>Notas locais: <strong>{snapshot.notes.count ?? 'indisponível'}</strong> · Sessões de Foco: <strong>{snapshot.sessions.count ?? 'indisponível'}</strong></p>
          {(snapshot.notes.problem || snapshot.sessions.problem) && (
            <p role="alert">{snapshot.notes.problem || snapshot.sessions.problem}</p>
          )}
          <p role="status" aria-live="polite">
            {checked === null
              ? 'Dados locais detectados. Compare com a nuvem antes de enviar.'
              : changed
                ? 'Alterações locais desde a última conferência. Revise antes de enviar.'
                : 'Nenhuma mudança local desde a última conferência. Isso não garante que a nuvem esteja atualizada.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setChecked({ notes: snapshot.notes.fingerprint, sessions: snapshot.sessions.fingerprint });
              refresh();
              setExpanded(true);
            }}
          >
            Conferir e preparar envio
          </button>
        </>
      ) : (
        <p>Não foi possível consultar os dados locais desta conta.</p>
      )}
      {expanded && (
        <>
          <p>Use “Verificar registros novos” abaixo para comparar com o Supabase. Somente o botão de confirmação realiza envios.</p>
          <AccountIncrementalUpload32_4_3 key={userId} userId={userId} />
        </>
      )}
    </section>
  );
}
