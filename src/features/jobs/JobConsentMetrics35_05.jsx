import React from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import JobReactions from './JobReactions.jsx';

export default function JobConsentMetrics35_05({ job }) {
  const postId = job?.publicPostId;
  const isPublicJob = job?.source === 'community';
  const [consent, setConsent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [checking, setChecking] = React.useState(false);
  const [phase, setPhase] = React.useState('idle');
  const [viewRegistered, setViewRegistered] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');
  const [identityId, setIdentityId] = React.useState(null);
  const requestCounter = React.useRef(0);

  const refresh = React.useCallback(async (expectedId = null) => {
    if (!supabase || !postId || !isPublicJob) return;
    const requestId = ++requestCounter.current;
    setChecking(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (requestId !== requestCounter.current) return;
      const userId = authData?.user?.id ?? null;
      if (expectedId && expectedId !== userId) return;
      setIdentityId(userId);
      if (!userId) {
        setPhase('idle');
        setViewRegistered(false);
        return;
      }
      const { data, error } = await supabase.rpc('nexo_my_job_receipt_35_08', { p_post_id: postId });
      if (error) throw error;
      if (requestId !== requestCounter.current) return;
      const receipt = Array.isArray(data) ? data[0] : data;
      setViewRegistered(receipt?.viewed === true);
      setPhase(
        receipt?.application_phase === 'closed'
          ? 'closed'
          : receipt?.application_phase === 'submitted' ? 'submitted' : 'idle',
      );
    } catch (error) {
      if (requestId === requestCounter.current) {
        setFeedback('não foi possível consultar seus registros. os dados locais não foram alterados.');
        console.warn('[NEXO] Consulta de recibos falhou:', error?.code || error?.message);
      }
    } finally {
      if (requestId === requestCounter.current) setChecking(false);
    }
  }, [postId, isPublicJob]);

  React.useEffect(() => {
    if (!supabase || !postId || !isPublicJob) return undefined;
    void refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        ++requestCounter.current;
        setIdentityId(null);
        setConsent(false);
        setViewRegistered(false);
        setPhase('idle');
      } else if (event === 'SIGNED_IN') {
        setIdentityId(null);
        setConsent(false);
        setViewRegistered(false);
        setPhase('idle');
      }
    });
    return () => {
      ++requestCounter.current;
      subscription?.unsubscribe();
    };
  }, [postId, isPublicJob, refresh]);

  async function submit(action) {
    if (!consent || busy || checking || !postId || !supabase) return false;
    if (action === 'view' && viewRegistered) return false;
    if (action === 'closed' && phase !== 'submitted') return false;
    if (action === 'submitted' && phase !== 'idle') return false;

    setBusy(true);
    setFeedback('');

    try {
      const { data: identity, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!identity?.user?.id || identity.user.id !== identityId) {
        setFeedback('verifique sua conta e atualize os registros antes de continuar.');
        return false;
      }

      const rpcName = action === 'view'
        ? 'nexo_record_job_view_35_03'
        : 'nexo_record_application_35_03';
      const params = action === 'view'
        ? { p_post_id: postId, p_consent: true }
        : { p_post_id: postId, p_phase: action, p_consent: true };
      const { data, error } = await supabase.rpc(rpcName, params);

      if (error) throw error;

      if (data !== true) {
        setFeedback('a ação não foi confirmada pelo servidor. confira a publicação e tente novamente.');
        return false;
      }

      if (action === 'view') {
        setViewRegistered(true);
        setFeedback('visualização registrada.');
      } else if (action === 'submitted') {
        setPhase('submitted');
        setFeedback('candidatura enviada informada. seu acompanhamento local permanece independente.');
      } else {
        setPhase('closed');
        setFeedback('processo encerrado no registro agregado.');
      }

      return true;
    } catch (error) {
      console.warn('[NEXO] Falha no registro agregado:', error?.code || error?.message || 'erro desconhecido');
      setFeedback('não foi possível concluir a operação. seu acompanhamento local não foi alterado.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (!postId || !isPublicJob || !supabase) return null;

  return (
    <div className="nexo-job-metrics-consent" aria-label="compartilhamento opcional de dados agregados">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
        <span>minhas confirmações</span>
        <button type="button" onClick={() => void refresh()} disabled={busy || checking}>
          {checking ? 'verificando…' : 'atualizar registros'}
        </button>
      </div>
      <label className="nexo-job-metrics-consent-label">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span><b>consinto com o registro agregado.</b><br />minha identidade e minhas notas não serão compartilhadas.</span>
      </label>
      <div className="nexo-job-metrics-consent-actions">
        <JobReactions
          job={job}
          consent={consent}
          disabled={busy || checking}
          onView={() => submit('view')}
        />
        <button type="button" disabled={!consent || !identityId || busy || checking || phase !== 'idle'} onClick={() => submit('submitted')}>
          <span><b>+1</b> {phase === 'idle' ? 'candidatei-me' : 'candidatura informada'}</span>
        </button>
        <button type="button" disabled={!consent || !identityId || busy || checking || phase !== 'submitted'} onClick={() => submit('closed')}>
          <span>{phase === 'closed' ? 'processo encerrado' : 'encerrar processo'}</span>
        </button>
      </div>
      {feedback && <p role="status" aria-live="polite">{feedback}</p>}
      <p className="nexo-job-metrics-consent-note">os registros são pessoais e recuperados do Supabase; o acompanhamento offline não é enviado automaticamente.</p>
    </div>
  );
}
