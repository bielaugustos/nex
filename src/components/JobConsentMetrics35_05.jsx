import React from 'react';
import { CheckCircle, Eye, PaperPlaneTilt } from '@phosphor-icons/react';
import { supabase } from '../lib/supabaseClient.js';

export default function JobConsentMetrics35_05({ job }) {
  const postId = job?.publicPostId;
  const [consent, setConsent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');

  if (!postId || job?.source !== 'community' || !supabase) return null;

  async function submit(action) {
    if (!consent || busy) return;

    setBusy(true);
    setFeedback('');

    try {
      const { data: identity, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!identity?.user?.id) {
        setFeedback('Entre na sua conta para registrar esta ação.');
        return;
      }

      const rpcName = action === 'view'
        ? 'nexo_record_job_view_35_03'
        : 'nexo_record_application_35_03';
      const params = action === 'view'
        ? { p_post_id: postId, p_consent: true }
        : { p_post_id: postId, p_phase: action, p_consent: true };
      const { data, error } = await supabase.rpc(rpcName, params);

      if (error) throw error;

      setFeedback(data === true
        ? action === 'view'
          ? 'Visualização registrada.'
          : action === 'submitted'
            ? 'Candidatura informada.'
            : 'Processo encerrado.'
        : 'Não foi possível registrar. Verifique se a publicação está disponível e se a ação é permitida.');
    } catch {
      setFeedback('Não foi possível conectar ao Supabase. Seu acompanhamento local não foi alterado.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="nexo-job-metrics-consent" aria-label="Compartilhamento opcional de dados agregados">
      <div className="nexo-job-metrics-consent-head">
        <span className="nexo-job-metrics-consent-emoji" aria-hidden="true">📊</span>
        <div>
          <strong>Ajude a medir o interesse</strong>
          <small>Seus dados ficam anônimos e viram apenas números.</small>
        </div>
      </div>
      <label className="nexo-job-metrics-consent-label">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span><b>Consinto com o registro agregado.</b> Minha identidade e minhas notas não serão compartilhadas.</span>
      </label>
      <div className="nexo-job-metrics-consent-actions">
        <button type="button" disabled={!consent || busy} onClick={() => submit('view')}>
          <Eye size={15} weight="bold" aria-hidden="true" />
          <span><b>+1</b> Vi esta vaga</span>
        </button>
        <button type="button" disabled={!consent || busy} onClick={() => submit('submitted')}>
          <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
          <span><b>+1</b> Candidatei-me</span>
        </button>
        <button type="button" disabled={!consent || busy} onClick={() => submit('closed')}>
          <CheckCircle size={15} weight="bold" aria-hidden="true" />
          <span><b>+1</b> Encerrei o processo</span>
        </button>
      </div>
      {feedback && <p role="status" aria-live="polite">{feedback}</p>}
    </div>
  );
}
