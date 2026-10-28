import React from 'react';
import { ArrowClockwise, Check, ShieldCheck, X } from '@phosphor-icons/react';
import {
  decideJobModeration,
  listPendingJobModeration,
} from '../lib/jobModerationApi.js';

const EMPTY_NOTE = '';

function formatDate(value) {
  if (!value) return 'Data não informada';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function JobModeration() {
  const [token, setToken] = React.useState('');
  const [jobs, setJobs] = React.useState([]);
  const [notes, setNotes] = React.useState({});
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [busyId, setBusyId] = React.useState(null);

  const load = React.useCallback(async () => {
    if (!token.trim()) {
      setError('Informe o token administrativo.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await listPendingJobModeration(token.trim());
      setJobs(Array.isArray(result.jobs) ? result.jobs : []);
      setMessage('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const decide = async (job, decision) => {
    setBusyId(job.id);
    setError('');
    setMessage('');
    try {
      await decideJobModeration(token.trim(), {
        postId: job.id,
        decision,
        note: notes[job.id] || EMPTY_NOTE,
      });
      setJobs((current) => current.filter((item) => item.id !== job.id));
      setMessage(decision === 'approved' ? 'Vaga aprovada e publicada.' : 'Vaga rejeitada.');
    } catch (decisionError) {
      setError(decisionError.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="nexo-moderation-page">
      <header className="nexo-moderation-header">
        <div className="nexo-moderation-eyebrow">
          <ShieldCheck size={18} weight="duotone" aria-hidden="true" />
          ÁREA RESTRITA
        </div>
        <h1>Moderação de vagas</h1>
        <p>Revise anúncios enviados pela comunidade antes da publicação.</p>
      </header>

      <section className="nexo-moderation-access" aria-label="Acesso administrativo">
        <label>
          Token administrativo
          <input
            type="password"
            value={token}
            autoComplete="off"
            onChange={(event) => setToken(event.target.value)}
            placeholder="Bearer token"
          />
        </label>
        <button type="button" onClick={load} disabled={loading || !token.trim()}>
          <ArrowClockwise size={16} aria-hidden="true" />
          {loading ? 'Carregando…' : 'Carregar fila'}
        </button>
      </section>

      {error && <p className="nexo-moderation-feedback is-error" role="alert">{error}</p>}
      {message && <p className="nexo-moderation-feedback" role="status">{message}</p>}

      <section className="nexo-moderation-queue" aria-label="Fila de moderação">
        <div className="nexo-moderation-queue-header">
          <h2>Fila pendente</h2>
          <span>{jobs.length} anúncio(s)</span>
        </div>
        {jobs.length === 0 && !loading && (
          <p className="nexo-moderation-empty">Nenhum anúncio pendente para revisão.</p>
        )}
        {jobs.map((job) => (
          <article className="nexo-moderation-card" key={job.id}>
            <div className="nexo-moderation-card-heading">
              <div>
                <span>Enviado em {formatDate(job.created_at)}</span>
                <h3>{job.title}</h3>
                <p>{job.company_name} · {job.location_label || 'Local não informado'}</p>
              </div>
              <code>{job.id.slice(0, 8)}</code>
            </div>
            <dl className="nexo-moderation-details">
              <div><dt>Área</dt><dd>{job.area || 'Não informada'}</dd></div>
              <div><dt>Modalidade</dt><dd>{job.modality || 'Não informada'}</dd></div>
              <div><dt>Contrato</dt><dd>{job.contract_type || 'Não informado'}</dd></div>
              <div><dt>Salário</dt><dd>{job.salary || 'Não informado'}</dd></div>
            </dl>
            <p className="nexo-moderation-description">{job.description}</p>
            {job.application_url && (
              <a href={job.application_url} target="_blank" rel="noopener noreferrer">
                Abrir link da candidatura ↗
              </a>
            )}
            <label className="nexo-moderation-note">
              Observação da decisão
              <textarea
                rows={2}
                value={notes[job.id] || EMPTY_NOTE}
                onChange={(event) => setNotes((current) => ({
                  ...current,
                  [job.id]: event.target.value,
                }))}
                placeholder="Opcional"
              />
            </label>
            <div className="nexo-moderation-actions">
              <button
                type="button"
                className="is-danger"
                disabled={busyId === job.id}
                onClick={() => decide(job, 'rejected')}
              >
                <X size={16} aria-hidden="true" />
                Rejeitar
              </button>
              <button
                type="button"
                className="is-approve"
                disabled={busyId === job.id}
                onClick={() => decide(job, 'approved')}
              >
                <Check size={16} aria-hidden="true" />
                Aprovar e publicar
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
