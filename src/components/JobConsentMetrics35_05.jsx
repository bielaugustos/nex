import React from 'react';
import { supabase } from '../lib/supabaseClient.js';
import JobReactions from './JobReactions.jsx';

export default function JobConsentMetrics35_05({ job }) {
  const postId = job?.publicPostId;
  const [consent, setConsent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');

  if (!postId || job?.source !== 'community' || !supabase) return null;

  async function submit(action) {
    if (!consent || busy) return false;

    setBusy(true);
    setFeedback('');

    try {
      const { data: identity, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!identity?.user?.id) {
        setFeedback('Entre na sua conta para registrar esta ação.');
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

      setFeedback(data === true
        ? (action === 'submitted' ? 'Candidatura registrada.' : '')
        : 'Não foi possível registrar. Verifique se a publicação está disponível e se a ação é permitida.');
      return data === true;
    } catch {
      setFeedback('Não foi possível conectar ao Supabase. Seu acompanhamento local não foi alterado.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="nexo-job-metrics-consent" aria-label="Compartilhamento opcional de dados agregados">
      <label className="nexo-job-metrics-consent-label">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span><b>Consinto com o registro agregado.</b> Minha identidade e minhas notas não serão compartilhadas.</span>
      </label>
      <div className="nexo-job-metrics-consent-actions">
        <JobReactions
          job={job}
          consent={consent}
          disabled={busy}
          onView={() => submit('view')}
        />
        <button type="button" disabled={!consent || busy} onClick={() => submit('submitted')}>
          <span><b>+1</b> Candidatei-me</span>
        </button>
      </div>
      {feedback && <p role="status" aria-live="polite">{feedback}</p>}
    </div>
  );
}
