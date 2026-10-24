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
import '../styles/nexoAccount.status34_81.css';

export default function NexoAccount() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(Boolean(supabase));
  const [authMode, setAuthMode] = useState('link');
  const [password, setPassword] = useState('');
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
      setSessionLoading(false);
    }).catch(() => {
      if (active) {
        setSessionLoading(false);
        setMessage('Não foi possível verificar a sessão.');
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession);
        setSessionLoading(false);
      }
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

  async function signInWithPassword(event) {
    event.preventDefault();
    if (!supabase || busy || !emailInputRef.current?.reportValidity() || !password) return;
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      setPassword('');
      setMessage('Acesso realizado.');
    } catch (error) {
      setMessage(`Não foi possível entrar: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  // NEXO_34_83_ACCOUNT_PASSWORD
  async function signUpWithPassword(event) {
    event.preventDefault();
    if (!supabase || busy || !emailInputRef.current?.reportValidity() || password.length < 8) {
      setMessage('Informe e-mail válido e senha com pelo menos 8 caracteres.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
      });
      if (error) throw error;
      setPassword('');
      setMessage(
        data?.session
          ? 'Conta criada e conectada.'
          : 'Cadastro solicitado. Verifique seu e-mail, caso seja necessária confirmação. Se esta conta já existe, use Entrar ou Recuperar senha.',
      );
    } catch (error) {
      setMessage(`Não foi possível cadastrar: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function recoverPassword() {
    if (!supabase || busy || !emailInputRef.current?.reportValidity()) return;
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}${window.location.pathname}`,
      });
      if (error) throw error;
      setMessage('Se o endereço estiver cadastrado, você receberá orientações de recuperação.');
    } catch (error) {
      setMessage(`Não foi possível solicitar a recuperação: ${error.message}`);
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
    else {
      setSession(null);
      setPassword('');
      setMessage('Você saiu da conta.');
    }
    setBusy(false);
  }

  const accountStatus = !isSupabaseConfigured
    ? 'Nuvem indisponível'
    : sessionLoading
      ? 'Verificando sessão'
      : session?.user
        ? 'Conectado'
        : 'Desconectado';

  return (
    <section className="nexo-account">
      <button
        type="button"
        className="nexo-account-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="nexo-account-panel"
      >
        <span className="nexo-account-trigger-label">
          <span>{session?.user ? 'Minha conta' : 'Conta na nuvem'}</span>
          <small
            className={`nexo-account-trigger-status${session?.user ? ' is-online' : ''}`}
            aria-label={`Estado da conta: ${accountStatus}`}
          >
            <i aria-hidden="true" className={session?.user ? 'is-online' : ''} />{accountStatus}
          </small>
        </span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="nexo-account-panel" id="nexo-account-panel">
          <h2>Conta na nuvem</h2>
          <p role="status" className="nexo-account-session-status">
            Estado: <strong className={session?.user ? 'is-online' : 'is-offline'}>{accountStatus}</strong>
          </p>
          {!isSupabaseConfigured ? (
            <p>A conexão com o Supabase ainda não está configurada neste ambiente. Você pode continuar usando o NEXO localmente.</p>
          ) : sessionLoading ? (
            <p>Verificando sua sessão…</p>
          ) : session?.user ? (
            <>
              <p>Conectado como <strong>{session.user?.email ?? 'usuário'}</strong>.</p>
              <p>Sessão ativa neste dispositivo. Você pode sair a qualquer momento.</p>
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
              <div className="nexo-account-modes" role="group" aria-label="Forma de acesso">
                <button
                  type="button"
                  className="nexo-account-secondary"
                  aria-pressed={authMode === 'link'}
                  onClick={() => { setAuthMode('link'); setMessage(''); }}
                >
                  Link por e-mail
                </button>
                <button
                  type="button"
                  className="nexo-account-secondary"
                  aria-pressed={authMode === 'password'}
                  onClick={() => { setAuthMode('password'); setMessage(''); }}
                >
                  E-mail e senha
                </button>
                <button
                  type="button"
                  className="nexo-account-secondary"
                  aria-pressed={authMode === 'register'}
                  onClick={() => { setAuthMode('register'); setMessage(''); }}
                >
                  Criar conta
                </button>
              </div>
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
                {(authMode === 'password' || authMode === 'register') && (
                  <>
                    <label htmlFor="nexo-account-password">Senha</label>
                    <input
                      id="nexo-account-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </>
                )}
                <button
                  type="button"
                  className="nexo-account-submit"
                  onClick={authMode === 'password'
                    ? signInWithPassword
                    : authMode === 'register'
                      ? signUpWithPassword
                      : signIn}
                  disabled={busy}
                >
                  <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
                  {busy
                    ? 'Aguarde…'
                    : authMode === 'register'
                      ? 'Criar conta'
                      : authMode === 'password'
                        ? 'Entrar na conta'
                        : 'Enviar link de acesso'}
                </button>
                {authMode === 'password' && (
                  <>
                    <p>Para entrar, sua conta precisa ter uma senha cadastrada.</p>
                    <button
                      type="button"
                      className="nexo-account-secondary"
                      onClick={recoverPassword}
                      disabled={busy}
                    >
                      Esqueci minha senha
                    </button>
                  </>
                )}
                {authMode === 'register' && (
                  <p>Você poderá precisar confirmar o e-mail antes de entrar.</p>
                )}
              </div>
            </>
          )}
          {message && <p role="status" className="nexo-account-message">{message}</p>}
        </div>
      )}
    </section>
  );
}
