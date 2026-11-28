import React from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import {
  archivePost33_17,
  createDraft33_16,
  editPost33_17,
  listMine33_17,
  publishApproved33_17,
  validatePost33_16,
} from '../../lib/ownedPublicJobs33_16_17.mjs';

const EMPTY = {
  title: '',
  company_name: '',
  location_label: '',
  area: '',
  modality: '',
  contract_type: '',
  salary: '',
  description: '',
  application_url: '',
};

export default function OwnedPublicJobs33_16_17() {
  const [form, setForm] = React.useState(EMPTY);
  const [items, setItems] = React.useState([]);
  const [editing, setEditing] = React.useState(null);
  const [message, setMessage] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const refresh = React.useCallback(async () => {
    if (!supabase) {
      setItems([]);
      setMessage('configure o Supabase para gerenciar anúncios públicos.');
      return;
    }
    setLoading(true);
    try {
      setItems(await listMine33_17(supabase));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!supabase) return undefined;
    let live = true;
    const load = async () => {
      try {
        const rows = await listMine33_17(supabase);
        if (live) setItems(rows);
      } catch {
        if (live) setItems([]);
      }
    };
    load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      if (live) {
        setItems([]);
        setEditing(null);
        setForm(EMPTY);
        load();
      }
    });
    return () => {
      live = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    const validation = validatePost33_16(form);
    if (!validation.valid) {
      setMessage(validation.errors.join(' '));
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      if (editing) {
        if (!window.confirm('alterar os dados exige nova revisão da vaga. continuar?')) return;
        await editPost33_17(supabase, editing, form);
        setMessage('alterações salvas. a moderação será reiniciada.');
      } else {
        await createDraft33_16(supabase, form);
        setMessage('rascunho criado. A equipe de moderação poderá analisá-lo.');
      }
      setForm(EMPTY);
      setEditing(null);
      await refresh();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const act = async (job, action) => {
    const question = action === 'archive'
      ? 'arquivar este anúncio?'
      : 'publicar este anúncio aprovado?';
    if (!window.confirm(question)) return;
    setBusy(true);
    try {
      if (action === 'archive') await archivePost33_17(supabase, job.id);
      else await publishApproved33_17(supabase, job.id);
      setMessage('operação concluída.');
      await refresh();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="meus anúncios públicos" style={{ margin: '24px 0' }}>
      <h3>meus anúncios</h3>
      <p>rascunhos ficam privados. somente anúncios aprovados e publicados aparecem no feed.</p>
      <form onSubmit={save} style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
        {[
          ['title', 'título da vaga', 120],
          ['company_name', 'empresa', 120],
          ['location_label', 'localização (opcional)', 120],
          ['area', 'área (opcional)', 80],
          ['modality', 'modalidade (opcional)', 80],
          ['contract_type', 'modelo de contrato (opcional)', 80],
          ['salary', 'valor salarial (opcional)', 80],
          ['application_url', 'link https (opcional)', 1000],
        ].map(([key, label, maxLength]) => (
          <label key={key}>
            {label}
            <input
              style={{ display: 'block', width: '100%' }}
              value={form[key]}
              onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
              maxLength={maxLength}
            />
          </label>
        ))}
        <label>
          Descrição da vaga
          <textarea
            style={{ display: 'block', width: '100%' }}
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            maxLength={5000}
            rows={5}
          />
        </label>
        <div>
          <button disabled={busy} type="submit">
            {editing ? 'salvar alterações' : 'criar rascunho'}
          </button>
          {editing && (
            <button type="button" onClick={() => { setEditing(null); setForm(EMPTY); }}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>
      <div role="status" aria-live="polite">{message}</div>
      <button type="button" disabled={loading || busy} onClick={refresh}>
        atualizar meus anúncios
      </button>
      {items.map((job) => (
        <article key={job.id} style={{ borderBottom: '1px solid var(--border, #ddd)', padding: '12px 0' }}>
          <strong>{job.title}</strong>
          <p>{job.company_name} · {job.visibility} · revisão: {job.moderation_status}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setEditing(job.id);
                setForm({
                  title: job.title || '',
                  company_name: job.company_name || '',
                  location_label: job.location_label || '',
                  area: job.area || '',
                  modality: job.modality || '',
                  contract_type: job.contract_type || '',
                  salary: job.salary || '',
                  description: job.description || '',
                  application_url: job.application_url || '',
                });
              }}
            >
              Editar
            </button>
            {job.visibility !== 'archived' && (
              <button type="button" disabled={busy} onClick={() => act(job, 'archive')}>
                Arquivar
              </button>
            )}
            {job.visibility === 'draft' && job.moderation_status === 'approved' && (
              <button type="button" disabled={busy} onClick={() => act(job, 'publish')}>
                Publicar após aprovação
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
