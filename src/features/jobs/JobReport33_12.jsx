import React from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import {
  publicPostId33_12,
  REPORT_REASONS_33_12,
  submitJobReport33_12,
} from '../../lib/jobReport33_12.mjs';

export default function JobReport33_12({ job }) {
  const postId = publicPostId33_12(job);
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState('spam');
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState('');

  React.useEffect(() => {
    setOpen(false);
    setMessage('');
    setReason('spam');
  }, [postId]);

  if (!postId) return null;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await submitJobReport33_12(supabase, postId, reason);
      setMessage('denúncia recebida para análise.');
      setOpen(false);
    } catch (error) {
      setMessage(error.message || 'não foi possível enviar a denúncia.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="nexo-job-report-33-12">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          setMessage('');
        }}
        aria-expanded={open}
        disabled={busy}
      >
        Denunciar anúncio
      </button>
      {open && (
        <form
          onSubmit={submit}
          aria-label="denunciar anúncio público"
          className="nexo-job-report-33-12-form"
        >
          <label>
            Motivo
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={busy}
              className="nexo-job-report-33-12-select"
            >
              {REPORT_REASONS_33_12.map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
            </select>
          </label>
          <div className="nexo-job-report-33-12-actions">
            <button type="submit" className="nexo-job-report-confirm primary nexo-welcome-neobrutalist-button" disabled={busy}>
              {busy ? 'enviando…' : 'confirmar denúncia'}
            </button>
            <button type="button" className="nexo-job-report-cancel secondary" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </button>
          </div>
          <small>uma denúncia por anúncio e por conta. nenhuma remoção é automática.</small>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
