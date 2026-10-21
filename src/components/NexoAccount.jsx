import React, { useEffect, useState } from 'react';
import { PaperPlaneTilt } from '@phosphor-icons/react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import '../styles/nexoAccount.css';

export default function NexoAccount() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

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
              <p>Seus registros continuam locais. A sincronização será disponibilizada em uma próxima etapa.</p>
              <button type="button" onClick={signOut} disabled={busy}>Sair da conta</button>
            </>
          ) : (
            <>
              <p>Acesse com seu e-mail. Você pode experimentar o aplicativo sem criar uma conta.</p>
              <form onSubmit={signIn}>
                <label htmlFor="nexo-account-email">Seu e-mail</label>
                <input
                  id="nexo-account-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="voce@exemplo.com"
                />
                <button type="submit" className="nexo-account-submit" disabled={busy}>
                  <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
                  {busy ? 'Enviando…' : 'Enviar link de acesso'}
                </button>
              </form>
            </>
          )}
          {message && <p role="status" className="nexo-account-message">{message}</p>}
        </div>
      )}
    </section>
  );
}
