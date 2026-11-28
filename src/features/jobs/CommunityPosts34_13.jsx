import React from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import { fetchApprovedPublicJobs33_14 } from '../../lib/publicJobs33_14.mjs';
import JobReport33_12 from './JobReport33_12.jsx';

export default function CommunityPosts34_13({ search = '', excludedIds = [] }) {
  const [rows, setRows] = React.useState([]);
  const [status, setStatus] = React.useState('loading');
  const [refresh, setRefresh] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    setStatus('loading');
    fetchApprovedPublicJobs33_14(supabase, { limit: 50 })
      .then((items) => {
        if (active) {
          setRows(items);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  const blocked = new Set(excludedIds.filter(Boolean).map(String));
  const query = search.trim().toLocaleLowerCase('pt-BR');
  const visible = rows.filter((job) => (
    !blocked.has(job.publicPostId)
    && (!query || [job.title, job.company, job.location, job.description]
      .some((value) => String(value || '').toLocaleLowerCase('pt-BR').includes(query)))
  ));

  return (
    <>
      {status === 'loading' && <p role="status">carregando vagas da comunidade...</p>}
      {status === 'error' && (
        <div role="alert" className="nexo-jobs-empty">
          Não foi possível carregar vagas públicas.
          {' '}
          <button type="button" onClick={() => setRefresh((value) => value + 1)}>
            Tentar novamente
          </button>
        </div>
      )}
      {status === 'ready' && !visible.length && (
        <p className="nexo-jobs-empty">
          Nenhuma vaga pública corresponde à busca no momento.
        </p>
      )}
      {status === 'ready' && visible.map((job) => (
        <article className="nexo-jobs-item" key={job.id}>
          <div className="nexo-jobs-item-top">
            <div>
              <strong>{job.title}</strong>
              <p>{job.company} · {job.location || 'local não informado'}</p>
            </div>
            <span className="nexo-jobs-tag">comunidade</span>
          </div>
          <p className="nexo-jobs-shared-by">compartilhada pela rede</p>
          {job.description && (
            <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {job.description}
            </p>
          )}
          <div className="nexo-jobs-item-actions">
            <JobReport33_12 job={job} />
            {job.applicationUrl && (
              <a
                className="nexo-jobs-community-link"
                href={job.applicationUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver oportunidade ↗
              </a>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
