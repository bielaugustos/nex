import React from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import { archivePost33_17, listMine33_17 } from '../../lib/ownedPublicJobs33_16_17.mjs';

export default function MySharedJobs34_11() {
  const [rows, setRows] = React.useState([]);
  const [message, setMessage] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const refresh = React.useCallback(async () => {
    if (!supabase) {
      setRows([]);
      setMessage('configure o Supabase para consultar publicações.');
      return;
    }
    try {
      setRows(await listMine33_17(supabase));
      setMessage('');
    } catch {
      setRows([]);
      setMessage('entre na sua conta para consultar publicações.');
    }
  }, []);

  React.useEffect(() => {
    refresh();
    if (!supabase?.auth?.onAuthStateChange) return undefined;
    const { data } = supabase.auth.onAuthStateChange(() => {
      setRows([]);
      refresh();
    });
    return () => data?.subscription?.unsubscribe();
  }, [refresh]);

  const archive = async (row) => {
    if (!window.confirm(`Retirar "${row.title}" do mural público?`)) return;
    setBusy(true);
    try {
      await archivePost33_17(supabase, row.id);
      await refresh();
      setMessage('anúncio retirado do mural.');
    } catch {
      setMessage('não foi possível arquivar o anúncio.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="minhas publicações comunitárias" className="nexo-community-publish-list">
      <h3>minhas publicações</h3>
      <p>
        Para criar ou compartilhar uma oportunidade, use o cadastro de vagas existente.
        Não é necessário preencher outro formulário.
      </p>
      {message && <p role="status">{message}</p>}
      {rows.map((row) => (
        <article key={row.id}>
          <strong>{row.title}</strong>
          <span>
            {' · '}
            {row.visibility === 'published'
              ? 'no mural'
              : row.visibility === 'archived'
                ? 'arquivado'
                : 'em revisão'}
          </span>
          {row.visibility === 'published' && (
            <button type="button" disabled={busy} onClick={() => archive(row)}>
              Retirar do mural
            </button>
          )}
        </article>
      ))}
      <button type="button" onClick={refresh} disabled={busy}>
        atualizar publicações
      </button>
    </section>
  );
}
