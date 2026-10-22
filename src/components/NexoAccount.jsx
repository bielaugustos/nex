import React, { useEffect, useRef, useState } from 'react';
import { PaperPlaneTilt } from '@phosphor-icons/react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import AccountLocalImport from './AccountLocalImport.jsx';
import AccountCloudRestore from './AccountCloudRestore32_3_4.jsx';
import AccountDefinitiveRestore32_4_2 from './AccountDefinitiveRestore32_4_2.jsx';
import AccountAssistedUpload32_4_4 from './AccountAssistedUpload32_4_4.jsx';
import AccountSyncQueue32_4_5 from './AccountSyncQueue32_4_5.jsx';
import AccountRevisionEditor from './AccountRevisionEditor32_3_8.jsx';
import '../styles/nexoAccount.css';

export default function NexoAccount() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const emailInputRef = useRef(null);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setMessage('Não foi possível restaurar a sessão.');
      setSession(data?.session ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(event) {
    event.preventDefault();
    if (!supabase || busy) return;
    if (!emailInputRef.current?.reportValidity()) return;
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
      });
      if (error) throw error;
      setMessage('Confira seu e-mail para acessar a conta.');
    } catch (error) {
      setMessage(`Não foi possível enviar o acesso: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase || busy) return;
    setBusy(true);
    setMessage('');
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(`Falha ao sair: ${error.message}`);
    setBusy(false);
  }

  return (
    <section className="nexo-account">
      <button
        type="button"
        className="nexo-account-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="nexo-account-panel"
      >
        {session ? 'Minha conta' : 'Entrar ou criar conta'}
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="nexo-account-panel" id="nexo-account-panel">
          <h2>Conta na nuvem</h2>
          {!isSupabaseConfigured ? (
            <p>A conexão com o Supabase ainda não está configurada neste ambiente. Você pode continuar usando o NEXO localmente.</p>
          ) : session ? (
            <>
              <p>Conectado como <strong>{session.user?.email ?? 'usuário'}</strong>.</p>
              <p>Seus registros continuam locais. A cópia para a conta é opcional; a sincronização contínua será disponibilizada depois.</p>
              <AccountLocalImport key={session.user.id} userId={session.user.id} />
              <AccountCloudRestore key={`restore-${session.user.id}`} userId={session.user.id} />
              <AccountDefinitiveRestore32_4_2 key={`definitive-${session.user.id}`} userId={session.user.id} />
              <AccountAssistedUpload32_4_4 key={`upload-${session.user.id}`} userId={session.user.id} />
              <AccountSyncQueue32_4_5 key={`queue-${session.user.id}`} userId={session.user.id} />
              <AccountRevisionEditor key={`revision-${session.user.id}`} userId={session.user.id} />
              <button type="button" onClick={signOut} disabled={busy}>Sair da conta</button>
            </>
          ) : (
            <>
              <p>Acesse com seu e-mail. Você pode experimentar o aplicativo sem criar uma conta.</p>
              <div className="nexo-account-form">
                <label htmlFor="nexo-account-email">Seu e-mail</label>
                <input
                  id="nexo-account-email"
                  ref={emailInputRef}
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="voce@exemplo.com"
                />
                <button type="button" className="nexo-account-submit" onClick={signIn} disabled={busy}>
                  <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
                  {busy ? 'Enviando…' : 'Enviar link de acesso'}
                </button>
              </div>
            </>
          )}
          {message && <p role="status" className="nexo-account-message">{message}</p>}
        </div>
      )}
    </section>
  );
}
