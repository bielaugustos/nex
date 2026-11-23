import React from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import { fetchApprovedPublicJobs33_14 } from '../../lib/publicJobs33_14.mjs';
import JobReport33_12 from './JobReport33_12.jsx';

export default function PublicJobFeed33_14() {
  const [items, setItems] = React.useState([]);
  const [status, setStatus] = React.useState('loading');
  const [refresh, setRefresh] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    setStatus('loading');
    fetchApprovedPublicJobs33_14(supabase)
      .then((rows) => {
        if (active) {
          setItems(rows);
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

  return (
    <section aria-label="Anúncios públicos aprovados" style={{ margin: '20px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h3>Vagas publicadas</h3>
        <button type="button" onClick={() => setRefresh((value) => value + 1)}>
          Atualizar
        </button>
      </div>
      {status === 'loading' && <p role="status">Carregando anúncios públicos…</p>}
      {status === 'error' && <p role="alert">Não foi possível carregar os anúncios. Tente novamente.</p>}
      {status === 'ready' && !items.length && <p>Nenhum anúncio público aprovado no momento.</p>}
      {status === 'ready' && items.map((job) => (
        <article
          key={job.publicPostId}
          style={{ padding: '16px 0', borderBottom: '1px solid var(--border, #ddd)' }}
        >
          <strong>{job.title}</strong>
          <p>{job.company}{job.location ? ` · ${job.location}` : ''}</p>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{job.description}</p>
          {job.applicationUrl && (
            <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer">
              Abrir candidatura externa
            </a>
          )}
          <JobReport33_12 job={job} />
        </article>
      ))}
    </section>
  );
}
